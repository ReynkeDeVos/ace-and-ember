import type { GameId } from '#/games/catalog'

/**
 * A lesson is a real game with a prepared deck. The normal board and the normal rules run it, and
 * a coach says what matters. So nothing in it can differ from the game that follows.
 */
export interface Step<Action = object> {
  /** At most three short sentences. */
  say: string
  /** The move the player has to find. Without one the coach only talks. */
  do?: Action
  /** Moves of the others that play when the step begins, one after the other. */
  auto?: Action[]
  /** What glows, as CSS selectors. The cards of `do` glow by themselves. */
  look?: string[]
  /** The move is a button, so its cards do not glow. */
  onlyLook?: boolean
}

export interface Chapter<State = object, Action = object> {
  title: string
  /** Everyone at the table, for games with others. The player has the first seat. */
  names?: string[]
  /** The table as this part begins. */
  start: () => State
  /** The last step always talks. */
  steps: Step<Action>[]
}

export interface Lesson {
  game: GameId
  chapters: Chapter[]
}

export const teach = <State extends object, Action extends object>(
  game: GameId,
  chapters: Chapter<State, Action>[],
): Lesson => ({ game, chapters })

const plain = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map((item) => JSON.stringify(plain(item))).toSorted((a, b) => a.localeCompare(b))
    : value && typeof value === 'object'
      ? Object.entries(value)
          .filter(([, part]) => part !== undefined)
          .map(([key, part]) => [key, plain(part)])
          .toSorted(([a], [b]) => String(a).localeCompare(String(b)))
      : value
/** The same move, in whatever order its cards were chosen. */
export const sameMove = (a: unknown, b: unknown) =>
  JSON.stringify(plain(a)) === JSON.stringify(plain(b))

/** Every card that a move names. */
export const cardsIn = (move: object): string[] =>
  Object.values(move).flatMap((part: unknown) =>
    (Array.isArray(part) ? part : [part]).filter(
      (id) => typeof id === 'string' && /^(?:clubs|diamonds|hearts|spades|joker)-/.test(id),
    ),
  )
