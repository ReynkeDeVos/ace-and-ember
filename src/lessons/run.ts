import { GAME_INFO, sideOf } from '#/games/catalog'
import type { Coach } from '#/lib/coach'
import { t } from '#/lib/language'

import { cardsIn, sameMove, wordsOf, type Lesson } from './lesson'
import { tableAt } from './play'
import { topicOf } from './topics'

/** The time to read one letter, in milliseconds, and the most that a text holds up its moves. */
const READ = 35
const MOST_READ = 4500

/** Others answer soon after a tap, but the player first sees what an own move has done. */
const ANSWER = 300
const ANSWER_MOVE = 1200
/** Between two moves of others there is time for the words about the first one. */
const LEAST_BETWEEN = 1100
const MOST_BETWEEN = 2500

/** Where the game stands in the steps of a part. */
interface Place {
  at: 'step'
  part: number
  step: number
  /** How many moves have played by themselves in this step. */
  moved: number
  /** How often a different move was tried. */
  nudged: number
}

/** Where a lesson stands. */
export interface Run {
  /** The table that was laid last, counted so each one starts clean, and the part it was laid for. */
  table: { number: number; part: number; start: object }
  now:
    | Place
    /** The coach tells about the cards before they are dealt. */
    | { at: 'kit'; word: number }
    /** Or only says, over the empty table, which game comes next. */
    | { at: 'scene' }
    | { at: 'shuffle' }
    | { at: 'end' }
}

const placeAt = (part: number, step = 0): Place => ({ at: 'step', part, step, moved: 0, nudged: 0 })

/** Every table is laid here, whether the lesson begins, goes on or is repeated. */
function lay(lesson: Lesson, part: number, number: number): Run {
  const { kit, scene } = lesson.chapters[part]!
  return {
    table: { number, part, start: tableAt(lesson, part) },
    now: kit ? { at: 'kit', word: 0 } : { at: scene ? 'scene' : 'shuffle' },
  }
}
export const begin = (lesson: Lesson) => lay(lesson, 0, 0)
export const openPart = (lesson: Lesson, { table }: Run, part: number) =>
  lay(lesson, part, table.number + 1)

/** The player has read the words. Where that needs another table, the state has a new `table`. */
export function goOn(lesson: Lesson, run: Run): Run {
  const { table, now } = run
  const { chapters } = lesson
  if (now.at === 'kit' && chapters[table.part]?.kit?.steps[now.word + 1])
    return { table, now: { at: 'kit', word: now.word + 1 } }
  if (now.at === 'kit' || now.at === 'scene') return { table, now: { at: 'shuffle' } }
  if (now.at !== 'step') return run
  const { part, step } = now
  if (chapters[part]?.steps[step + 1]) return { table, now: placeAt(part, step + 1) }
  const next = chapters[part + 1]
  if (!next) return { table, now: { at: 'end' } }
  // Without a table of its own, a part goes on with the same game, and nothing on the table changes.
  return next.start ? openPart(lesson, run, part + 1) : { table, now: placeAt(part + 1) }
}
/** The cards are shuffled and lie on the table. */
export const dealt = ({ table, now }: Run): Run => ({
  table,
  now: now.at === 'shuffle' ? placeAt(table.part) : now,
})
/** A move of the step was played, by the player or by itself. */
export function played(lesson: Lesson, run: Run): Run {
  const { table, now } = run
  if (now.at !== 'step') return run
  return autoOf(lesson, now) ? { table, now: { ...now, moved: now.moved + 1 } } : goOn(lesson, run)
}
/** The player tried a different move. */
export const nudge = ({ table, now }: Run): Run => ({
  table,
  now: now.at === 'step' ? { ...now, nudged: now.nudged + 1 } : now,
})

const stepOf = ({ chapters }: Lesson, { part, step }: Place) => chapters[part]!.steps[step]!
const autoOf = (lesson: Lesson, place: Place) => stepOf(lesson, place).auto?.[place.moved]

/** Is this the move that the lesson waits for? */
export function awaits(lesson: Lesson, { now }: Run, action: object) {
  if (now.at !== 'step') return false
  const { do: wanted, ordered } = stepOf(lesson, now)
  return action === autoOf(lesson, now) || (!!wanted && sameMove(action, wanted, ordered))
}
/** Puts the hidden cards in order once the step has played all its moves. */
export function stackAfter<State extends object>(lesson: Lesson, { now }: Run, state: State) {
  if (now.at !== 'step') return state
  const step = stepOf(lesson, now)
  return !step.stack || now.moved < (step.auto?.length ?? 0) - 1
    ? state
    : // The step belongs to this game, so it knows its state.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      (step.stack(state) as State)
}

export const nameOf = ({ game, topic }: Lesson) =>
  topic === 'base' ? GAME_INFO[game].name : (topicOf(game, topic)?.title ?? '')

interface Shown extends Pick<
  Coach,
  'say' | 'auto' | 'pause' | 'nudged' | 'retells' | 'title' | 'progress'
> {
  part: number
  /** What the coach points at, as CSS selectors. */
  glow: string[]
  /** The button, while the player has no move to find. */
  next: { label: string; ready: boolean } | null
}

/** What is shown now. Null once the lesson has ended. */
export function shownAt(lesson: Lesson, { table, now }: Run): Shown | null {
  if (now.at === 'end') return null
  if (now.at === 'step') return shownOnTable(lesson, table.part, now)
  // Over the empty table the coach says something else than in the step that comes next.
  const first = shownOnTable(lesson, table.part, placeAt(table.part))
  const { kit, scene } = lesson.chapters[table.part]!
  const told = now.at === 'kit' ? kit?.steps[now.word] : undefined
  return {
    ...first,
    // While the cards are shuffled, the last words about them stay.
    say: (told ?? kit?.steps.at(-1))?.say ?? scene ?? first.say,
    glow: (told?.lit ?? []).map((group) => `[data-kit="${group}"]`),
    auto: undefined,
    next: { label: t('Go on', 'Weiter'), ready: now.at !== 'shuffle' },
    title: told ? nameOf(lesson) : first.title,
    progress:
      now.at === 'kit' && kit
        ? (now.word + 1) / kit.steps.length
        : table.number === 0
          ? 0
          : first.progress,
  }
}

function shownOnTable(lesson: Lesson, laidFor: number, place: Place): Shown {
  const { game, chapters } = lesson
  const { part, moved, nudged } = place
  const { title, names, steps } = chapters[part]!
  const step = stepOf(lesson, place)
  const auto = autoOf(lesson, place)
  /** Somebody else plays, and the words tell what they did. Alone, the coach first says what to watch. */
  const reports = !!step.auto && (sideOf(game) === 'rivals' || names !== undefined)
  /** The step before, unless this table was only just laid. */
  const earlier =
    place.step > 0
      ? steps[place.step - 1]
      : laidFor === part
        ? undefined
        : chapters[part - 1]?.steps.at(-1)
  const words = !reports
    ? wordsOf(step)
    : moved > 0
      ? wordsOf(step, moved)
      : // Nothing has happened yet, so the last words stay.
        earlier
        ? wordsOf(earlier)
        : t('We go on from here.', 'Hier geht es weiter.')
  const read = ([step.say].flat()[reports ? moved - 1 : 0]?.length ?? 0) * READ
  const pause = reports
    ? moved > 0
      ? Math.min(Math.max(read, LEAST_BETWEEN), MOST_BETWEEN)
      : earlier?.do
        ? ANSWER_MOVE
        : ANSWER
    : // The text comes first, then each move can be followed on its own.
      Math.max(moved === 0 ? Math.min(read, MOST_READ) : 0, step.fast ? 750 : 1100)
  const lastStep = place.step === steps.length - 1
  const label =
    lastStep && part === chapters.length - 1
      ? t('Finish', 'Fertig')
      : lastStep && chapters[part + 1]?.start
        ? t('Next table', 'Nächster Tisch')
        : t('Go on', 'Weiter')
  return {
    part,
    say: words,
    glow: [
      // What others aim at is not given away before they play.
      ...(reports && moved === 0 ? [] : (step.look ?? [])),
      // The place in the ground where the coach digs next.
      ...(auto && 'cell' in auto ? [`[data-cell="${String(auto.cell)}"]`] : []),
      ...(step.do && !step.onlyLook ? cardsIn(step.do).map((id) => `[data-card="${id}"]`) : []),
    ],
    auto,
    pause,
    next: step.do ? null : { label, ready: !auto },
    nudged,
    retells: reports && moved > 0,
    title: chapters.length > 1 ? `${part + 1}. ${title}` : title,
    progress: (place.step + 1) / steps.length,
  }
}
