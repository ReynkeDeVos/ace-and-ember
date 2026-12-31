import { z } from 'zod'

import { t } from '#/lib/language'

import { range, refuse, shuffle, type MoveResult } from './cards'
import { outcome, type DuelRules } from './duel'
import {
  duel52,
  duel52ActionSchema,
  duel52OptionsSchema,
  duel52Schema,
  duel52ViewSchema,
  PLAIN,
  type Duel52Options,
  type Duel52State,
  type Duel52View,
} from './duel52'

const pairSchema = z.tuple([z.int(), z.int()])
const doneSchema = z.object({ n: z.int(), winner: z.int(), loser: z.int() })
/** A duel with its number on the board, and who plays it. */
export type Fixture = { n: number; at: [number, number] }

const base = {
  /** After one lost duel you are out, or only after the second. */
  cup: z.enum(['single', 'double']),
  v: z.literal(1),
  /** The first pairs, drawn at random. */
  order: z.array(z.int()),
  done: z.array(doneSchema),
  /** Who is ready for their next duel. */
  ready: z.array(z.int()),
  phase: z.enum(['playing', 'over']),
  winner: z.int().nullable(),
}
export const cupSchema = z.object({
  ...base,
  rng: z.int(),
  /** The duels of this round. They run at the same time. */
  duels: z.array(z.object({ n: z.int(), at: pairSchema, duel: duel52Schema })),
})
export type CupState = z.infer<typeof cupSchema>
export const cupViewSchema = z.object({
  ...base,
  me: z.int(),
  /** The duel of this seat in this round. Its view counts the two players as 0 and 1. */
  mine: z.object({ n: z.int(), at: pairSchema, view: duel52ViewSchema }).nullable(),
  /** What everybody can see of the other duels. */
  across: z.array(
    z.object({
      n: z.int(),
      at: pairSchema,
      turn: z.int().nullable(),
      /** Lanes that each of them holds for good. */
      won: pairSchema,
      left: z.int(),
    }),
  ),
})
export type CupView = z.infer<typeof cupViewSchema>
export const cupActionSchema = z.union([
  duel52ActionSchema,
  /** Ready for the next duel. */
  z.object({ type: z.literal('onward') }),
])
export type CupAction = z.infer<typeof cupActionSchema>

type Board = Pick<CupState, 'cup' | 'order' | 'done'>
const ROUNDS = { single: [[1, 2], [3]], double: [[1, 2], [3, 4], [5], [6], [7]] }

const pair = (a?: number, b?: number): Fixture['at'] | null =>
  a === undefined || b === undefined ? null : [a, b]
/**
 * Who plays a duel, or null when nobody knows yet. The numbers are those of the official sheet: the
 * winners meet in 3, the losers in 4, and whoever survives the losers comes back in 6.
 */
export function playersOf({ cup, order, done }: Board, n: number): Fixture['at'] | null {
  const winner = (of: number) => done.find((duel) => duel.n === of)?.winner
  const loser = (of: number) => done.find((duel) => duel.n === of)?.loser
  switch (n) {
    case 1:
      return pair(order[0], order[1])
    case 2:
      return pair(order[2], order[3])
    case 3:
      return pair(winner(1), winner(2))
    case 4:
      return pair(loser(1), loser(2))
    case 5:
      return pair(loser(3), winner(4))
    case 6:
      return pair(winner(3), winner(5))
    case 7:
      // Only when the last one without a loss has lost now.
      return cup === 'double' && loser(6) === winner(3) ? pair(winner(3), winner(5)) : null
    default:
      return null
  }
}
/** The duels of the next round. None are left once the winner is known. */
export function nextUp(board: Board): Fixture[] {
  for (const round of ROUNDS[board.cup]) {
    const open = round.flatMap((n) => {
      const at = board.done.some((duel) => duel.n === n) ? null : playersOf(board, n)
      return at ? [{ n, at }] : []
    })
    if (open.length > 0) return open
  }
  return []
}
const LIVES = { single: 1, double: 2 }
export const lossesOf = ({ done }: Pick<Board, 'done'>, seat: number) =>
  done.filter(({ loser }) => loser === seat).length
export const isOut = (board: Board, seat: number) => lossesOf(board, seat) >= LIVES[board.cup]

/** Is every duel of this round over? */
const isPause = ({ duels }: Pick<CupState, 'duels'>) =>
  duels.every(({ duel }) => duel.phase === 'over')

function begin(state: CupState) {
  state.ready = []
  state.duels = nextUp(state).map(({ n, at }) => {
    const [seats, rng] = shuffle(at, state.rng)
    const duel = duel52.create(rng, 2, PLAIN)
    state.rng = duel.rng
    // The first of the two begins.
    return { n, at: [seats[0]!, seats[1]!], duel }
  })
}

function create(seed: number, cup: CupState['cup']): CupState {
  const [order, rng] = shuffle(range(0, 3), seed)
  const state: CupState = {
    cup,
    v: 1,
    order,
    done: [],
    ready: [],
    phase: 'playing',
    winner: null,
    rng,
    duels: [],
  }
  begin(state)
  return state
}

/** The duel that a seat plays now, and which of its two places the seat has. */
export function duelOf({ duels }: Pick<CupState, 'duels'>, seat: number) {
  const own = duels.find(({ at }) => at.includes(seat))
  return own && { ...own, place: own.at.indexOf(seat) }
}

function turnsOf(state: CupState): number[] {
  if (state.phase === 'over') return []
  if (isPause(state))
    return nextUp(state).flatMap(({ at }) => at.filter((seat) => !state.ready.includes(seat)))
  return state.duels.flatMap(({ at, duel }) => {
    const turn = duel52.turnOf(duel)
    return turn === null ? [] : [at[turn]!]
  })
}
const turnOf = (state: CupState) => turnsOf(state)[0] ?? null

function movesOf(state: CupState, seat = turnOf(state)): CupAction[] {
  if (seat === null || !turnsOf(state).includes(seat)) return []
  const own = duelOf(state, seat)
  return isPause(state) || !own ? [{ type: 'onward' }] : duel52.movesOf(own.duel)
}

function play(current: CupState, seat: number, action: CupAction): MoveResult<CupState> {
  if (current.phase === 'over')
    return refuse(t('This tournament is over.', 'Dieses Turnier ist vorbei.'))
  if (!turnsOf(current).includes(seat))
    return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
  const state = structuredClone(current)
  if (action.type === 'onward') {
    if (!isPause(state)) return refuse(t('Finish this duel first.', 'Beende zuerst dieses Duell.'))
    state.ready.push(seat)
    if (turnsOf(state).length === 0) begin(state)
    return { ok: true, state }
  }
  const own = duelOf(state, seat)
  if (!own || isPause(state))
    return refuse(t('Wait for the next duel.', 'Warte auf das nächste Duell.'))
  const result = duel52.play(own.duel, own.place, action)
  if (!result.ok) return result
  state.duels = state.duels.map((game) =>
    game.n === own.n ? { ...game, duel: result.state } : game,
  )
  const { winner } = result.state
  // A draw decides nothing, so these two play again in the next round.
  if (result.state.phase === 'over' && winner !== null)
    state.done.push({ n: own.n, winner: own.at[winner]!, loser: own.at[1 - winner]! })
  if (isPause(state) && nextUp(state).length === 0) {
    state.phase = 'over'
    state.winner = state.done.at(-1)!.winner
  }
  return { ok: true, state }
}

function viewFor(state: CupState, me: number): CupView {
  const { rng: _rng, duels, ...open } = state
  const own = duelOf(state, me)
  return {
    ...open,
    me,
    mine: own ? { n: own.n, at: own.at, view: duel52.viewFor(own.duel, own.place) } : null,
    across: duels
      .filter(({ n }) => n !== own?.n)
      .map(({ n, at, duel }) => {
        const turn = duel52.turnOf(duel)
        const won = (side: number) => duel.won.filter((holder) => holder === side).length
        return {
          n,
          at,
          turn: turn === null ? null : at[turn]!,
          won: [won(0), won(1)],
          left: duel.deck.length,
        }
      }),
  }
}

export const duel52TableOptionsSchema = duel52OptionsSchema.extend({
  /** Four players: one game in teams, or a tournament of duels. */
  cup: z.enum(['none', 'single', 'double']).default('none'),
})
export type Duel52TableOptions = z.infer<typeof duel52TableOptionsSchema>
export const PLAIN_TABLE: Duel52TableOptions = { ...PLAIN, cup: 'none' }

const isCup = (state: Duel52State | CupState): state is CupState => 'cup' in state

/** Duel 52 for a table: one game for everyone, or a tournament for four. */
export const duel52ForAll: DuelRules<
  Duel52State | CupState,
  CupAction,
  Duel52View | CupView,
  Duel52TableOptions
> = {
  stateSchema: z.union([duel52Schema, cupSchema]),
  actionSchema: cupActionSchema,
  viewSchema: z.union([duel52ViewSchema, cupViewSchema]),
  // The game for one shows both hands, so a table with others never plays it.
  optionsSchema: duel52TableOptionsSchema.transform((options) => ({ ...options, solo: false })),
  seats: [2, 3, 4],
  create: (seed, seats, { cup, ...options }: Duel52TableOptions & Duel52Options) =>
    seats === 4 && cup !== 'none' ? create(seed, cup) : duel52.create(seed, seats, options),
  turnOf: (state) => (isCup(state) ? turnOf(state) : duel52.turnOf(state)),
  turnsOf: (state) => (isCup(state) ? turnsOf(state) : null),
  sharesTable(state, a, b) {
    if (!isCup(state)) return true
    // All see how a round ends. That one of them is ready changes nothing for the others.
    return isPause(state) ? state.ready.length === 0 : !!duelOf(state, a)?.at.includes(b)
  },
  isOut: (state, seat) => isCup(state) && isOut(state, seat),
  outcomeFor: (state, seat) =>
    isCup(state)
      ? outcome(state.phase === 'over', state.winner, seat)
      : duel52.outcomeFor(state, seat),
  play(state, seat, action) {
    if (isCup(state)) return play(state, seat, action)
    return action.type === 'onward'
      ? refuse(t('There is no tournament.', 'Es gibt kein Turnier.'))
      : duel52.play(state, seat, action)
  },
  viewFor: (state, seat) => (isCup(state) ? viewFor(state, seat) : duel52.viewFor(state, seat)),
  movesOf: (state, seat) => (isCup(state) ? movesOf(state, seat) : duel52.movesOf(state)),
}
