import { describe, expect, test } from 'vitest'

import { imagineDuel } from '#/bots/duels'
import { collapsiMind, crownMind, cuttleMind, duel52Mind, regicideMind } from '#/bots/minds'
import type { Mind, Random } from '#/bots/search'
import { think } from '#/bots/think'
import { TABLE_GAMES, type TableGame } from '#/games/catalog'
import { cuttleSchema } from '#/games/cuttle'
import { PLAIN } from '#/games/duel52'
import { TABLES } from '#/games/tables'

/** The same random numbers in every run. */
function dice(seed: number): Random {
  let state = seed
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff
    return state / 0x80000000
  }
}
const BIG = { board: 'big', shift: true, choice: true, match: true }
const ALL = { ...PLAIN, length: 'standard', heroes: true, banners: true, forts: true }
const GAMES: [game: TableGame, players: number, options: object][] = [
  ['regicide', 2, {}],
  ['regicide', 4, {}],
  ['gin', 2, { mode: 'classic' }],
  ['gin', 3, { mode: 'oklahoma' }],
  ['gin', 4, {}],
  ['cuttle', 2, {}],
  ['cuttle', 3, {}],
  ['cuttle', 4, {}],
  ['crown', 2, {}],
  ['duel52', 2, { ...PLAIN, length: 'quick' }],
  ['duel52', 2, ALL],
  ['duel52', 3, {}],
  ['duel52', 4, {}],
  ['duel52', 4, { ...PLAIN, cup: 'double' }],
  ['duels', 2, { rival: 'hero' }],
  ['duels', 2, { rival: 'nemesis', start: 2 }],
  ['collapsi', 2, {}],
  ['collapsi', 2, { ...BIG, choice: false }],
  ['collapsi', 4, BIG],
]

/** Plays a game with one way to move for each seat. Stops after some moves. */
function run(
  [game, players, options]: (typeof GAMES)[number],
  seed: number,
  mover: (state: object, seat: number) => object | null,
  most: number,
  each?: (state: object, seat: number) => void,
) {
  const rules = TABLES[game]
  expect(rules.options(options), 'these options exist').toMatchObject(options)
  let state = rules.create(seed, players, options)
  for (let i = 0; i < most; i++) {
    const seat = rules.turnOf(state)
    if (seat === null) break
    each?.(state, seat)
    const action = mover(state, seat)
    expect(action, `${game} has a move`).not.toBeNull()
    const result = rules.play(state, seat, action)
    expect(result, `${game}: ${JSON.stringify(action)}`).toMatchObject({ ok: true })
    if (result.ok) ({ state } = result)
  }
  return state
}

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

test.each(TABLE_GAMES.filter((game) => game !== 'regicide'))(
  '%s: the computer beats a player who taps anything',
  (game) => {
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
  },
)
