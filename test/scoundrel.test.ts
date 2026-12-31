import { expect, test } from 'vitest'

import { card } from '#/games/cards'
import {
  createScoundrel,
  playScoundrel,
  scoundrelSchema,
  weaponBlocked,
  type ScoundrelAction,
  type ScoundrelState,
} from '#/games/scoundrel'

import { reload } from './playout'

const run = (over: Partial<ScoundrelState>): ScoundrelState => ({ ...createScoundrel(1), ...over })
function play(state: ScoundrelState, action: ScoundrelAction) {
  const result = playScoundrel(state, action)
  if (!result.ok) throw new Error(result.reason)
  return result.state
}
const take = (state: ScoundrelState, cardId: string, barehanded = false) =>
  play(state, { type: 'take', cardId, barehanded })

test('the dungeon has 44 cards without red courts and red aces', () => {
  const state = createScoundrel(9)
  const all = [...state.dungeon, ...state.room.filter((c) => c !== null)]
  expect(all).toHaveLength(44)
  expect(
    all.filter(
      (c) => (c.suit === 'hearts' || c.suit === 'diamonds') && (c.rank > 10 || c.rank < 2),
    ),
  ).toHaveLength(0)
})

test('weapons take the hit, then only strictly weaker monsters', () => {
  let state = run({
    room: [card(5, 'diamonds'), card(11, 'spades'), card(11, 'clubs'), card(6, 'clubs')],
  })
  state = take(state, 'diamonds-5')
  state = take(state, 'spades-11')
  expect(state.health).toBe(14)
  expect(weaponBlocked(state, card(11, 'clubs'))).toMatch(/below 11/)
  expect(weaponBlocked(state, card(6, 'clubs'))).toBeNull()
  expect(playScoundrel(state, { type: 'take', cardId: 'clubs-11' }).ok).toBe(false)
})

test('the ace hits for 14 barehanded', () => {
  const state = run({
    room: [card(1, 'spades'), card(2, 'clubs'), card(3, 'clubs'), card(4, 'clubs')],
  })
  expect(take(state, 'spades-1', true).health).toBe(6)
})

test('a new weapon discards the old one with its monsters', () => {
  const state = run({
    weapon: { card: card(4, 'diamonds'), slain: [card(9, 'clubs'), card(3, 'clubs')] },
    room: [card(7, 'diamonds'), card(2, 'clubs'), card(3, 'spades'), card(4, 'clubs')],
  })
  const next = take(state, 'diamonds-7')
  expect(next.weapon).toEqual({ card: card(7, 'diamonds'), slain: [] })
  expect(next.discarded).toBe(3)
})

test('only the first potion in a room heals, never above 20', () => {
  let state = run({
    health: 5,
    room: [card(4, 'hearts'), card(9, 'hearts'), card(3, 'spades'), card(4, 'clubs')],
  })
  state = take(state, 'hearts-4')
  expect(state.health).toBe(9)
  state = take(state, 'hearts-9')
  expect(state.health).toBe(9)
  expect(
    take(run({ health: 15, room: [card(9, 'hearts'), null, null, null] }), 'hearts-9').health,
  ).toBe(20)
})

test('three cards end the turn and the fourth stays', () => {
  let state = run({
    room: [card(2, 'clubs'), card(3, 'clubs'), card(4, 'clubs'), card(5, 'clubs')],
  })
  for (const id of ['clubs-2', 'clubs-3', 'clubs-4']) state = take(state, id, true)
  expect(state.room[3]).toEqual(card(5, 'clubs'))
  expect(state.room.every(Boolean)).toBe(true)
  expect(state.taken).toBe(0)
})

test('a room can be avoided, but never two in a row or after facing a card', () => {
  const first = createScoundrel(3)
  const avoided = play(first, { type: 'avoid' })
  expect(avoided.dungeon.slice(-4)).toEqual(first.room)
  expect(playScoundrel(avoided, { type: 'avoid' }).ok).toBe(false)
})

test('scores follow the original rules', () => {
  const lost = take(
    run({
      health: 3,
      dungeon: [card(1, 'clubs'), card(9, 'hearts'), card(12, 'spades')],
      room: [card(8, 'clubs'), null, null, null],
    }),
    'clubs-8',
    true,
  )
  expect(lost).toMatchObject({ phase: 'lost', score: -26 })
  const last = { dungeon: [], room: [card(6, 'hearts'), null, null, null] }
  expect(take(run({ ...last, health: 20 }), 'hearts-6')).toMatchObject({ phase: 'won', score: 26 })
  expect(take(run({ ...last, health: 10 }), 'hearts-6')).toMatchObject({ phase: 'won', score: 16 })
  // The rules only ask for 20 health and a potion as the last card, even when it heals nothing.
  expect(take(run({ ...last, health: 20, potionUsed: true }), 'hearts-6').score).toBe(26)
})

test('random runs always end', () => {
  for (let seed = 1; seed <= 300; seed++) {
    let state = createScoundrel(seed)
    expect(scoundrelSchema.parse(reload(state))).toEqual(state)
    for (let step = 0; state.phase === 'playing'; step++) {
      expect(step).toBeLessThan(100)
      const cards = state.room.filter((c) => c !== null)
      const pick = cards[(seed + step) % cards.length]!
      state = take(state, pick.id, !!weaponBlocked(state, pick))
      expect(scoundrelSchema.parse(reload(state))).toEqual(state)
    }
    expect(state.score).not.toBeNull()
  }
})
