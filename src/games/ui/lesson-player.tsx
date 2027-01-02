import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { GraduationCap } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Deck } from '#/components/deck'
import { Ending } from '#/components/ending'
import { ActionPanel, GameFrame } from '#/components/game-frame'
import { LearnButton } from '#/components/learn-button'
import { Button, buttonVariants } from '#/components/ui/button'
import { DrawerClose } from '#/components/ui/drawer'
import { GAME_INFO, isSolo, isTableGame, isTeam, sideOf, type GameId } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import { cardsIn, sameMove, wordsOf, type Lesson } from '#/lessons/lesson'
import { tableAt } from '#/lessons/play'
import { topicOf, topicsOf } from '#/lessons/topics'
import { isCalm } from '#/lib/beat'
import { CoachContext, useCoach, useCoachMoves } from '#/lib/coach'
import { t } from '#/lib/language'
import { changeWaits, playShuffle, SHUFFLE_TIME, sweepTable, withCardMotion } from '#/lib/motion'
import { finishLesson, savesOf, useFinishedLessons } from '#/lib/profile'

import { CaptureGame } from './capture-game'
import { DeadGame } from './dead-game'
import { EmissaryGame } from './emissary-game'
import { LessonKit } from './lesson-kit'
import { useLocalTable } from './local-table'
import { LoopGame } from './loop-game'
import { ScoundrelGame } from './scoundrel-game'
import { TableBoard } from './table-board'
import { TreasureGame } from './treasure-game'

const SOLO: Partial<Record<GameId, () => ReactNode>> = {
  scoundrel: ScoundrelGame,
  loop: LoopGame,
  treasure: TreasureGame,
  capture: CaptureGame,
  emissary: EmissaryGame,
  dead: DeadGame,
}

/**
 * What the coach points at. A dark gap keeps the yellow ring apart from cream cards, and no table has
 * this yellow. It stays lit when motion is reduced.
 */
const GLOW =
  'border-radius: 0.5rem; outline: 5px solid var(--color-pointer); outline-offset: 3px; box-shadow: 0 0 0 3px var(--night), 0 0 1.6rem 0.9rem color-mix(in srgb, var(--color-pointer) 65%, transparent); z-index: 20; animation: hint 650ms ease-in-out infinite alternate'

/** The time to read one letter, in milliseconds, and the most that a text holds up its moves. */
const READ = 35
const MOST_READ = 4500

/** Others answer soon after a tap, but the player first sees what an own move has done. */
const ANSWER = 300
const ANSWER_MOVE = 1200
/** Between two moves of others there is time for the words about the first one. */
const LEAST_BETWEEN = 1100
const MOST_BETWEEN = 2500

/**
 * Runs a lesson, always from its beginning. One table stays while its game goes on. Only a part that
 * needs another table clears it, in front of the player.
 */
export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { game, chapters } = lesson
  /** The part and the step in it. */
  const [[part, at], setPlace] = useState<[part: number, at: number]>([0, 0])
  /** Counts the tables, so each one starts clean. */
  const [table, setTable] = useState(() => ({ number: 0, part: 0, start: tableAt(lesson, 0) }))
  /** The table is empty and the cards are shuffled. */
  const [clear, setClear] = useState(true)
  /** What the coach tells about the cards before they are dealt. Null once that is done. */
  const [about, setAbout] = useState<number | null>(chapters[0]?.kit ? 0 : null)
  /** The player has read what the coach says over the empty table. */
  const [heard, setHeard] = useState(false)
  const [nudged, setNudged] = useState(0)
  /** How many moves have played by themselves in a step. */
  const [moved, setMoved] = useState(0)
  const chapter = chapters[part]
  const step = chapter?.steps[at]
  const auto = step?.auto?.[moved]
  const kit = about === null ? undefined : chapter?.kit
  const told = kit?.steps[about ?? 0]
  /** Said over the empty table, before a game without words about its cards. */
  const scene = clear && !chapter?.kit ? chapter?.scene : undefined
  const waits = scene !== undefined && !heard

  useEffect(() => {
    // No text goes away before the player has read it.
    if (!clear || !chapter || kit || waits) return
    playShuffle()
    const timer = setTimeout(
      () => withCardMotion(() => setClear(false), { deals: true }),
      isCalm() ? 0 : SHUFFLE_TIME,
    )
    return () => clearTimeout(timer)
  }, [clear, chapter, kit, waits])

  function goTo(next: number, first: number) {
    setPlace([next, first])
    setNudged(0)
    setMoved(0)
  }
  /** Clears the table and lays the one that a part begins with. */
  async function open(next: number) {
    if (changeWaits()) return
    if (next >= chapters.length) {
      finishLesson(game, lesson.topic)
      withCardMotion(() => goTo(next, 0))
      return
    }
    const start = tableAt(lesson, next)
    await sweepTable()
    withCardMotion(() => {
      goTo(next, 0)
      setAbout(chapters[next]?.kit ? 0 : null)
      setHeard(false)
      setTable(({ number }) => ({ number: number + 1, part: next, start }))
      setClear(true)
    })
  }
  function forward() {
    if (chapter && at < chapter.steps.length - 1) {
      goTo(part, at + 1)
      return
    }
    const next = chapters[part + 1]
    // The same game goes on, so nothing on the table changes.
    if (next && !next.start) goTo(part + 1, 0)
    else void open(part + 1)
  }
  /** The next word about the cards. After the last one they are gathered and shuffled. */
  async function tellOn() {
    if (changeWaits() || !kit || about === null) return
    if (about < kit.steps.length - 1) {
      setAbout(about + 1)
      return
    }
    await sweepTable('middle')
    setAbout(null)
  }
  function repeat() {
    goTo(0, 0)
    setAbout(chapters[0]?.kit ? 0 : null)
    setHeard(false)
    setTable(({ number }) => ({ number: number + 1, part: 0, start: tableAt(lesson, 0) }))
    setClear(true)
  }

  if (!chapter || !step) return <Graduation lesson={lesson} onRepeat={repeat} />
  /** Somebody else plays, and the words tell what they did. Alone, the coach first says what to watch. */
  const reports = !!step.auto && (sideOf(game) === 'rivals' || chapter.names !== undefined)
  const glowing = told
    ? (told.lit ?? []).map((group) => `[data-kit="${group}"]`)
    : [
        // What others aim at is not given away before they play.
        ...(reports && moved === 0 ? [] : (step.look ?? [])),
        // The place in the ground where the coach digs next.
        ...(auto && 'cell' in auto ? [`[data-cell="${String(auto.cell)}"]`] : []),
        ...(step.do && !step.onlyLook ? cardsIn(step.do).map((id) => `[data-card="${id}"]`) : []),
      ]
  /** The step before, unless this table was only just laid. */
  const earlier =
    at > 0
      ? chapter.steps[at - 1]
      : table.part === part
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
  const lastStep = at === chapter.steps.length - 1
  const continues = chapters[part + 1]?.start === undefined
  const Solo = SOLO[game]
  return (
    <CoachContext
      value={{
        saves: savesOf(game, table.start),
        say:
          // While the cards are shuffled, the last words about them stay.
          told?.say ?? (clear ? (chapter.kit?.steps.at(-1)?.say ?? scene) : undefined) ?? words,
        nudged,
        auto: clear ? undefined : auto,
        pause,
        allows(action) {
          if (action === auto || (step.do && sameMove(action, step.do, step.ordered))) return true
          setNudged((times) => times + 1)
          return false
        },
        stack: (state) =>
          // The hidden cards are put in order once the step has played all its moves.
          !step.stack || moved < (step.auto?.length ?? 0) - 1
            ? state
            : // The step belongs to this game, so it knows its state.
              // oxlint-disable-next-line typescript/no-unsafe-type-assertion
              (step.stack(state) as typeof state),
        played() {
          if (auto) setMoved(moved + 1)
          else forward()
        },
        next:
          clear || !step.do
            ? {
                label: clear
                  ? t('Go on', 'Weiter')
                  : part === chapters.length - 1 && lastStep
                    ? t('Finish', 'Fertig')
                    : lastStep && !continues
                      ? t('Next table', 'Nächster Tisch')
                      : t('Go on', 'Weiter'),
                ready: !!told || waits || (!clear && !auto),
                go: told ? () => void tellOn() : waits ? () => setHeard(true) : forward,
              }
            : null,
        retells: reports && moved > 0,
        title: told
          ? nameOf(lesson)
          : chapters.length > 1
            ? `${part + 1}. ${chapter.title}`
            : chapter.title,
        progress: told
          ? ((about ?? 0) + 1) / kit.steps.length
          : clear && table.number === 0
            ? 0
            : (at + 1) / chapter.steps.length,
        parts: <Parts lesson={lesson} now={part} onOpen={(next) => void open(next)} />,
      }}
    >
      {glowing.length > 0 && (told || !clear) && (
        <style>{`:is(${glowing.join()}) { ${GLOW} }`}</style>
      )}
      {clear ? (
        <GameFrame game={game}>
          {kit ? (
            <LessonKit key={table.number} kit={kit} lit={told?.lit ?? []} />
          ) : (
            <div className="relative min-h-0 flex-1">
              <Deck game={game} rests={waits} />
            </div>
          )}
          <ActionPanel hint={null}>{null}</ActionPanel>
        </GameFrame>
      ) : Solo ? (
        <Solo key={table.number} />
      ) : (
        <LessonTable
          key={table.number}
          game={game}
          start={table.start}
          names={chapter.names ?? (isTeam(game) ? [] : ['You', 'Mia'])}
        />
      )}
    </CoachContext>
  )
}

function Parts({
  lesson: { game, topic, chapters },
  now,
  onOpen,
}: {
  lesson: Lesson
  now: number
  onOpen: (part: number) => void
}) {
  return (
    <>
      {topicsOf(game).length > 1 && (
        <LearnButton game={game} now={topic} variant="quiet">
          <GraduationCap />
          {t('Other lessons', 'Andere Lektionen')}
        </LearnButton>
      )}
      <h3 className="mt-2 text-2xl">{t('Chapters', 'Kapitel')}</h3>
      <ol className="grid gap-2">
        {chapters.map(({ title }, i) => (
          <li key={title} className="grid">
            <DrawerClose
              render={
                <Button
                  variant={i === now ? 'glow' : 'quiet'}
                  aria-current={i === now}
                  onClick={() => onOpen(i)}
                >
                  <span className="flex w-full items-center gap-3 text-left">
                    <span className="w-5 text-center">{i + 1}</span>
                    {title}
                  </span>
                </Button>
              }
            />
          </li>
        ))}
      </ol>
    </>
  )
}

/** A table with friends that lives on this phone. The coach plays for everybody else. */
function LessonTable({ game, start, names }: { game: GameId; start: object; names: string[] }) {
  const coach = useCoach()!
  if (!isTableGame(game)) throw new Error(`${game} has no table`)
  const { state, turn, play, board } = useLocalTable(game, start, 0, names, coach.stack)
  useCoachMoves((action) => play(action, coach.played))
  /** While the coach waits for a move, it is yours. Alone you also play the other side. */
  const mover = coach.next ? 0 : turn

  return (
    <GameFrame game={game}>
      <TableBoard
        {...board}
        moves={mover === null ? [] : TABLES[game].movesFor(state, mover)}
        actions={null}
        onSignal={() => {}}
        onAction={(action) => {
          if (changeWaits() || turn !== mover || typeof action !== 'object' || !action) return
          if (coach.allows(action)) play(action, coach.played)
        }}
      />
    </GameFrame>
  )
}

const nameOf = ({ game, topic }: Lesson) =>
  topic === 'base' ? GAME_INFO[game].name : (topicOf(game, topic)?.title ?? '')

function Graduation({ lesson, onRepeat }: { lesson: Lesson; onRepeat: () => void }) {
  const { game, topic } = lesson
  const count = topicsOf(game).length
  const finished = useFinishedLessons(game).length
  return (
    <GameFrame game={game}>
      <Ending
        won
        learned
        game={game}
        title={t('Lesson complete', 'Lektion geschafft')}
        last={
          topic === 'base' ? GAME_INFO[game].name : `${GAME_INFO[game].name}: ${nameOf(lesson)}`
        }
        actions={
          <div
            className={cn(
              'contents',
              // Three in a row are too narrow for a phone.
              isSolo(game) &&
                isTableGame(game) &&
                'max-sm:col-span-full max-sm:grid max-sm:grid-cols-2 max-sm:gap-3 max-sm:px-0! max-sm:*:px-2 max-sm:*:last:col-span-2',
            )}
          >
            {topic === 'nemesis' ? (
              <Link
                to="/computer/$game"
                params={{ game }}
                search={{ rival: 'nemesis' }}
                className={buttonVariants({ size: 'large' })}
              >
                {t('Fight the Nemesis', 'Gegen die Nemesis')}
              </Link>
            ) : (
              <>
                {isSolo(game) && (
                  <Link to={`/${game}`} className={buttonVariants({ size: 'large' })}>
                    {isTableGame(game) ? t('Play solo', 'Allein spielen') : t('Play', 'Spielen')}
                  </Link>
                )}
                {isTableGame(game) && (
                  <Link
                    to="/together"
                    search={{ game }}
                    className={buttonVariants({
                      variant: isSolo(game) ? 'accent' : 'primary',
                      size: 'large',
                    })}
                  >
                    {t('Play together', 'Zusammen spielen')}
                  </Link>
                )}
              </>
            )}
            {count > 1 && (
              <LearnButton game={game} now={topic} variant="quiet" size="large">
                {t('Other lessons', 'Andere Lektionen')}
              </LearnButton>
            )}
          </div>
        }
      >
        {count > 1 && (
          <p>
            {finished === count
              ? t('You have finished every lesson!', 'Damit hast du alle Lektionen geschafft!')
              : t(
                  `${finished} of ${count} lessons complete`,
                  `${finished} von ${count} Lektionen geschafft`,
                )}
          </p>
        )}
        <Button variant="bare" className="mt-3" onClick={onRepeat}>
          {t('Repeat lesson', 'Lektion wiederholen')}
        </Button>
      </Ending>
    </GameFrame>
  )
}
