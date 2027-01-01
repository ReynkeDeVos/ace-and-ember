import { expect, test } from 'vitest'

import { think } from '#/bots/think'
import { TABLES } from '#/games/tables'
import { looksSame, tableTale } from '#/games/ui/table-tale'

import { dice, GAMES, run } from './bot-games'

const NAMES = ['You', 'Mia', 'Argos', 'Lena']

test.each(GAMES)(
  'every move of %s with %i players can be told afterwards',
  (game, players, options) => {
    const rules = TABLES[game]
    let before: unknown = null
    let told = 0
    const random = dice(3)
    run(
      [game, players, options],
      11,
      (state) => think(game, state, 'easy', { random, most: 20 }),
      400,
      (state) => {
        const view = rules.viewFor(state, 0)
        if (before !== null && !looksSame(before, view)) {
          const tale = tableTale(game, before, view, (seat) => NAMES[seat]!)
          expect(tale, JSON.stringify(view)).toMatch(/\w.*[.!?]$/)
          told += 1
        }
        before = view
      },
    )
    expect(told).toBeGreaterThan(2)
  },
)
