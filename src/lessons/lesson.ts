import type { AnyCard } from '#/games/cards'
import type { GameId } from '#/games/catalog'
import { t } from '#/lib/language'

import type { TopicId } from './topics'

/**
 * A lesson is a real game with stacked cards. The normal board and the normal rules run it from
 * beginning to end, and a coach says what matters. So nothing in it can differ from the game that
 * follows, and each move leads to the next rule by itself.
 */
export interface Step<Action = object, State = object> {
  /**
   * At most three short sentences. Where others play too, the words for a move of `auto` come with
   * that move and tell what was played. Several such moves need one text each, which add up.
   */
  say: string | string[]
  /** The move the player has to find. Without one the coach only talks. */
  do?: Action
  /** The order of its cards matters too. */
  ordered?: boolean
  /** Moves that play by themselves when the step begins, one after the other. */
  auto?: Action[]
  /** Those moves show nothing new and only bring the game on, so they play a little faster. */
  fast?: boolean
  /** What glows, as CSS selectors. The cards of `do` glow by themselves. */
  look?: string[]
  /** The move is a button, so its cards do not glow. */
  onlyLook?: boolean
  /** Puts hidden cards in order after the move, such as those of a new hand. */
  stack?: (state: State) => State
}

/** What a step has said after so many of its moves. Without a number, everything. */
export const wordsOf = ({ say }: Pick<Step, 'say'>, moves?: number) =>
  [say].flat().slice(0, moves).join(' ')

/** The cards a game is played with, and what each of its piles is for. */
export interface Kit {
  groups: {
    name: string
    cards: AnyCard[]
    /** Stays in the box. */
    out?: boolean
  }[]
  /** What the coach says about them, and which groups glow meanwhile. */
  steps: { say: string; lit?: number[] }[]
}

export interface Chapter<State = object, Action = object> {
  title: string
  /** Each topic is a lesson of its own and begins with its own table. */
  topic: TopicId
  /** Everyone at the table, the player first. Without it you and Mia, in Regicide and Inferno you alone. */
  names?: string[]
  /** A new table. Without it the game of the part before goes on. */
  start?: () => State
  /** Shown on the empty table before the first card is dealt. */
  kit?: Kit
  /** Said while the old table is cleared and the new one is dealt. */
  scene?: string
  steps: Step<Action, State>[]
}

/** Said before the table of a topic is laid. It also says who else plays. */
export const tableFor = (count: 2 | 3 | 4) =>
  ({
    2: t(
      'You know the base game already. I’ll set a new table for you and Mia.',
      'Das Basisspiel kennst du schon. Ich decke einen neuen Tisch für dich und Mia.',
    ),
    3: t(
      'I’ll set the table for three. Mia and Ben play with you.',
      'Ich decke den Tisch für drei. Mia und Ben spielen mit dir.',
    ),
    4: t(
      'I’ll set the table for four. Mia, Ben and Kim play with you.',
      'Ich decke den Tisch für vier. Mia, Ben und Kim spielen mit dir.',
    ),
  })[count]
export const THREE = ['You', 'Mia', 'Ben']
export const FOUR = [...THREE, 'Kim']

export interface Lesson {
  game: GameId
  topic: TopicId
  chapters: Chapter[]
}

/** Chapters without a topic belong to the base game. */
export const teach = <State extends object, Action extends object>(
  game: GameId,
  chapters: (Omit<Chapter<State, Action>, 'topic'> & { topic?: TopicId })[],
): Lesson => ({
  game,
  topic: 'base',
  // Each game has its own state, and only its own rules ever change it.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  chapters: chapters.map((chapter) => ({
    topic: 'base',
    ...chapter,
    // The player tells moves apart by their object, so one written once and used twice is copied.
    steps: chapter.steps.map((step) =>
      step.auto ? { ...step, auto: step.auto.map((move) => ({ ...move })) } : step,
    ),
  })) as unknown as Chapter[],
})

const plain = (value: unknown, ordered: boolean): unknown =>
  Array.isArray(value)
    ? ordered
      ? value
      : value
          .map((item) => JSON.stringify(plain(item, false)))
          .toSorted((a, b) => a.localeCompare(b))
    : value && typeof value === 'object'
      ? Object.entries(value)
          .filter(([, part]) => part !== undefined)
          .map(([key, part]) => [key, plain(part, ordered)])
          .toSorted(([a], [b]) => String(a).localeCompare(String(b)))
      : value
/** The same move, in whatever order its cards were chosen unless that matters. */
export const sameMove = (a: unknown, b: unknown, ordered = false) =>
  JSON.stringify(plain(a, ordered)) === JSON.stringify(plain(b, ordered))

/** Every card that a move names. */
export const cardsIn = (move: object): string[] =>
  Object.values(move).flatMap((part: unknown) =>
    (Array.isArray(part) ? part : [part]).filter(
      (id) => typeof id === 'string' && /^(?:clubs|diamonds|hearts|spades|stars|joker)-/.test(id),
    ),
  )
