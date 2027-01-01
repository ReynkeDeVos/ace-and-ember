import { expect, test } from 'vitest'

import { regicideMind } from '#/bots/minds'
import { joker, type Card } from '#/games/cards'
import { createRegicide, type RegicideState } from '#/games/regicide'

const movesWith = (hand: Card[], change: Partial<RegicideState> = {}) => {
  const state = createRegicide(1, 2)
  const enemy: Card = { id: 'hearts-11', suit: 'hearts', rank: 11 }
  return regicideMind.movesOf({ ...state, enemy, hands: [hand, state.hands[1]!], ...change })
}
const passes = (...table: Parameters<typeof movesWith>) =>
  movesWith(...table).some(({ type }) => type === 'yield')
const clubs = (...ranks: number[]): Card[] =>
  ranks.map((rank) => ({ id: `clubs-${rank}`, suit: 'clubs', rank }))

test('a companion in Regicide only passes when every attack would be its last', () => {
  expect(passes(clubs(5, 9, 10)), 'the rest pays for the hit').toBe(false)
  expect(passes(clubs(4, 5)), 'no card can pay for the hit').toBe(true)
  expect(passes(clubs(4, 5), { damage: 12 }), 'the royal falls').toBe(false)
  expect(passes([joker(1), ...clubs(4)]), 'nobody hits after a Jester').toBe(false)
  expect(passes(clubs(4, 5), { yielded: [false, true] }), 'the rules forbid it').toBe(false)
})

test('a companion in Regicide takes an exact kill, unless fewer cards do as well', () => {
  const spades: Card[] = [3, 7, 10].map((rank) => ({ id: `spades-${rank}`, suit: 'spades', rank }))
  const attacks = (damage: number) =>
    movesWith(spades, { damage }).flatMap((move) => (move.type === 'attack' ? [move.cardIds] : []))
  expect(attacks(13), 'one 7 is exact').toEqual([['spades-7']])
  expect(attacks(14), 'nothing is exact').toHaveLength(3)
  const pair = [...spades, { id: 'diamonds-3', suit: 'diamonds' as const, rank: 3 }]
  const two = movesWith(pair, { damage: 14 }).map(
    (move) => 'cardIds' in move && move.cardIds.length,
  )
  expect(
    two.toSorted((a, b) => Number(a) - Number(b)),
    'two 3s are exact, and single cards stay possible',
  ).toEqual([1, 1, 1, 1, 2])
})

test('a companion in Regicide lets everybody draw when somebody has hardly a card left', () => {
  const own: Card[] = [
    ...clubs(6, 9),
    { id: 'diamonds-7', suit: 'diamonds', rank: 7 },
    { id: 'spades-8', suit: 'spades', rank: 8 },
    { id: 'hearts-9', suit: 'hearts', rank: 9 },
  ]
  const suits = (others: number, damage = 0, change: Partial<RegicideState> = {}, hand = own) => {
    const hands = [hand, clubs(2, 3, 4, 5, 6, 7).slice(0, others)]
    const enemy: Card = { id: 'spades-11', suit: 'spades', rank: 11 }
    return movesWith(hand, { hands, enemy, damage, ...change }).flatMap((move) =>
      move.type === 'attack' ? [move.cardIds.join()] : [],
    )
  }
  expect(suits(2), 'the other one is nearly out').toEqual(['diamonds-7'])
  expect(suits(6), 'both hold enough').toHaveLength(5)
  expect(suits(2, 11), 'an exact kill still comes first').toContain('hearts-9')
  expect(suits(2, 0, { tavern: [] }), 'nothing is left to draw').toHaveLength(5)
  const queen: Card = { id: 'spades-12', suit: 'spades', rank: 12 }
  expect(suits(2, 0, { enemy: queen }, [joker(1), ...own]), 'a Jester stays possible').toEqual([
    'joker-1',
    'diamonds-7',
  ])
  expect(suits(2, 14, {}, clubs(2, 4)), 'no diamond, so nothing is ruled out').toContain('clubs-2')
})

const jester = (hand: Card[], rank = 11) => {
  const enemy: Card = { id: `hearts-${rank}`, suit: 'hearts', rank }
  return movesWith([joker(1), ...hand], { enemy }).some(
    (move) => move.type === 'attack' && move.cardIds.includes('joker-1'),
  )
}

test('a companion in Regicide keeps its Jester while it can fight a Jack without one', () => {
  expect(jester(clubs(5, 9, 10)), 'the rest pays for the hit').toBe(false)
  expect(jester(clubs(4, 5)), 'nothing else saves it').toBe(true)
  expect(jester(clubs(5, 9, 10), 12), 'a Queen is worth one').toBe(true)
})
