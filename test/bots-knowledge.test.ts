import { describe, expect, test } from 'vitest'

import { think } from '#/bots/think'
import { cuttleSchema } from '#/games/cuttle'
import { TABLES } from '#/games/tables'

import { dice, fewFor, GAMES, IMAGINE, run } from './bot-games'
import { cardsOn } from './playout'

describe('the computer knows no more than a player', () => {
  // The duels of a tournament are plain duels.
  test.each(GAMES.filter(([game, , options]) => IMAGINE[game] && !('cup' in options)))(
    '%s with %i players %o',
    (...setup) => {
      const [game] = setup
      const rules = TABLES[game]
      const random = dice(7)
      const imagine = IMAGINE[game]!
      let hidden = 0
      let changed = 0
      for (const seed of [1, 2, 3])
        run(
          setup,
          seed,
          (state) => think(game, state, 'easy', { random, most: fewFor(game) }),
          60,
          (state, seat) => {
            const imagined: object = imagine(state, seat, random)
            expect(rules.viewFor(imagined, seat), 'it still sees the same table').toEqual(
              rules.viewFor(state, seat),
            )
            expect(cardsOn(imagined).length).toBe(cardsOn(state).length)
            if (game === 'collapsi') return
            // Cards that a Four has shown stay in the hand they are in.
            const { step, shown, players } = cuttleSchema.safeParse(imagined).data ?? {}
            if (step === 'four')
              expect(cardsOn(players?.map(({ hand }) => hand))).toEqual(
                expect.arrayContaining(cardsOn(shown)),
              )
            hidden += 1
            if (JSON.stringify(cardsOn(imagined)) !== JSON.stringify(cardsOn(state))) changed += 1
          },
        )
      if (hidden > 0) expect(changed / hidden, 'the hidden cards are others').toBeGreaterThan(0.8)
    },
  )
})
