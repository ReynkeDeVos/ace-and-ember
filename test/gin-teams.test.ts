import { expect, test } from 'vitest'

import { gin, type GinState } from '#/games/gin'
import { ginForAll, handOf, TEAM_TARGET, teamOf, type GinTeamsState } from '#/games/gin-teams'

import { eager, hand } from './gin-hands'
import { expectComplete, expectSecret, ids, playOut } from './playout'

const PLAIN = { mode: 'classic' } as const
const must = (state: unknown): GinTeamsState => {
  const now = ginForAll.stateSchema.parse(state)
  if (!('teams' in now)) throw new Error('These four do not play in teams.')
  return now
}
const start = (seed = 1) => must(ginForAll.create(seed, 4, PLAIN))
function play(state: GinTeamsState, seat: number, action: Parameters<typeof gin.play>[2]) {
  const result = ginForAll.play(state, seat, action)
  if (!result.ok) throw new Error(result.reason)
  return must(result.state)
}

/** A hand that ends with the first knock, for this many points. */
const ready = (points: 40 | 10, winner: 0 | 1): Partial<GinState> => {
  const good = hand('1c 2c 3c 5d 5h 5s 9c 9d 9h 2d 13s')
  const bad =
    points === 40
      ? hand('4c 5c 13c 12d 11h 10s 8d 7d 6d 2h')
      : hand('6c 7c 8c 11c 12c 13c 4h 4s 10h 2h')
  return {
    step: 'discard',
    turn: winner,
    cards: winner === 0 ? [good, bad] : [bad, good],
  }
}
function set(state: GinTeamsState, first: Partial<GinState>, second: Partial<GinState>) {
  const next = structuredClone(state)
  next.tables = next.tables.map(({ at, hand: old }, i) => ({
    at,
    hand: { ...old, ...(i === 0 ? first : second) },
  }))
  return next
}
const KNOCK = { type: 'knock', cardId: 'spades-13' } as const

test('random matches in teams end, keep every card and every secret', { timeout: 40_000 }, () => {
  const rules: typeof ginForAll = {
    ...ginForAll,
    movesOf(state) {
      const seat = ginForAll.turnOf(state)
      return !('teams' in state) || state.gain || seat === null
        ? ginForAll.movesOf(state)
        : eager.movesOf(handOf(state, seat).hand)
    },
  }
  for (const seed of [1, 2, 3]) {
    const end = must(
      playOut(rules, { seed, seats: 4, options: PLAIN }, (now) => {
        const state = must(now)
        for (const { hand: s } of state.tables)
          if (s.step !== 'scored')
            expectComplete(ids([...s.stock, ...s.pile, ...s.cards.flat()]), 52)
        // Both decks hold the same cards, so only the own one can be searched for.
        const { hand: mine, place } = handOf(state, 0)
        if (mine.step === 'scored') return
        const view = ginForAll.viewFor(state, 0)
        if (!('teams' in view)) throw new Error('A view of a team game knows its teams.')
        expectSecret(
          view.hand,
          [...mine.stock, ...mine.cards[1 - place]!].filter(({ id }) => id !== mine.taken),
        )
        expect(Object.keys(view.across)).toEqual(['at', 'top', 'stockCount', 'result'])
      }),
    )
    expect(end.scores[end.winner === 0 ? 0 : 1]).toBeGreaterThanOrEqual(TEAM_TARGET)
  }
})

test('partners never meet, and everyone plays against both others in turn', () => {
  let state = start()
  const rivals: number[][] = []
  for (let round = 0; round < 3; round++) {
    for (const { at } of state.tables) expect(teamOf(at[0])).not.toBe(teamOf(at[1]))
    rivals.push(state.tables[0]!.at)
    state = set(state, ready(40, 0), ready(40, 1))
    for (const { at, hand: own } of state.tables) state = play(state, at[own.turn]!, KNOCK)
    for (const seat of [2, 0, 3, 1]) state = play(state, seat, { type: 'next' })
  }
  expect(rivals).toEqual([
    [0, 1],
    [0, 3],
    [0, 1],
  ])
})

test('two wins of a team add up', () => {
  let state = set(start(), ready(40, 0), ready(40, 0))
  state = play(state, 0, KNOCK)
  expect(state.gain, 'the other hand still runs').toBeNull()
  expect(ginForAll.play(state, 1, { type: 'next' }).ok).toBe(false)
  state = play(state, 2, KNOCK)
  expect(state).toMatchObject({ gain: { team: 0, points: 80 }, scores: [80, 0] })
})

test('one win each leaves the difference, and equal wins leave nothing', () => {
  let state = set(start(), ready(10, 0), ready(40, 1))
  state = play(play(state, 0, KNOCK), 3, KNOCK)
  const [low, high] = state.tables.map((table) => table.hand.result!.points)
  expect(high).toBeGreaterThan(low!)
  expect(state).toMatchObject({ gain: { team: 1, points: high! - low! } })
  let even = set(start(), ready(40, 0), ready(40, 1))
  even = play(play(even, 0, KNOCK), 3, KNOCK)
  expect(even).toMatchObject({ gain: { team: null, points: 0 }, scores: [0, 0] })
})

test('the first team with 125 points wins, both partners together', () => {
  let state = { ...set(start(), ready(40, 0), ready(40, 0)), scores: [45, 120] as [number, number] }
  state = play(play(state, 0, KNOCK), 2, KNOCK)
  expect(state).toMatchObject({ phase: 'over', winner: 0, scores: [125, 120] })
  expect([0, 1, 2, 3].map((seat) => ginForAll.outcomeFor(state, seat))).toEqual([
    'won',
    'lost',
    'won',
    'lost',
  ])
})

test('both hands run at once, and neither disturbs the other', () => {
  const state = start()
  expect(ginForAll.turnsOf?.(state)).toHaveLength(2)
  for (const { at, hand: own } of state.tables) {
    const seat = at[own.turn]!
    const next = play(state, seat, { type: 'refuse' })
    const others = [0, 1, 2, 3].filter((other) => !at.includes(other))
    for (const other of others) {
      expect(ginForAll.sharesTable?.(next, seat, other)).toBe(false)
      expect(handOf(next, other)).toEqual(handOf(state, other))
    }
  }
})

test('a table from before the draw for the first team goes on as it was', () => {
  const { first: _, ...old } = start()
  expect(must(old).first).toBe(1)
})
