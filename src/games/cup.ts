import { z } from 'zod'

import { t } from '#/lib/language'

import { range, refuse, shuffle, type MoveResult } from './cards'
import { outcome, type DuelRules } from './duel'

/**
 * Several duels for two that belong together: a tournament for four, or a match of two people that
 * goes on until one of them has won twice. Any duel of the house can be played in it.
 */

const pairSchema = z.tuple([z.int(), z.int()])
const doneSchema = z.object({ n: z.int(), winner: z.int(), loser: z.int() })
/** A duel with its number on the board, and who plays it. */
export type Fixture = { n: number; at: [number, number] }

/** After one lost duel you are out, or only after the second. In a match two people play on. */
const cupKind = z.enum(['single', 'double', 'match'])
export type CupKind = z.infer<typeof cupKind>

const base = {
  cup: cupKind,
  v: z.literal(1),
  /** The first pairs, drawn at random. */
  order: z.array(z.int()),
  done: z.array(doneSchema),
  /** Who is ready for their next duel. */
  ready: z.array(z.int()),
  phase: z.enum(['playing', 'over']),
  winner: z.int().nullable(),
}
type Base = z.infer<z.ZodObject<typeof base>>
/** What a cup has to know of its duels. */
export interface DuelState {
  phase: string
  /** One of the two players, or null after a draw. */
  winner: number | null
  rng: number
}
export type CupState<Duel = DuelState> = Base & {
  rng: number
  /** The duels of this round. They run at the same time. */
  duels: { n: number; at: [number, number]; duel: Duel }[]
  /** What a match was started with. A tournament has the plain rules. */
  options?: unknown
}
const acrossSchema = z.object({
  n: z.int(),
  at: pairSchema,
  turn: z.int().nullable(),
  /** How far each of them is: lanes held for good, or points on the table. */
  score: pairSchema,
  /** Cards that can still be drawn. */
  left: z.int(),
})
export type CupView<View = unknown> = Base & {
  me: number
  /** The duel of this seat in this round. Its view counts the two players as 0 and 1. */
  mine: { n: number; at: [number, number]; view: View } | null
  /** What everybody can see of the other duels. */
  across: z.infer<typeof acrossSchema>[]
}
export const isCupView = <View extends object>(view: View | CupView<View>): view is CupView<View> =>
  'cup' in view
/** Ready for the next duel. */
const onwardSchema = z.object({ type: z.literal('onward') })
export type Onward = z.infer<typeof onwardSchema>

type Board = Pick<CupState, 'cup' | 'order' | 'done'>
const ROUNDS = {
  single: [[1, 2], [3]],
  double: [[1, 2], [3, 4], [5], [6], [7]],
  match: [[1], [2], [3]],
}

const pair = (a?: number, b?: number): Fixture['at'] | null =>
  a === undefined || b === undefined ? null : [a, b]
/**
 * Who plays a duel, or null when nobody knows yet. The numbers are those of the official sheet: the
 * winners meet in 3, the losers in 4, and whoever survives the losers comes back in 6.
 */
export function playersOf(board: Board, n: number): Fixture['at'] | null {
  const { cup, order, done } = board
  // The third game is only played when both have won one.
  if (cup === 'match')
    return n === 3 && order.some((seat) => isOut(board, seat)) ? null : pair(order[0], order[1])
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
const LIVES = { single: 1, double: 2, match: 2 }
export const lossesOf = ({ done }: Pick<Board, 'done'>, seat: number) =>
  done.filter(({ loser }) => loser === seat).length
export const winsOf = ({ done }: Pick<Board, 'done'>, seat: number) =>
  done.filter(({ winner }) => winner === seat).length
export const isOut = (board: Board, seat: number) => lossesOf(board, seat) >= LIVES[board.cup]

/** Is every duel of this round over? */
const isPause = ({ duels }: Pick<CupState, 'duels'>) =>
  duels.every(({ duel }) => duel.phase === 'over')

/** The duel that a seat plays now, and which of its two places the seat has. */
export function duelOf<Duel>({ duels }: Pick<CupState<Duel>, 'duels'>, seat: number) {
  const own = duels.find(({ at }) => at.includes(seat))
  return own && { ...own, place: own.at.indexOf(seat) }
}

interface CupSettings<Duel, Options> {
  /** The rules for each duel of a tournament. A match keeps those of its table. */
  plain: Options
  /** Which cup these players want, or null for a plain game. */
  cupFor: (options: Options, seats: number) => CupKind | null
  /** What others see of a duel beside their own. */
  glance: (duel: Duel) => Pick<CupView['across'][number], 'score' | 'left'>
}

/** A game for a table: one game for everyone, or several duels that belong together. */
export function withCups<Duel extends DuelState, Action extends { type: string }, View, Options>(
  rules: DuelRules<Duel, Action, View, Options>,
  { plain, cupFor, glance }: CupSettings<Duel, Options>,
): DuelRules<Duel | CupState<Duel>, Action | Onward, View | CupView<View>, Options> {
  type Cup = CupState<Duel>
  const stateSchema: z.ZodType<Cup> = z.object({
    ...base,
    rng: z.int(),
    duels: z.array(z.object({ n: z.int(), at: pairSchema, duel: rules.stateSchema })),
    options: rules.optionsSchema.optional(),
  })
  const viewSchema: z.ZodType<CupView<View>> = z.object({
    ...base,
    me: z.int(),
    mine: z.object({ n: z.int(), at: pairSchema, view: rules.viewSchema }).nullable(),
    across: z.array(acrossSchema),
  })
  const isCup = (state: Duel | Cup): state is Cup => 'cup' in state
  const isOnward = (action: Action | Onward): action is Onward => action.type === 'onward'

  function begin(state: Cup) {
    state.ready = []
    const options = rules.optionsSchema.safeParse(state.options).data ?? plain
    state.duels = nextUp(state).map(({ n, at }) => {
      // In a match they take turns in going first.
      const last = state.cup === 'match' ? state.duels[0]?.at : undefined
      const [seats, rng] = last ? [last.toReversed(), state.rng] : shuffle(at, state.rng)
      const duel = rules.create(rng, 2, options)
      state.rng = duel.rng
      // The first of the two begins.
      return { n, at: [seats[0]!, seats[1]!], duel }
    })
  }

  function create(seed: number, cup: CupKind, options: Options): Cup {
    const [order, rng] = shuffle(range(0, cup === 'match' ? 1 : 3), seed)
    const state: Cup = {
      cup,
      v: 1,
      order,
      done: [],
      ready: [],
      phase: 'playing',
      winner: null,
      rng,
      duels: [],
      options: cup === 'match' ? options : plain,
    }
    begin(state)
    return state
  }

  function turnsOf(state: Cup): number[] {
    if (state.phase === 'over') return []
    if (isPause(state))
      return nextUp(state).flatMap(({ at }) => at.filter((seat) => !state.ready.includes(seat)))
    return state.duels.flatMap(({ at, duel }) => {
      const turn = rules.turnOf(duel)
      return turn === null ? [] : [at[turn]!]
    })
  }
  const turnOf = (state: Cup) => turnsOf(state)[0] ?? null

  function movesOf(state: Cup, seat = turnOf(state)): (Action | Onward)[] {
    if (seat === null || !turnsOf(state).includes(seat)) return []
    const own = duelOf(state, seat)
    return isPause(state) || !own ? [{ type: 'onward' }] : rules.movesOf(own.duel)
  }

  function play(current: Cup, seat: number, action: Action | Onward): MoveResult<Cup> {
    if (current.phase === 'over')
      return refuse(t('This tournament is over.', 'Dieses Turnier ist vorbei.'))
    if (!turnsOf(current).includes(seat))
      return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
    const state = structuredClone(current)
    if (isOnward(action)) {
      if (!isPause(state))
        return refuse(t('Finish this duel first.', 'Beende zuerst dieses Duell.'))
      state.ready.push(seat)
      if (turnsOf(state).length === 0) begin(state)
      return { ok: true, state }
    }
    const own = duelOf(state, seat)
    if (!own || isPause(state))
      return refuse(t('Wait for the next duel.', 'Warte auf das nächste Duell.'))
    const result = rules.play(own.duel, own.place, action)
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

  function viewFor(state: Cup, me: number): CupView<View> {
    const { rng: _rng, duels, options: _options, ...open } = state
    const own = duelOf(state, me)
    return {
      ...open,
      me,
      mine: own ? { n: own.n, at: own.at, view: rules.viewFor(own.duel, own.place) } : null,
      across: duels
        .filter(({ n }) => n !== own?.n)
        .map(({ n, at, duel }) => {
          const turn = rules.turnOf(duel)
          const { score, left } = glance(duel)
          return { n, at, turn: turn === null ? null : at[turn]!, score, left }
        }),
    }
  }

  return {
    stateSchema: z.union([rules.stateSchema, stateSchema]),
    actionSchema: z.union([rules.actionSchema, onwardSchema]),
    viewSchema: z.union([rules.viewSchema, viewSchema]),
    optionsSchema: rules.optionsSchema,
    seats: rules.seats,
    create(seed, seats, options) {
      const cup = cupFor(options, seats)
      return cup ? create(seed, cup, options) : rules.create(seed, seats, options)
    },
    turnOf: (state) => (isCup(state) ? turnOf(state) : rules.turnOf(state)),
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
        : rules.outcomeFor(state, seat),
    play(state, seat, action) {
      if (isCup(state)) return play(state, seat, action)
      return isOnward(action)
        ? refuse(t('There is no tournament.', 'Es gibt kein Turnier.'))
        : rules.play(state, seat, action)
    },
    viewFor: (state, seat) => (isCup(state) ? viewFor(state, seat) : rules.viewFor(state, seat)),
    movesOf: (state, seat) => (isCup(state) ? movesOf(state, seat) : rules.movesOf(state)),
  }
}
