import type { TableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'

import type { Level } from './levels'
import { choosingNext } from './signals'

/** What computer players are called. There is always a name that no person at the table has. */
export const NAMES = ['Mia', 'Ben', 'Kim', 'Leo']
/** Time to say whether you would like to go next, before a computer chooses. */
export const TIME_TO_SIGNAL = 6000

type IsComputer = (seat: number) => boolean

/** A companion always does its best. A duel that nobody watches only has to be quick. */
export const levelOf = (game: TableGame, level: Level, beside: boolean): Level =>
  game === 'regicide' ? 'strong' : beside && game === 'duel52' ? 'easy' : level

/** The computer that moves next. A table with a person at it comes before the games beside it. */
export function nextComputer(
  game: TableGame,
  state: object,
  seats: number,
  isComputer: IsComputer,
): { seat: number; beside: boolean } | null {
  const people = Array.from({ length: seats }, (_, seat) => seat).filter((i) => !isComputer(i))
  const waiting = TABLES[game]
    .turnsOf(state)
    .filter(isComputer)
    .map((seat) => ({
      seat,
      beside: !people.some((person) => TABLES[game].sharesTable(state, person, seat)),
    }))
  return waiting.find(({ beside }) => !beside) ?? waiting[0] ?? null
}

/** A computer has to choose after a Jester, and somebody has not said yet what they would like. */
export const awaitsSignal = (game: TableGame, state: object, isComputer: IsComputer) =>
  choosingNext(game, state)?.signals.some((signal, seat) => signal === null && !isComputer(seat)) ??
  false
