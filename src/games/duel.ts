import type { z } from 'zod'

import type { MoveResult } from './cards'

/** One of the two sides of a duel. */
export type Side = 0 | 1
export const other = (side: Side): Side => (side === 0 ? 1 : 0)

export type Outcome = 'won' | 'lost' | 'draw'

/** What every game against each other offers to a table, to a phone and to a computer player. */
export interface DuelRules<State, Action, View, Options = object> {
  stateSchema: z.ZodType<State>
  actionSchema: z.ZodType<Action>
  viewSchema: z.ZodType<View>
  optionsSchema: z.ZodType<Options>
  /** How many players it takes. */
  seats: readonly number[]
  /** A game can let another seat than the first one begin. */
  create: (seed: number, seats: number, options: Options, first?: number) => State
  /** The seat that has to decide now. Null when the game is over. */
  turnOf: (state: State) => number | null
  /** Null while the game runs. */
  outcomeFor: (state: State, seat: number) => Outcome | null
  play: (state: State, seat: number, action: Action) => MoveResult<State>
  /** Everything this seat may know. */
  viewFor: (state: State, seat: number) => View
  /** Every legal move of the seat that has to decide, or of a seat from `turnsOf`. */
  movesOf: (state: State, seat?: number) => Action[]
  /** Everyone who may decide now, for games that run beside each other. Null for a single game. */
  turnsOf?: (state: State) => number[] | null
  /** Does a move of the one seat change the table of the other? Without it, always. */
  sharesTable?: (state: State, a: number, b: number) => boolean
  /** Has this seat lost for good while the others play on? */
  isOut?: (state: State, seat: number) => boolean
}

/** For games in which one side beats the other. */
export const outcome = (over: boolean, winner: number | null, side: number): Outcome | null =>
  !over ? null : winner === null ? 'draw' : winner === side ? 'won' : 'lost'
