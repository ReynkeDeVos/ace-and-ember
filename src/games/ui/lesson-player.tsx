import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Deck } from '#/components/deck'
import { Ending } from '#/components/ending'
import { ActionPanel, GameFrame } from '#/components/game-frame'
import { Button, buttonVariants } from '#/components/ui/button'
import { DrawerClose } from '#/components/ui/drawer'
import { GAME_INFO, isSolo, isTableGame, type GameId } from '#/games/catalog'
import { cardsIn, sameMove, type Lesson } from '#/lessons/lesson'
import { tableAt } from '#/lessons/play'
import { isCalm } from '#/lib/beat'
import { CoachContext, useCoach, useCoachMoves } from '#/lib/coach'
import { t } from '#/lib/language'
import { changeWaits, layTable, sweepTable, withCardMotion } from '#/lib/motion'
import { getProfile, savesOf, updateProfile, useProfile } from '#/lib/profile'
import { playCues } from '#/lib/sound'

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

/** How long the coach talks while the table is cleared. */
const TALK = 2400

/**
 * Runs a lesson from beginning to end. One table stays while its game goes on. Only a part that
 * needs another table clears it, in front of the player.
 */
export function LessonPlayer({ lesson, from }: { lesson: Lesson; from: number }) {
  const { game, chapters } = lesson
  /** The part and the step in it. */
  const [[part, at], setPlace] = useState<[part: number, at: number]>([from, 0])
  /** Counts the tables, so each one starts clean. */
  const [table, setTable] = useState(() => ({ number: 0, start: tableAt(lesson, from) }))
  /** The table is empty and the cards are shuffled. */
  const [clear, setClear] = useState(true)
  /** What the coach tells about the cards before they are dealt. Null once that is done. */
  const [about, setAbout] = useState<number | null>(chapters[from]?.kit ? 0 : null)
  const [nudged, setNudged] = useState(0)
  /** How many moves have played by themselves in a step. */
  const [moved, setMoved] = useState(0)
  const chapter = chapters[part]
  const step = chapter?.steps[at]
  const auto = step?.auto?.[moved]
  const kit = about === null ? undefined : chapter?.kit
  const told = kit?.steps[about ?? 0]

  useEffect(() => {
    if (!clear || !chapter || kit) return
    playCues([['shuffle', 0.5]])
    const timer = setTimeout(
      () =>
        withCardMotion(() => {
          setClear(false)
          queueMicrotask(layTable)
        }),
      isCalm() && (chapter.kit || table.number === 0)
        ? 0
        : chapter.kit
          ? 1400
          : table.number > 0
            ? TALK
            : 900,
    )
    return () => clearTimeout(timer)
  }, [clear, chapter, kit, table.number])

  function goTo(next: number, first: number) {
    setPlace([next, first])
    setNudged(0)
    setMoved(0)
  }
  /** Clears the table and lays the one that a part begins with. */
  async function open(next: number) {
    if (changeWaits()) return
    if (next >= chapters.length) {
      withCardMotion(() => goTo(next, 0))
      return
    }
    const start = tableAt(lesson, next)
    await sweepTable()
    withCardMotion(() => {
      goTo(next, 0)
      setAbout(chapters[next]?.kit ? 0 : null)
      setTable(({ number }) => ({ number: number + 1, start }))
      setClear(true)
    })
  }
  function forward() {
    if (chapter && at < chapter.steps.length - 1) {
      goTo(part, at + 1)
      return
    }
    const { lessons } = getProfile()
    updateProfile({ lessons: { ...lessons, [game]: Math.max(lessons[game], part + 1) } })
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
    setTable(({ number }) => ({ number: number + 1, start: tableAt(lesson, 0) }))
    setClear(true)
  }

  if (!chapter || !step) return <Graduation game={game} onRepeat={repeat} />
  const glowing = told
    ? (told.lit ?? []).map((group) => `[data-kit="${group}"]`)
    : [
        ...(step.look ?? []),
        ...(step.do && !step.onlyLook ? cardsIn(step.do).map((id) => `[data-card="${id}"]`) : []),
      ]
  const lastStep = at === chapter.steps.length - 1
  const continues = chapters[part + 1]?.start === undefined
  const Solo = SOLO[game]
  return (
    <CoachContext
      value={{
        saves: savesOf(game, table.start),
        say:
          told?.say ??
          (clear && chapter.kit
            ? t('Now we shuffle and deal.', 'Jetzt wird gemischt und ausgeteilt.')
            : clear && table.number > 0
              ? (chapter.start && chapter.scene) ||
                t(`We go on with “${chapter.title}”.`, `Weiter geht es mit „${chapter.title}“.`)
              : step.say),
        nudged,
        auto: clear ? undefined : auto,
        fast: step.fast === true,
        allows(action) {
          if (action === auto || (step.do && sameMove(action, step.do))) return true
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
                label:
                  part === chapters.length - 1 && lastStep
                    ? t('Finish', 'Fertig')
                    : lastStep && !continues
                      ? t('Next table', 'Nächster Tisch')
                      : t('Go on', 'Weiter'),
                ready: !!told || (!clear && !auto),
                go: told ? () => void tellOn() : forward,
              }
            : null,
        title: told ? t('The cards', 'Die Karten') : `${part + 1}. ${chapter.title}`,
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
              <Deck game={game} />
            </div>
          )}
          <ActionPanel hint="">{null}</ActionPanel>
        </GameFrame>
      ) : Solo ? (
        <Solo key={table.number} />
      ) : (
        <LessonTable
          key={table.number}
          game={game}
          start={table.start}
          names={chapter.names ?? (game === 'regicide' ? [] : ['You', 'Mia'])}
        />
      )}
    </CoachContext>
  )
}

function Parts({
  lesson: { game, chapters },
  now,
  onOpen,
}: {
  lesson: Lesson
  now: number
  onOpen: (part: number) => void
}) {
  const done = useProfile()?.lessons[game] ?? 0
  return (
    <>
      <h3 className="mt-2 text-2xl">{t('Parts of this lesson', 'Teile dieser Lektion')}</h3>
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
                    {i < done && <Check className="ml-auto" aria-label={t('done', 'geschafft')} />}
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
  const { turn, play, board } = useLocalTable(game, start, 0, names, coach.stack)
  useCoachMoves((action) => play(action, coach.played))

  return (
    <GameFrame game={game}>
      <TableBoard
        {...board}
        actions={null}
        onSignal={() => {}}
        onAction={(action) => {
          if (changeWaits() || turn !== 0 || typeof action !== 'object' || !action) return
          if (coach.allows(action)) play(action, coach.played)
        }}
      />
    </GameFrame>
  )
}

function Graduation({ game, onRepeat }: { game: GameId; onRepeat: () => void }) {
  return (
    <GameFrame game={game}>
      <Ending
        won
        title={t('Now you know it', 'Jetzt kannst du es')}
        last={t('That was the whole game.', 'Das war das ganze Spiel.')}
        hero={<img src="/art/regicide/crew/jester.webp" alt="" className="h-full object-contain" />}
        actions={
          <>
            {isSolo(game) && (
              <Link to={`/${game}`} className={buttonVariants({ size: 'large' })}>
                {t('Play', 'Spielen')}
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
        }
      >
        <p>
          {t(
            <>You have seen every rule of {GAME_INFO[game].name}.</>,
            <>Du kennst jetzt alle Regeln von {GAME_INFO[game].name}.</>,
          )}
        </p>
        <p className="mt-3">
          <Button variant="bare" onClick={onRepeat}>
            {t('Start the lesson again', 'Lektion noch einmal beginnen')}
          </Button>
        </p>
      </Ending>
    </GameFrame>
  )
}
