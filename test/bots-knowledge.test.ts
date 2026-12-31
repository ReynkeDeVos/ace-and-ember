import { describe, expect, test } from 'vitest'

import { imagineDuel } from '#/bots/duels'
import { collapsiMind, crownMind, cuttleMind, duel52Mind, regicideMind } from '#/bots/minds'
import type { Mind } from '#/bots/search'
import { think } from '#/bots/think'
import type { TableGame } from '#/games/catalog'
import { cuttleSchema } from '#/games/cuttle'
import { TABLES } from '#/games/tables'

import { dice, GAMES, run } from './bot-games'

/** Every card in a game, wherever it lies. */
function cardsOn(value: unknown): string[] {
  if (typeof value !== 'object' || !value) return []
  if ('id' in value && 'suit' in value) return [String(value.id)]
  return Object.entries(value).flatMap(([key, part]) => (key === 'events' ? [] : cardsOn(part)))
}

describe('the computer knows no more than a player', () => {
  // The states are typed where they are made, and each mind only meets its own.
  // oxlint-disable-next-line typescript/no-explicit-any
  const minds: Partial<Record<TableGame, Pick<Mind<any, any>, 'imagine'>>> = {
    regicide: regicideMind,
    cuttle: cuttleMind,
    crown: crownMind,
    duel52: duel52Mind,
    collapsi: collapsiMind,
    duels: { imagine: imagineDuel },
  }
  // The duels of a tournament are plain duels.
  test.each(GAMES.filter(([game, , options]) => minds[game] && !('cup' in options)))(
    '%s with %i players %o',
    (...setup) => {
      const [game] = setup
      const rules = TABLES[game]
      const random = dice(7)
      const mind = minds[game]!
      let hidden = 0
      let changed = 0
      for (const seed of [1, 2, 3])
        run(
          setup,
          seed,
          (state) => think(game, state, 'easy', { random, most: 20 }),
          60,
          (state, seat) => {
            const imagined: object = mind.imagine(state, seat, random)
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
