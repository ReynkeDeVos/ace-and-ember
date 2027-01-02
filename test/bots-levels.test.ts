import { expect, test } from 'vitest'

import { think } from '#/bots/think'

import { dice, DUELS, winsOf } from './bot-games'

test.each(DUELS)('%s: a beginner mostly loses to the next level', (game) => {
  const random = dice(3)
  const wins = winsOf(
    game,
    (now) => think(game, now, 'beginner', { random }),
    (now) => think(game, now, 'easy', { random }),
    (won, lost) => won === 4 || lost === 3,
  )
  expect(wins).toBeLessThanOrEqual(3)
})
