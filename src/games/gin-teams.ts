import { z } from 'zod'

import { t } from '#/lib/language'

import { cardSchema, refuse, shuffle, type MoveResult } from './cards'
import { outcome, type DuelRules } from './duel'
import {
  dealHand,
  gin,
  ginActionSchema,
  ginOptionsSchema,
  ginResultSchema,
  ginSchema,
  ginViewSchema,
  type GinAction,
  type GinOptions,
  type GinState,
  type GinView,
} from './gin'

export const TEAM_TARGET = 125
const SEATS = [0, 1, 2, 3] as const
const pairSchema = z.tuple([z.int(), z.int()])
/** Partners sit across from each other. */
export const teamOf = (seat: number) => seat % 2

const base = {
  /** Tells a match in teams from a game for two or three. */
  teams: z.literal(true),
  v: z.literal(1),
  /** Counts the deals. */
  round: z.int(),
  /** The team that deals first. */
  first: z.int().default(1),
  /** The points of both teams. */
  scores: pairSchema,
  /** What the last deal brought, once both hands are over. */
  gain: z.object({ team: z.int().nullable(), points: z.int() }).nullable(),
  /** Who has seen the result. */
  ready: z.array(z.boolean()),
  phase: z.enum(['playing', 'over']),
  /** A team. */
  winner: z.int().nullable(),
}
/**
 * Four players in two teams. Everyone plays a hand of their own against one of the other team, both
 * hands at the same time.
 */
export const ginTeamsSchema = z.object({
  ...base,
  rng: z.int(),
  /** Who sits at each of the two hands, and the hand itself, a game for two. */
  tables: z.array(z.object({ at: pairSchema, hand: ginSchema })).length(2),
})
export type GinTeamsState = z.infer<typeof ginTeamsSchema>
export const ginTeamsViewSchema = z.object({
  ...base,
  me: z.int(),
  /** Who sits at my hand. The view of it counts these two as 0 and 1. */
  at: pairSchema,
  hand: ginViewSchema,
  /** What everybody can see of the other hand. */
  across: z.object({
    at: pairSchema,
    top: cardSchema.nullable(),
    stockCount: z.int(),
    result: ginResultSchema.nullable(),
  }),
})
export type GinTeamsView = z.infer<typeof ginTeamsViewSchema>

/** Everyone plays against both others in turn. */
const pairsOf = (round: number): [number, number][] =>
  round % 2 === 1
    ? [
        [0, 1],
        [2, 3],
      ]
    : [
        [0, 3],
        [2, 1],
      ]

function deal(state: GinTeamsState) {
  state.round += 1
  state.gain = null
  state.ready = SEATS.map(() => false)
  state.tables = pairsOf(state.round).map((at) => {
    // The teams deal in turns, so nobody always goes first.
    const hand = dealHand(
      state.rng,
      at.findIndex((seat) => teamOf(seat) === (state.first + state.round + 1) % 2),
    )
    state.rng = hand.rng
    return { at, hand }
  })
}

function create(seed: number): GinTeamsState {
  const [teams, rng] = shuffle([0, 1], seed)
  const state: GinTeamsState = {
    teams: true,
    v: 1,
    round: 0,
    first: teams[0]!,
    scores: [0, 0],
    gain: null,
    ready: [],
    phase: 'playing',
    winner: null,
    rng,
    tables: [],
  }
  deal(state)
  return state
}

/** The hand a seat plays, and which of its two places the seat has. */
export function handOf({ tables }: Pick<GinTeamsState, 'tables'>, seat: number) {
  const table = tables.find(({ at }) => at.includes(seat))!
  return { ...table, place: table.at.indexOf(seat) }
}

function turnsOf(state: GinTeamsState): number[] {
  if (state.phase === 'over') return []
  if (state.gain) return SEATS.filter((seat) => !state.ready[seat])
  return state.tables.flatMap(({ at, hand }) => (hand.result ? [] : [at[hand.turn]!]))
}
const turnOf = (state: GinTeamsState) => turnsOf(state)[0] ?? null

function movesOf(state: GinTeamsState, seat = turnOf(state)): GinAction[] {
  if (seat === null || !turnsOf(state).includes(seat)) return []
  return state.gain ? [{ type: 'next' }] : gin.movesOf(handOf(state, seat).hand)
}

/** Once both hands are over, only the difference between the teams counts. */
function score(state: GinTeamsState) {
  if (state.tables.some(({ hand }) => !hand.result)) return
  const points: [number, number] = [0, 0]
  for (const { at, hand } of state.tables) {
    const { winner, points: won } = hand.result!
    if (winner !== null) points[teamOf(at[winner]!) === 0 ? 0 : 1] += won
  }
  const gap = Math.abs(points[0] - points[1])
  const team = gap === 0 ? null : points[0] > points[1] ? 0 : 1
  state.gain = { team, points: gap }
  if (team === null) return
  state.scores[team] += gap
  if (state.scores[team] < TEAM_TARGET) return
  state.phase = 'over'
  state.winner = team
}

function play(current: GinTeamsState, seat: number, action: GinAction): MoveResult<GinTeamsState> {
  if (current.phase === 'over') return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  if (!SEATS.some((s) => s === seat))
    return refuse(t('You do not sit at this table.', 'Du sitzt nicht an diesem Tisch.'))
  const state = structuredClone(current)
  if (state.gain) {
    if (action.type !== 'next' || state.ready[seat])
      return refuse(
        t(
          'Wait until everyone has seen the result.',
          'Warte, bis alle das Ergebnis gesehen haben.',
        ),
      )
    state.ready[seat] = true
    if (state.ready.every(Boolean)) deal(state)
    return { ok: true, state }
  }
  const { hand, place, at } = handOf(state, seat)
  if (hand.result)
    return refuse(
      t(
        'Your hand is over. Your partner still plays.',
        'Deine Hand ist vorbei. Dein Partner spielt noch.',
      ),
    )
  const result = gin.play(hand, place, action)
  if (!result.ok) return result
  state.tables = state.tables.map((table) => (table.at === at ? { at, hand: result.state } : table))
  score(state)
  return { ok: true, state }
}

function viewFor(state: GinTeamsState, me: number): GinTeamsView {
  const { rng: _rng, tables, ...open } = state
  const { at, hand, place } = handOf(state, me)
  const other = tables.find((table) => table.at !== at)!
  return {
    ...open,
    me,
    at,
    hand: gin.viewFor(hand, place),
    across: {
      at: other.at,
      top: other.hand.pile.at(-1) ?? null,
      stockCount: other.hand.stock.length,
      result: other.hand.result,
    },
  }
}

const isTeams = (state: GinState | GinTeamsState): state is GinTeamsState => 'teams' in state

/** Gin Rummy for a table: two or three play for themselves, four in teams. */
export const ginForAll: DuelRules<
  GinState | GinTeamsState,
  GinAction,
  GinView | GinTeamsView,
  GinOptions
> = {
  stateSchema: z.union([ginSchema, ginTeamsSchema]),
  actionSchema: ginActionSchema,
  viewSchema: z.union([ginViewSchema, ginTeamsViewSchema]),
  optionsSchema: ginOptionsSchema,
  seats: [2, 3, 4],
  create: (seed, seats, options) => (seats === 4 ? create(seed) : gin.create(seed, seats, options)),
  turnOf: (state) => (isTeams(state) ? turnOf(state) : gin.turnOf(state)),
  turnsOf: (state) => (isTeams(state) ? turnsOf(state) : null),
  sharesTable(state, a, b) {
    if (!isTeams(state)) return true
    // All see the result of a deal. That one of them is ready changes nothing for the others.
    return state.gain ? !state.ready.some(Boolean) : handOf(state, a).at.includes(b)
  },
  outcomeFor: (state, seat) =>
    isTeams(state)
      ? outcome(state.phase === 'over', state.winner, teamOf(seat))
      : gin.outcomeFor(state, seat),
  play: (state, seat, action) =>
    isTeams(state) ? play(state, seat, action) : gin.play(state, seat, action),
  viewFor: (state, seat) => (isTeams(state) ? viewFor(state, seat) : gin.viewFor(state, seat)),
  movesOf: (state, seat) => (isTeams(state) ? movesOf(state, seat) : gin.movesOf(state)),
}
