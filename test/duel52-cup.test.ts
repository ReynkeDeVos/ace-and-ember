import { expect, test } from 'vitest'

import {
  duelOf,
  isOut,
  lossesOf,
  nextUp,
  playersOf,
  type CupState as AnyCupState,
} from '#/games/cup'
import type { Duel52State } from '#/games/duel52'
import { duel52ForAll, PLAIN_TABLE } from '#/games/duel52-cup'
import { isAcross } from '#/games/tables'

import { expectSecret, playOut } from './playout'

type CupState = AnyCupState<Duel52State>
const start = (cup: 'single' | 'double', seed = 1) => must(create(cup, seed))
const create = (cup: 'single' | 'double', seed: number) =>
  duel52ForAll.create(seed, 4, { ...PLAIN_TABLE, cup })
const must = (state: ReturnType<typeof create>): CupState => {
  if (!('cup' in state)) throw new Error('This is no tournament.')
  return state
}

/** A board on which these players have won their duels, in this order. */
function board(cup: 'single' | 'double', ...winners: number[]) {
  const state: Pick<CupState, 'cup' | 'order' | 'done'> = { cup, order: [0, 1, 2, 3], done: [] }
  for (const winner of winners) {
    const next = nextUp(state).find(({ at }) => at.includes(winner))
    if (!next) throw new Error(`${winner} has no duel now.`)
    state.done.push({ n: next.n, winner, loser: next.at.find((seat) => seat !== winner)! })
  }
  return state
}

test('single elimination: two duels, then the final', () => {
  expect(nextUp(board('single'))).toEqual([
    { n: 1, at: [0, 1] },
    { n: 2, at: [2, 3] },
  ])
  expect(nextUp(board('single', 0))).toEqual([{ n: 2, at: [2, 3] }])
  const final = board('single', 0, 3)
  expect(nextUp(final)).toEqual([{ n: 3, at: [0, 3] }])
  expect([0, 1, 2, 3].filter((seat) => isOut(final, seat))).toEqual([1, 2])
  expect(nextUp(board('single', 0, 3, 3))).toEqual([])
})

test('double elimination follows the official sheet', () => {
  // 0 and 2 win, 0 beats 2, and 1 beats 3 among the losers.
  const four = board('double', 0, 2, 0, 1)
  expect([0, 1, 2, 3].map((seat) => lossesOf(four, seat))).toEqual([0, 1, 1, 2])
  expect(isOut(four, 3)).toBe(true)
  expect(nextUp(four)).toEqual([{ n: 5, at: [2, 1] }])
  const six = board('double', 0, 2, 0, 1, 2)
  expect(nextUp(six)).toEqual([{ n: 6, at: [0, 2] }])
  // The one without a loss wins at once. After a first loss there is a last duel.
  expect(nextUp(board('double', 0, 2, 0, 1, 2, 0))).toEqual([])
  const seven = board('double', 0, 2, 0, 1, 2, 2)
  expect(nextUp(seven)).toEqual([{ n: 7, at: [0, 2] }])
  expect(playersOf(board('double', 0, 2, 0, 1, 2, 2, 0), 7)).toEqual([0, 2])
  expect(nextUp(board('double', 0, 2, 0, 1, 2, 2, 0))).toEqual([])
})

test('random tournaments end with one winner and keep every secret', { timeout: 40_000 }, () => {
  for (const cup of ['single', 'double'] as const)
    for (const seed of [1, 2]) {
      const end = must(
        playOut(
          duel52ForAll,
          { seed, seats: 4, options: { ...PLAIN_TABLE, cup, solo: false } },
          (now) => {
            const state = must(now)
            const own = duelOf(state, 0)
            const view = duel52ForAll.viewFor(state, 0)
            if (!('cup' in view)) throw new Error('A view of a tournament knows its board.')
            expect(JSON.stringify(view)).not.toContain('"rng"')
            if (own && own.duel.phase !== 'over')
              expectSecret(view.mine?.view, own.duel.hands[1 - own.place]!)
            for (const other of view.across)
              expect(Object.keys(other)).toEqual(['n', 'at', 'turn', 'score', 'left'])
          },
        ),
      )
      const alive = [0, 1, 2, 3].filter((seat) => !isOut(end, seat))
      expect(alive).toEqual([end.winner])
    }
})

test('a draw decides nothing, so these two play again', () => {
  const state = start('single')
  const [first, second] = state.duels
  first!.duel = { ...first!.duel, phase: 'over', winner: null }
  second!.duel = { ...second!.duel, phase: 'over', winner: 0 }
  state.done.push({ n: 2, winner: second!.at[0], loser: second!.at[1] })
  const waiting = duel52ForAll.turnsOf?.(state)
  expect(waiting).toEqual(expect.arrayContaining(first!.at))
  expect(waiting).toHaveLength(2)
  let now = state
  for (const seat of first!.at) {
    const result = duel52ForAll.play(now, seat, { type: 'onward' })
    if (!result.ok) throw new Error(result.reason)
    now = must(result.state)
  }
  expect(now.duels.map(({ n }) => n)).toEqual([1])
  expect(now.duels[0]!.duel.phase).not.toBe('over')
})

test('whoever is out only watches', () => {
  const state = start('single')
  for (const game of state.duels) {
    game.duel = { ...game.duel, phase: 'over', winner: 0 }
    state.done.push({ n: game.n, winner: game.at[0], loser: game.at[1] })
  }
  const out = state.duels[0]!.at[1]
  expect(duel52ForAll.isOut?.(state, out)).toBe(true)
  expect(duel52ForAll.movesOf(state, out)).toEqual([])
  expect(duel52ForAll.play(state, out, { type: 'onward' }).ok).toBe(false)
  expect(duel52ForAll.outcomeFor(state, out)).toBeNull()
})

test('the end of the other duel moves nothing on your own table', () => {
  const state = start('single')
  const [own, other] = state.duels
  const before = duel52ForAll.viewFor(state, own!.at[0])
  const after = duel52ForAll.viewFor(
    {
      ...state,
      done: [{ n: other!.n, winner: other!.at[0], loser: other!.at[1] }],
      duels: [own!, { ...other!, duel: { ...other!.duel, phase: 'over', winner: 0 } }],
    },
    own!.at[0],
  )
  expect(after).not.toEqual(before)
  expect(isAcross(before, after)).toBe(true)
})
