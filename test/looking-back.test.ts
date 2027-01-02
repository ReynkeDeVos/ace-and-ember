import { expect, test } from 'vitest'

import { think } from '#/bots/think'
import { TABLES } from '#/games/tables'
import { looksSame } from '#/games/ui/look-parts'
import { loadLook } from '#/games/ui/looks'

import { dice, fewFor, GAMES, run } from './bot-games'

const NAMES = ['You', 'Mia', 'Argos', 'Lena']

test.each(GAMES)(
  '%s with %i players %o: the computer plays to the end, and every move can be told afterwards',
  async (game, players, options) => {
    const rules = TABLES[game]
    const { tell, caption } = await loadLook(game)
    const tales: string[] = []
    let before: unknown = null
    const look = (state: object) => {
      const view = rules.viewFor(state, 0)
      if (before !== null && looksSame(before, view)) return
      const tale = tell(before, view, (seat) => NAMES[seat]!)
      if (before !== null && rules.shown(before, view))
        expect(
          caption?.(before, view, (seat) => NAMES[seat]!)[0],
          'cards that are shown large have words',
        ).toMatch(/\w/)
      expect(tale, JSON.stringify(view)).toMatch(/\w.*[.!?]$/)
      tales.push(tale!)
      before = view
    }
    const random = dice(3)
    const end = run(
      [game, players, options],
      11,
      (state) => think(game, state, 'easy', { random, most: fewFor(game) }),
      game === 'gin' || 'cup' in options ? 4000 : 1500,
      look,
    )
    look(end)
    expect(rules.turnOf(end)).toBeNull()
    expect(tales.length).toBeGreaterThan(3)
    // In Duel 52 the same thing really happens several times in a turn.
    if (game !== 'duel52')
      expect(
        tales.filter((tale, i) => tale === tales[i - 1]),
        'nothing is told twice',
      ).toEqual([])
    // Cups, matches and Gin begin more than once.
    const beginsAgain = 'match' in options || 'cup' in options || game === 'gin' || game === 'duels'
    if (!beginsAgain)
      expect(tales.slice(1), 'only the start is told as one').not.toContain(tales[0])
  },
)
