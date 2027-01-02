import { expect, test } from 'vitest'

import { think } from '#/bots/think'
import { isTeam, TABLE_GAMES } from '#/games/catalog'
import { TABLES } from '#/games/tables'

import { dice, GAMES, run } from './bot-games'

const DUELS = TABLE_GAMES.filter((game) => !isTeam(game))

test.each(DUELS)('%s: a beginner mostly loses to the next level', (game) => {
  const random = dice(3)
  const setup = GAMES.find(([name]) => name === game)!
  let wins = 0
  for (let round = 0; round < 6; round++) {
    const me = round % 2
    const state = run(
      setup,
      round + 20,
      (now, seat) => think(game, now, seat === me ? 'beginner' : 'easy', { random }),
      4000,
    )
    if (TABLES[game].hasWon(state, me)) wins += 1
  }
  expect(wins).toBeLessThanOrEqual(3)
})

test.each(DUELS)('%s: the computer beats a player who taps anything', (game) => {
  const random = dice(3)
  const setup = GAMES.find(([name]) => name === game)!
  let wins = 0
  for (let round = 0; round < 6; round++) {
    const me = round % 2
    const state = run(
      setup,
      round + 20,
      (now, seat) => {
        const moves = TABLES[game].movesOf(now)
        return seat === me
          ? think(game, now, 'easy', { random })
          : moves[Math.floor(random() * moves.length)]!
      },
      4000,
    )
    if (TABLES[game].hasWon(state, me)) wins += 1
  }
  expect(wins).toBeGreaterThanOrEqual(5)
})
