import { existsSync } from 'node:fs'

import { expect, test } from 'vitest'

import { cardsOf, joker, range, type AnyCard } from '#/games/cards'
import { artFor, figureFor, GAMES, type GameId } from '#/games/catalog'
import { deckOf as starsOf } from '#/games/inferno'

const WITHOUT_JOKER = new Set<GameId>(['scoundrel', 'duel52', 'duels'])
const deckOf = (game: GameId): AnyCard[] => [
  // Scoundrel is played without red aces and a red court.
  ...cardsOf(range(1, 13)).filter(
    ({ rank, suit }) => game !== 'scoundrel' || rank > 1 || suit !== 'diamonds',
  ),
  ...(game === 'inferno' ? starsOf(range(1, 13), ['stars']) : []),
  ...(WITHOUT_JOKER.has(game) ? [] : [joker()]),
]
// Collapsi draws its own tiles.
const CARD_GAMES = GAMES.filter((game) => game !== 'collapsi')

test.each(CARD_GAMES)('every jack, queen, king and joker of %s has a picture', (game) => {
  for (const card of deckOf(game).filter(({ rank }) => rank === 0 || rank > 10))
    expect(figureFor(game, card) ?? artFor(game, card), card.id).toBeTruthy()
})

test.each(GAMES)('every picture of %s exists', (game) => {
  for (const card of deckOf(game))
    // A joker is never a foe.
    for (const foe of card.suit ? [false, true] : [false])
      for (const path of [figureFor(game, card, foe), artFor(game, card, foe)])
        expect(!path || existsSync(`public${path}`), `${card.id}: ${path}`).toBe(true)
})

test.each(GAMES)('%s has a picture for winning, losing, a draw and the end of a lesson', (game) => {
  for (const scene of ['won', 'lost', 'stage-tall', 'learned'])
    expect(existsSync(`public/art/${game}/${scene}.webp`), scene).toBe(true)
})
