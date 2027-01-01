import { expect, test } from 'vitest'

import { regicideMind } from '#/bots/minds'
import { joker, type Card } from '#/games/cards'
import { createRegicide, type RegicideState } from '#/games/regicide'

const passes = (hand: Card[], change: Partial<RegicideState> = {}) => {
  const state = createRegicide(1, 2)
  const enemy: Card = { id: 'hearts-11', suit: 'hearts', rank: 11 }
  return regicideMind
    .movesOf({ ...state, enemy, hands: [hand, state.hands[1]!], ...change })
    .some(({ type }) => type === 'yield')
}
const clubs = (...ranks: number[]): Card[] =>
  ranks.map((rank) => ({ id: `clubs-${rank}`, suit: 'clubs', rank }))

test('a companion in Regicide only passes when every attack would be its last', () => {
  expect(passes(clubs(5, 9, 10)), 'the rest pays for the hit').toBe(false)
  expect(passes(clubs(4, 5)), 'no card can pay for the hit').toBe(true)
  expect(passes(clubs(4, 5), { damage: 12 }), 'the royal falls').toBe(false)
  expect(passes([joker(1), ...clubs(4)]), 'nobody hits after a Jester').toBe(false)
  expect(passes(clubs(4, 5), { yielded: [false, true] }), 'the rules forbid it').toBe(false)
})
