import { expect, test } from 'vitest'

import { isTeam, TABLE_GAMES } from '#/games/catalog'
import { PLAIN_TABLE } from '#/games/duel52-cup'
import { PLAIN_DUEL } from '#/games/duels'
import { PLAIN_GIN } from '#/games/gin'
import { tableStateSchema } from '#/games/table-protocol'
import { TABLES } from '#/games/tables'

import { reload } from './playout'

const duels = TABLE_GAMES.filter((game) => !isTeam(game))

test.each(duels)('a table for %s runs with what the network and the storage carry', (game) => {
  const rules = TABLES[game]
  const seats = rules.seats[0] ?? 2
  let state = reload(rules.create(7, seats, null))
  for (let i = 0; i < 12; i++) {
    const seat = rules.turnOf(state)
    if (seat === null) break
    const view = rules.viewFor(state, seat)
    const moves = rules.movesOf(state)
    const message = {
      type: 'state',
      rev: i,
      byComputer: false,
      me: seat,
      seats: [],
      level: 'easy',
      gameId: game,
      options: rules.options(null),
      game: view,
      moves,
    }
    expect(tableStateSchema.parse(reload(message))).toEqual(reload(message))
    const result = rules.play(state, seat, reload(moves[i % moves.length]))
    if (!result.ok) throw new Error(result.reason)
    const next = reload(result.state)
    expect(Array.isArray(rules.cues(view, rules.viewFor(next, seat)))).toBe(true)
    state = next
  }
})

test.each(TABLE_GAMES)('a table for %s refuses nonsense and moves of the wrong seat', (game) => {
  const rules = TABLES[game]
  const state = rules.create(3, rules.seats[0] ?? 2, null)
  const seat = rules.turnOf(state) ?? 0
  for (const action of [null, 'draw', { type: 'fly' }, { type: 'move', tile: 'x' }])
    expect(rules.play(state, seat, action).ok).toBe(false)
  const [move] = rules.movesOf(state)
  if (move) expect(rules.play(state, seat + 1, move).ok).toBe(false)
})

test('unknown options fall back to the plain game', () => {
  expect(TABLES.gin.options({ mode: 'poker' })).toEqual(PLAIN_GIN)
  expect(TABLES.gin.options({ mode: 'oklahoma' })).toEqual({ ...PLAIN_GIN, mode: 'oklahoma' })
})

test('gin tables from before the variations still open', () => {
  const old = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(old)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.entries(value).flatMap(([key, inner]) =>
              key === 'onlyKnock' || key === 'fresh'
                ? []
                : [[key, key === 'options' ? { mode: 'classic' } : old(inner)]],
            ),
          )
        : value
  for (const seats of [2, 3, 4]) {
    const state = TABLES.gin.create(5, seats, null)
    expect(TABLES.gin.read(old(reload(state)))).toEqual(reload(state))
  }
})

test('a table with others never plays the open game for one', () => {
  expect(TABLES.duel52.options({ ...PLAIN_TABLE, solo: true })).toEqual(PLAIN_TABLE)
  const nemesis = { rival: 'nemesis', start: 5 }
  expect(TABLES.duels.options(nemesis)).toEqual(nemesis)
  expect(TABLES.duels.sharedOptions(nemesis)).toEqual(PLAIN_DUEL)
})
