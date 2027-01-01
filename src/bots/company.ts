import type { TableGame } from '#/games/catalog'
import type { Remark } from '#/games/chatter'
import { TABLES } from '#/games/tables'

import type { Level } from './levels'
import { choosingNext } from './signals'

/** What computer players are called. There is always a name that no person at the table has. */
export const NAMES = ['Mia', 'Ben', 'Kim', 'Leo']
/** Whoever lost the connection while a computer asks who goes next has this long to come back. */
export const TIME_TO_RETURN = 30_000

type IsComputer = (seat: number) => boolean

/** A companion always does its best. A duel that nobody watches only has to be quick. */
export const levelOf = (game: TableGame, level: Level, beside: boolean): Level =>
  game === 'regicide'
    ? 'strong'
    : beside && (game === 'duel52' || game === 'cuttle')
      ? 'easy'
      : level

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

/**
 * How long a computer waits for those answers. People take all the time they want, so it has no end
 * while one of them is there to answer, or while nobody is at the table. Null when nothing is asked.
 */
export function timeToAnswer(
  game: TableGame,
  state: object,
  seats: readonly { computer: boolean; online: boolean }[],
): number | null {
  const awaits = (settled: IsComputer) => awaitsSignal(game, state, settled)
  if (!awaits((seat) => seats[seat]!.computer)) return null
  const empty = seats.every(({ computer, online }) => computer || !online)
  const asks = awaits((seat) => seats[seat]!.computer || !seats[seat]!.online)
  return empty || asks ? Infinity : TIME_TO_RETURN
}

/**
 * What the computers could say about a move at a table with several people. A remark is always meant
 * for one of them, whoever moved first. The others hear it as well.
 */
export function tableTalk(
  game: TableGame,
  [before, after]: [before: object, after: object],
  mover: number,
  seats: number,
  isComputer: IsComputer,
): Remark[] {
  const { talk, viewFor } = TABLES[game]
  const around = Array.from({ length: seats }, (_, i) => (mover + i) % seats)
  const mate = around.find(isComputer)
  return around
    .filter((seat) => !isComputer(seat))
    .flatMap((person) => talk(viewFor(before, person), viewFor(after, person)))
    .flatMap((remark) => {
      if (isComputer(remark.seat)) return [remark]
      // In Regicide all are on one side, so a computer may say what the next person keeps quiet about.
      return game === 'regicide' && remark.seat !== mover && mate !== undefined
        ? [{ ...remark, seat: mate }]
        : []
    })
}
