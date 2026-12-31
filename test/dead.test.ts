import { expect, test } from 'vitest'

import { card, joker, shuffle, type Card } from '#/games/cards'
import {
  createDead,
  deadSchema,
  doorOf,
  fits,
  killBlocked,
  lineOf,
  pilesFor,
  playDead,
  victims,
  type DeadAction,
  type DeadState,
} from '#/games/dead'

import { expectComplete, ids, reload } from './playout'

const movesOf = (s: DeadState): DeadAction[] => {
  if (s.step === 'reveal')
    return s.zombies.flatMap(({ open }, zombie) => (open ? [] : [{ type: 'reveal', zombie }]))
  if (s.step === 'play' && s.drawn)
    return pilesFor(s, s.drawn).map((pile) => ({ type: 'play', pile }))
  return [...victims(s), null].map((zombie) => ({ type: 'kill', zombie }))
}

test('random games end and keep every card', () => {
  let won = 0
  for (let seed = 1; seed <= 200; seed++) {
    let state = createDead(seed, seed % 3)
    let rng = seed
    while (state.phase === 'playing') {
      expectComplete(
        ids([
          ...state.cabin.flat(),
          ...state.deck,
          ...(state.drawn ? [state.drawn] : []),
          ...state.zombies.map((z) => z.card),
        ]),
        52 + (seed % 3),
      )
      const [moves, next] = shuffle(movesOf(state), rng)
      rng = next
      const result = playDead(state, moves[0]!)
      if (!result.ok) throw new Error(result.reason)
      state = result.state
    }
    expect(deadSchema.parse(reload(state))).toEqual(state)
    if (state.phase === 'won') won += 1
  }
  expect(won).toBeLessThan(200)
})

test('a card fits on its own number, down in its colour and up in the other', () => {
  const three = card(3, 'diamonds')
  const fitting = [card(7, 'hearts'), card(8, 'hearts'), card(1, 'spades'), joker()]
  for (const on of fitting) expect(fits(three, on)).toBe(true)
  for (const on of [card(2, 'hearts'), card(4, 'spades')]) expect(fits(three, on)).toBe(false)
  const seven = card(7, 'spades')
  for (const on of [card(7, 'hearts'), card(2, 'diamonds'), card(10, 'clubs')])
    expect(fits(seven, on)).toBe(true)
})

test('every zombie has its line and the pile at its feet', () => {
  expect([0, 1, 2].map(doorOf)).toEqual([0, 1, 2])
  expect([3, 4, 5].map(doorOf)).toEqual([2, 5, 8])
  expect([6, 7, 8].map(doorOf)).toEqual([6, 7, 8])
  expect([9, 10, 11].map(doorOf)).toEqual([0, 3, 6])
  expect(lineOf(1)).toEqual([1, 4, 7])
  expect(lineOf(10)).toEqual([3, 4, 5])
})

const blocked = (zombie: Card, ...support: Card[]) => killBlocked(zombie, support) !== null

test('suit for a King, colour for a Queen, only the sum for a Jack', () => {
  expect(blocked(card(13, 'clubs'), card(10, 'clubs'), card(4, 'clubs'))).toBe(false)
  expect(blocked(card(13, 'hearts'), card(7, 'hearts'), card(6, 'clubs'))).toBe(true)
  expect(blocked(card(12, 'spades'), card(4, 'spades'), card(1, 'spades'))).toBe(true)
  expect(blocked(card(12, 'spades'), card(4, 'spades'), card(6, 'clubs'))).toBe(false)
  expect(blocked(card(11, 'diamonds'), card(7, 'hearts'), card(4, 'spades'))).toBe(false)
  // A Joker is every suit but counts nothing.
  expect(blocked(card(13, 'hearts'), card(10, 'hearts'), joker())).toBe(false)
  expect(blocked(card(13, 'hearts'), card(9, 'hearts'), joker())).toBe(true)
})

test('the deck can run out and a card can be without a place', () => {
  const start = createDead(1)
  const open = start.zombies.map((zombie) => ({ ...zombie, open: true }))
  const cabin = start.cabin.map(() => [card(5, 'clubs')])
  const play: DeadAction = { type: 'play', pile: 0 }
  const state: DeadState = { ...start, zombies: open, cabin, step: 'play', drawn: card(4, 'clubs') }
  const end = (deck: Card[]) => {
    const result = playDead({ ...state, deck }, play)
    return result.ok && result.state.end
  }
  expect(end([])).toBe('empty')
  expect(end([card(9, 'spades')])).toBe('stuck')
})
