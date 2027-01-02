import type { MoveResult } from '#/games/cards'
import { isTeam, type TableGame } from '#/games/catalog'
import { SIGNALS, type Remark } from '#/games/chatter'
import { infernoSchema } from '#/games/inferno'
import type { Signal } from '#/games/regicide'
import { TABLES } from '#/games/tables'

import type { Level } from './levels'
import { choosingNext, heedSignals, withSignals } from './signals'

/** What computer players are called. There is always a name that no person at the table has. */
export const NAMES = ['Mia', 'Ben', 'Kim', 'Leo']
/** With several people at the table, a computer waits this long to hear who would like to go next. */
export const TIME_TO_ANSWER = 30_000
/** A moment to read the answers, before it chooses. */
const TIME_TO_CHOOSE = 2500

type IsComputer = (seat: number) => boolean

/** Who sits at a table, and how well its computers play. */
interface Company {
  game: TableGame
  seats: number
  isComputer: IsComputer
  level: Level
}
/**
 * The computers at a table, the same on one phone and at a shared table. Whoever asks does the
 * thinking and the waiting, because a phone and a server do that in different ways.
 */
export const companyAt = ({ game, seats, isComputer, level }: Company) => ({
  /** The computer that moves next, and how long it waits for people before it chooses. */
  next(state: object) {
    const next = nextComputer(game, state, seats, isComputer)
    return (
      next && {
        ...next,
        level: levelOf(game, level, next.beside),
        wait: timeToChoose(game, state, seats, isComputer),
      }
    )
  },
  /** Plays a move of anybody. A computer heeds what was signalled, and all of them answer at once. */
  play: (state: unknown, seat: number, action: unknown): MoveResult<object> => {
    const heeded = isComputer(seat) ? heedSignals(game, state, action, isComputer) : action
    const result = TABLES[game].play(state, seat, heeded)
    return result.ok ? { ok: true, state: withSignals(game, result.state, isComputer) } : result
  },
  /** The table after somebody has said whether they would like to go next. Null when nobody asks them. */
  signal(state: unknown, seat: number, signal: Signal): object | null {
    const table = choosingNext(game, state)
    if (!table || table.turn === seat) return null
    return { ...table, signals: table.signals.map((old, i) => (i === seat ? signal : old)) }
  },
  /** What they say about a move. After a Jester all answer, otherwise one of them may speak up. */
  words(
    change: [before: object, after: object],
    mover: number,
  ): { all: boolean; remarks: Remark[] } {
    const answers = (choosingNext(game, change[1])?.signals ?? []).flatMap(
      (signal, seat): Remark[] => (signal ? [{ seat, weight: 3, lines: SIGNALS()[signal] }] : []),
    )
    return answers.length > 0
      ? { all: true, remarks: answers }
      : { all: false, remarks: tableTalk(game, change, mover, seats, isComputer) }
  },
})

/** A companion always does its best. A duel that nobody watches only has to be quick. */
const levelOf = (game: TableGame, level: Level, beside: boolean): Level => {
  if (isTeam(game)) return 'strong'
  const quick = beside && (game === 'duel52' || game === 'cuttle')
  return quick && level === 'strong' ? 'easy' : level
}

/** The computer that moves next. A table with a person at it comes before the games beside it. */
function nextComputer(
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
function awaitsSignal(game: TableGame, state: object, isComputer: IsComputer) {
  if (game === 'inferno') {
    const { phase, waiting } = infernoSchema.parse(state)
    // People may take the Jester first.
    return phase === 'claim' && waiting.some((seat) => !isComputer(seat))
  }
  return (
    choosingNext(game, state)?.signals.some(
      (signal, seat) => signal === null && !isComputer(seat),
    ) ?? false
  )
}

/**
 * How long a computer waits before it chooses. A person who plays with computers alone takes all the
 * time they want. Null when there is nothing to choose.
 */
function timeToChoose(
  game: TableGame,
  state: object,
  seats: number,
  isComputer: IsComputer,
): number | null {
  if (awaitsSignal(game, state, isComputer)) {
    const people = Array.from({ length: seats }, (_, seat) => seat).filter((i) => !isComputer(i))
    return people.length > 1 ? TIME_TO_ANSWER : Infinity
  }
  return choosingNext(game, state) && TIME_TO_CHOOSE
}

/**
 * What the computers could say about a move. A remark is always meant for one of the people at the
 * table, whoever moved first. The others hear it as well. Where computers play each other beside
 * them, they talk to each other, but keep their small talk to themselves.
 */
function tableTalk(
  game: TableGame,
  [before, after]: [before: object, after: object],
  mover: number,
  seats: number,
  isComputer: IsComputer,
): Remark[] {
  const { talk, viewFor, sharesTable } = TABLES[game]
  const around = Array.from({ length: seats }, (_, i) => (mover + i) % seats)
  const mate = around.find(isComputer)
  const there = around.filter((seat) => sharesTable(before, mover, seat))
  const people = there.filter((seat) => !isComputer(seat))
  return (people.length > 0 ? people : there)
    .flatMap((seat) => talk(viewFor(before, seat), viewFor(after, seat)))
    .filter(({ weight }) => people.length > 0 || weight > 1)
    .flatMap((remark) => {
      if (isComputer(remark.seat)) return [remark]
      // In Regicide and Inferno all are on one side, so a computer may say what the next person keeps quiet about.
      return isTeam(game) && remark.seat !== mover && mate !== undefined
        ? [{ ...remark, seat: mate }]
        : []
    })
}
