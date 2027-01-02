import { expect, test } from 'vitest'

import { think } from '#/bots/think'
import { TABLES } from '#/games/tables'

import { dice, DUELS, winsOf } from './bot-games'

test.each(DUELS)('%s: the computer beats a player who taps anything', (game) => {
  const random = dice(3)
  const wins = winsOf(
    game,
    (now) => think(game, now, 'easy', { random }),
    (now) => {
      const moves = TABLES[game].movesOf(now)
      return moves[Math.floor(random() * moves.length)]!
    },
    (won, lost) => won === 5 || lost === 2,
  )
  expect(wins).toBeGreaterThanOrEqual(5)
})
