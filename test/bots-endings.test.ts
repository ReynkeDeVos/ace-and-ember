import { expect, test } from 'vitest'

import { think } from '#/bots/think'
import { TABLES } from '#/games/tables'

import { dice, GAMES, run } from './bot-games'

test.each(GAMES)('%s with %i players %o: the computer plays to the end', (...setup) => {
  const random = dice(11)
  const state = run(
    setup,
    5,
    (now) => think(setup[0], now, 'easy', { random, most: 20 }),
    setup[0] === 'gin' || 'cup' in setup[2] ? 4000 : 1500,
  )
  expect(TABLES[setup[0]].turnOf(state)).toBeNull()
})
