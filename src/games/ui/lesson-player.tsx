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
import { changeWaits, layTable, sweepTable, withCardMotion } from '#/lib/motion'
import { getProfile, savesOf, updateProfile, useProfile } from '#/lib/profile'
import { playCues } from '#/lib/sound'

import { CaptureGame } from './capture-game'
import { DeadGame } from './dead-game'
import { EmissaryGame } from './emissary-game'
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
  const [nudged, setNudged] = useState(0)
  /** How many moves have played by themselves in a step. */
  const [moved, setMoved] = useState(0)
  const chapter = chapters[part]
  const step = chapter?.steps[at]
  const auto = step?.auto?.[moved]

  useEffect(() => {
    if (!clear || !chapter) return
    playCues([['shuffle', 0.5]])
    const timer = setTimeout(
      () =>
        withCardMotion(() => {
          setClear(false)
          queueMicrotask(layTable)
        }),
      table.number === 0 && isCalm() ? 0 : table.number === 0 ? 900 : TALK,
    )
    return () => clearTimeout(timer)
  }, [clear, chapter, table.number])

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
  function repeat() {
    setPlace([0, 0])
    setTable(({ number }) => ({ number: number + 1, start: tableAt(lesson, 0) }))
    setClear(true)
  }

  if (!chapter || !step) return <Graduation game={game} onRepeat={repeat} />
  const glowing = [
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
          clear && table.number > 0
            ? (chapter.start && chapter.scene) || `We go on with “${chapter.title}”.`
            : step.say,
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
                    ? 'Finish'
                    : lastStep && !continues
                      ? 'Next table'
                      : 'Go on',
                ready: !clear && !auto,
                go: forward,
              }
            : null,
        title: `${part + 1}. ${chapter.title}`,
        progress: (at + 1) / chapter.steps.length,
        parts: <Parts lesson={lesson} now={part} onOpen={(next) => void open(next)} />,
      }}
    >
      {glowing.length > 0 && !clear && <style>{`:is(${glowing.join()}) { ${GLOW} }`}</style>}
      {clear ? (
        <GameFrame game={game}>
          <div className="relative min-h-0 flex-1">
            <Deck game={game} />
          </div>
          <ActionPanel hint="">{null}</ActionPanel>
        </GameFrame>
      ) : Solo ? (
        <Solo key={table.number} />
      ) : (
        <LessonTable
          key={table.number}
          game={game}
          start={table.start}
          names={chapter.names ?? []}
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
      <h3 className="mt-2 text-2xl">Parts of this lesson</h3>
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
                    {i < done && <Check className="ml-auto" aria-label="done" />}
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
        title="Now you know it"
        last="That was the whole game."
        hero={<img src="/art/regicide/crew/jester.webp" alt="" className="h-full object-contain" />}
        actions={
          <>
            {isSolo(game) && (
              <Link to={`/${game}`} className={buttonVariants({ size: 'large' })}>
                Play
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
                Play together
              </Link>
            )}
          </>
        }
      >
        <p>You have seen every rule of {GAME_INFO[game].name}.</p>
        <p className="mt-3">
          <Button variant="bare" onClick={onRepeat}>
            Start the lesson again
          </Button>
        </p>
      </Ending>
    </GameFrame>
  )
}
