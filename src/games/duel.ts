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
  create: (seed: number, seats: number, options: Options) => State
  /** The seat that has to decide now. Null when the game is over. */
  turnOf: (state: State) => number | null
  /** Null while the game runs. */
  outcomeFor: (state: State, seat: number) => Outcome | null
  play: (state: State, seat: number, action: Action) => MoveResult<State>
  /** Everything this seat may know. */
  viewFor: (state: State, seat: number) => View
  /** Every legal move of the seat that has to decide. */
  movesOf: (state: State) => Action[]
}

/** For games in which one side beats the other. */
export const outcome = (over: boolean, winner: number | null, side: number): Outcome | null =>
  !over ? null : winner === null ? 'draw' : winner === side ? 'won' : 'lost'
