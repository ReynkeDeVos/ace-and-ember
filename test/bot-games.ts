import { expect } from 'vitest'

import type { Random } from '#/bots/search'
import type { TableGame } from '#/games/catalog'
import { PLAIN } from '#/games/duel52'
import { TABLES } from '#/games/tables'

/** The same random numbers in every run. */
export function dice(seed: number): Random {
  let state = seed
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff
    return state / 0x80000000
  }
}
const BIG = { board: 'big', shift: true, choice: true, match: true }
const ALL = { ...PLAIN, length: 'standard', heroes: true, banners: true, forts: true }
export const GAMES: [game: TableGame, players: number, options: object][] = [
  ['regicide', 2, {}],
  ['regicide', 4, {}],
  ['inferno', 2, {}],
  ['inferno', 3, {}],
  ['gin', 2, { mode: 'classic' }],
  ['gin', 3, { mode: 'oklahoma' }],
  ['gin', 2, { eleven: true, putBack: true, lastChance: true, dealer: 'turns' }],
  ['gin', 2, { mode: 'oklahoma', aceGin: true, moreBoxes: true, lastChance: true }],
  ['gin', 4, {}],
  ['cuttle', 2, {}],
  ['cuttle', 2, { jokers: true }],
  ['cuttle', 3, {}],
  ['cuttle', 4, {}],
  ['cuttle', 2, { cup: 'none', match: true }],
  ['cuttle', 4, { cup: 'double', match: false }],
  ['crown', 2, {}],
  ['crown', 2, { standAside: true }],
  ['duel52', 2, { ...PLAIN, length: 'quick' }],
  ['duel52', 2, ALL],
  ['duel52', 3, {}],
  ['duel52', 4, {}],
  ['duel52', 4, { ...PLAIN, cup: 'double' }],
  ['duels', 2, { rival: 'hero' }],
  ['duels', 2, { rival: 'nemesis', start: 2 }],
  ['duels', 2, { rival: 'nemesis', start: 8 }],
  ['collapsi', 2, {}],
  ['collapsi', 2, { ...BIG, choice: false }],
  ['collapsi', 4, BIG],
]

/** Plays a game with one way to move for each seat. Stops after some moves. */
export function run(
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
