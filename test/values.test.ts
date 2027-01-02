import { expect, test } from 'vitest'

import { valueOf as captureValue } from '#/games/capture'
import { card, joker } from '#/games/cards'
import { valueFor } from '#/games/catalog'
import { totalOf } from '#/games/duels'
import { countOf } from '#/games/gin'
import { valueOf as attackOf } from '#/games/regicide'
import { strengthOf } from '#/games/scoundrel'
import { pointsOf } from '#/games/treasure'

const LETTERS = [1, 11, 12, 13]

test('the number below a letter is what the rules of the game count', () => {
  for (const rank of LETTERS) {
    const diamond = card(rank, 'diamonds')
    expect(valueFor('scoundrel', diamond)).toBe(strengthOf(diamond))
    expect(valueFor('capture', diamond)).toBe(captureValue(diamond))
    expect(valueFor('gin', diamond)).toBe(countOf(diamond))
    expect(valueFor('duels', diamond)).toBe(totalOf([diamond]))
    expect(valueFor('treasure', diamond)).toBe(pointsOf(diamond))
    // An ace is easy to remember there.
    for (const game of ['regicide', 'inferno'] as const)
      expect(valueFor(game, diamond)).toBe(rank === 1 ? null : attackOf(diamond))
    expect(valueFor('treasure', card(rank, 'spades'))).toBeNull()
  }
})

test('a number card shows its number only, and so do royals that count nothing', () => {
  expect(valueFor('scoundrel', card(7, 'clubs'))).toBeNull()
  expect(valueFor('gin', joker())).toBeNull()
  for (const game of ['cuttle', 'crown', 'dead', 'emissary'] as const) {
    expect(valueFor(game, card(1, 'clubs'))).toBe(1)
    for (const rank of [11, 12, 13]) expect(valueFor(game, card(rank, 'clubs'))).toBeNull()
  }
  for (const game of ['loop', 'duel52', 'collapsi'] as const)
    for (const rank of LETTERS) expect(valueFor(game, card(rank, 'clubs'))).toBeNull()
})
