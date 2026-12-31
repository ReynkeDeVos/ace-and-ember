import { expect, test } from 'vitest'

import { card, joker, type Card } from '#/games/cards'
import {
  canExplore,
  canLook,
  canMark,
  createLoop,
  landingOfNote,
  loopSchema,
  playLoop,
  type LoopAction,
  type LoopState,
} from '#/games/loop'

import { reload } from './playout'

const temple = (cards: [Card, boolean?][], over: Partial<LoopState> = {}): LoopState => ({
  v: 1,
  temple: cards.map(([c, open = true]) => ({ card: c, open })),
  notes: [],
  loot: [],
  phase: 'playing',
  ...over,
})
function play(state: LoopState, action: LoopAction) {
  const result = playLoop(state, action)
  if (!result.ok) throw new Error(result.reason)
  return result.state
}
const ids = (state: LoopState) => state.temple.map((r) => r.card.id)
const jewels = [card(1, 'clubs'), card(1, 'diamonds'), card(1, 'hearts'), card(1, 'spades')]

test('the temple holds 52 cards and one exit, all face down', () => {
  const state = createLoop(4)
  expect(state.temple).toHaveLength(53)
  expect(state.temple.some((r) => r.open)).toBe(false)
  expect(playLoop(state, { type: 'mark' }).ok).toBe(false)
})

test('looking opens the top two cards and needs a closed top card', () => {
  const state = play(createLoop(4), { type: 'look' })
  expect(state.temple.filter((r) => r.open)).toHaveLength(2)
  expect(playLoop(state, { type: 'look' }).ok).toBe(false)
  const second = temple([[card(3, 'clubs')], [card(4, 'clubs'), false]])
  expect(canLook(second)).toBe(false)
})

test('exploring moves exactly that many cards to the bottom in order', () => {
  const state = temple([
    [card(3, 'clubs')],
    [card(2, 'clubs')],
    [card(12, 'clubs'), false],
    [card(11, 'clubs'), false],
    [card(9, 'hearts')],
  ])
  const three = play(state, { type: 'explore', from: 0 })
  expect(ids(three)).toEqual(['clubs-11', 'hearts-9', 'clubs-3', 'clubs-2', 'clubs-12'])
  expect(three.phase).toBe('playing')
  expect(ids(play(state, { type: 'explore', from: 1 }))[0]).toBe('clubs-12')
})

const beforeLanding = (target: Card) =>
  temple([[card(2, 'clubs')], [card(13, 'clubs')], [target], [card(5, 'hearts'), false]])

test('landing on open treasure loots it, on an open trap ends the raid', () => {
  const looted = play(beforeLanding(card(1, 'hearts')), { type: 'explore', from: 0 })
  expect(looted.loot).toEqual([card(1, 'hearts')])
  expect(ids(looted)).not.toContain('hearts-1')
  expect(play(beforeLanding(card(11, 'hearts')), { type: 'explore', from: 0 }).phase).toBe(
    'trapped',
  )
})

test('the exit only opens with all four jewels', () => {
  const rooms: [Card, boolean?][] = [
    [card(2, 'clubs')],
    [card(13, 'clubs')],
    [joker()],
    [card(5, 'hearts'), false],
  ]
  const early = play(
    temple([...rooms.slice(0, 3), [card(5, 'hearts')]], { notes: [card(4, 'clubs')] }),
    {
      type: 'explore',
      from: 0,
    },
  )
  expect(early.phase).toBe('playing')
  expect(play(temple(rooms, { loot: jewels }), { type: 'explore', from: 0 }).phase).toBe('won')
})

test('notes hold three paths and give one back to the top', () => {
  const full = temple([[card(6, 'clubs')], [card(7, 'clubs')]], {
    notes: [card(2, 'clubs'), card(3, 'clubs'), card(4, 'clubs')],
  })
  expect(canMark(full)).toBe(false)
  const back = play(full, { type: 'return', cardId: 'clubs-3' })
  expect(ids(back)).toEqual(['clubs-3', 'clubs-6', 'clubs-7'])
  expect(back.temple[0]?.open).toBe(true)
  expect(back.notes).toHaveLength(2)
})

test('a note announces the room it ends in once it is back on top', () => {
  const notes = [card(2, 'clubs'), card(4, 'clubs'), card(5, 'clubs')]
  const state = temple(
    [
      [card(6, 'hearts'), false],
      [card(7, 'hearts'), false],
      [card(8, 'hearts'), false],
      [card(9, 'hearts'), false],
    ],
    { notes },
  )
  expect(notes.map((note) => landingOfNote(state, note))).toEqual([1, 3, -1])
  for (const note of notes.slice(0, 2)) {
    const back = play(state, { type: 'return', cardId: note.id })
    const landed = play(back, { type: 'explore', from: 0 }).temple[0]
    expect(landed).toEqual(state.temple[landingOfNote(state, note)])
  }
})

test('no possible action means stuck', () => {
  const state = temple([
    [card(12, 'clubs'), false],
    [card(13, 'clubs'), false],
    [card(2, 'clubs'), false],
  ])
  expect(play(state, { type: 'look' }).phase).toBe('stuck')
})

test('random raids keep every card', () => {
  for (let seed = 1; seed <= 300; seed++) {
    let state = createLoop(seed)
    for (let step = 0; state.phase === 'playing' && step < 400; step++) {
      if (step % 7 === 0) expect(loopSchema.parse(reload(state))).toEqual(state)
      const options: LoopAction[] = []
      if (canLook(state)) options.push({ type: 'look' })
      if (canExplore(state, 0)) options.push({ type: 'explore', from: 0 })
      if (canExplore(state, 1)) options.push({ type: 'explore', from: 1 })
      if (canMark(state)) options.push({ type: 'mark' })
      if (state.notes[0]) options.push({ type: 'return', cardId: state.notes[0].id })
      state = play(state, options[(seed * 13 + step * 5) % options.length]!)
      expect(state.temple.length + state.notes.length + state.loot.length).toBe(53)
    }
    expect(loopSchema.parse(reload(state))).toEqual(state)
  }
})
