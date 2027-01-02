import { Link } from '@tanstack/react-router'
import { GraduationCap } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Deck } from '#/components/deck'
import { Ending } from '#/components/ending'
import { ActionPanel, GameFrame } from '#/components/game-frame'
import { LearnButton } from '#/components/learn-button'
import { Button, buttonVariants } from '#/components/ui/button'
import { DrawerClose } from '#/components/ui/drawer'
import { GAME_INFO, isSolo, isTableGame, isTeam, type GameId } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import type { Lesson } from '#/lessons/lesson'
import {
  awaits,
  begin,
  dealt,
  goOn,
  nameOf,
  nudge,
  openPart,
  played,
  shownAt,
  stackAfter,
  type Run,
} from '#/lessons/run'
import { topicsOf } from '#/lessons/topics'
import { isCalm } from '#/lib/beat'
import { CoachContext, useCoach, useCoachMoves } from '#/lib/coach'
import { t } from '#/lib/language'
import { changeWaits, playShuffle, SHUFFLE_TIME, sweepTable, withCardMotion } from '#/lib/motion'
import { finishLesson, savesOf, useFinishedLessons } from '#/lib/profile'

import { CaptureGame } from './capture-game'
import { DeadGame } from './dead-game'
import { EmissaryGame } from './emissary-game'
import { LessonKit } from './lesson-kit'
import { stacked, useLocalTable } from './local-table'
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

/**
 * Runs a lesson, always from its beginning. One table stays while its game goes on. Only a part that
 * needs another table clears it, in front of the player.
 */
export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { game, chapters } = lesson
  const [run, setRun] = useState(() => begin(lesson))
  const { table, now } = run
  const shown = shownAt(lesson, run)
  /** The table whose cards are shuffled right now. */
  const shuffled = now.at === 'shuffle' ? table.number : null

  useEffect(() => {
    if (shuffled === null) return
    playShuffle()
    const timer = setTimeout(
      () => withCardMotion(() => setRun(dealt), { deals: true }),
      isCalm() ? 0 : SHUFFLE_TIME,
    )
    return () => clearTimeout(timer)
  }, [shuffled])

  /** Clears the table for another one, or for the end of the lesson. */
  async function leaveFor(next: Run) {
    if (next.now.at === 'end') finishLesson(game, lesson.topic)
    else await sweepTable()
    withCardMotion(() => setRun(next))
  }
  async function forward() {
    const next = goOn(lesson, run)
    const leaves = next.now.at === 'end' || next.table !== table
    // The other steps change nothing on the table, so they never wait for it.
    if ((leaves || now.at === 'kit') && changeWaits()) return
    if (leaves) {
      await leaveFor(next)
      return
    }
    // After the last word about the cards they are gathered and shuffled.
    if (now.at === 'kit' && next.now.at === 'shuffle') await sweepTable('middle')
    setRun(next)
  }

  if (!shown)
    return <Graduation lesson={lesson} onRepeat={() => setRun(openPart(lesson, run, 0))} />
  const { part, glow, next, ...says } = shown
  const { kit, names } = chapters[part]!
  const Solo = SOLO[game]
  return (
    <CoachContext
      value={{
        ...says,
        saves: savesOf(game, table.start),
        allows(action) {
          const wanted = awaits(lesson, run, action)
          if (!wanted) setRun(nudge)
          return wanted
        },
        stack: (state) => stackAfter(lesson, run, state),
        // A wrong tap may have come since the move began, so this counts from the latest state.
        played: () => setRun((latest) => played(lesson, latest)),
        next: next && { ...next, go: () => void forward() },
        parts: (
          <Parts
            lesson={lesson}
            now={part}
            onOpen={(other) => {
              if (!changeWaits()) void leaveFor(openPart(lesson, run, other))
            }}
          />
        ),
      }}
    >
      {glow.length > 0 && <style>{`:is(${glow.join()}) { ${GLOW} }`}</style>}
      {now.at !== 'step' ? (
        <GameFrame game={game}>
          {now.at === 'kit' && kit ? (
            <LessonKit key={table.number} kit={kit} lit={kit.steps[now.word]?.lit ?? []} />
          ) : (
            <div className="relative min-h-0 flex-1">
              <Deck game={game} rests={now.at === 'scene'} />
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
          names={names ?? (isTeam(game) ? [] : ['You', 'Mia'])}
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
  const { state, turn, play, board } = useLocalTable(
    game,
    start,
    0,
    names,
    stacked(game, coach.stack),
  )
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
          <>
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
          </>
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
