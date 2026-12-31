import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Ending } from '#/components/ending'
import { GameFrame } from '#/components/game-frame'
import { Button, buttonVariants } from '#/components/ui/button'
import { DrawerClose } from '#/components/ui/drawer'
import { GAME_INFO, isSolo, isTableGame, type GameId } from '#/games/catalog'
import { cardsIn, sameMove, type Chapter, type Lesson } from '#/lessons/lesson'
import { beatLength } from '#/lib/beat'
import { CoachContext, useCoach } from '#/lib/coach'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { getProfile, savesOf, updateProfile, useProfile } from '#/lib/profile'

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

/** What the coach points at. It stays lit when motion is reduced. */
const GLOW =
  'border-radius: 0.5rem; box-shadow: 0 0 0 3px var(--color-paper), 0 0 1rem 0.35rem var(--light); animation: hint 700ms ease-in-out infinite alternate'

/** Runs through all parts of a lesson, each on its own table. */
export function LessonPlayer({ lesson, from }: { lesson: Lesson; from: number }) {
  const { game, chapters } = lesson
  const [part, setPart] = useState(from)
  const chapter = chapters[part]

  function open(next: number) {
    if (!changeWaits()) withCardMotion(() => setPart(next))
  }
  function finish() {
    const { lessons } = getProfile()
    updateProfile({ lessons: { ...lessons, [game]: Math.max(lessons[game], part + 1) } })
    open(part + 1)
  }

  if (!chapter) return <Graduation game={game} onRepeat={() => open(0)} />
  return (
    <Part
      key={part}
      lesson={lesson}
      chapter={chapter}
      number={part}
      onDone={finish}
      parts={<Parts lesson={lesson} now={part} onOpen={open} />}
    />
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

function Part({
  lesson,
  chapter,
  number,
  onDone,
  parts,
}: {
  lesson: Lesson
  chapter: Chapter
  number: number
  onDone: () => void
  parts: ReactNode
}) {
  const { game } = lesson
  const { steps } = chapter
  const [start] = useState(chapter.start)
  const [saves] = useState(() => savesOf(game, start))
  const [at, setAt] = useState(0)
  const [nudged, setNudged] = useState(0)
  /** How many moves of the others have been played in a step. */
  const [moved, setMoved] = useState({ step: 0, count: 0 })
  const step = steps[at]!
  const auto = step.auto?.[moved.step === at ? moved.count : 0]
  const Solo = SOLO[game]

  function forward() {
    setNudged(0)
    setAt((now) => Math.min(now + 1, steps.length - 1))
  }
  const glowing = [
    ...(step.look ?? []),
    ...(step.do && !step.onlyLook ? cardsIn(step.do).map((id) => `[data-card="${id}"]`) : []),
  ]

  return (
    <CoachContext
      value={{
        saves,
        say: step.say,
        nudged,
        allows(action) {
          if (step.do && sameMove(action, step.do)) return true
          setNudged((times) => times + 1)
          return false
        },
        played: forward,
        next: step.do
          ? null
          : {
              label:
                at < steps.length - 1
                  ? 'Go on'
                  : number < lesson.chapters.length - 1
                    ? 'Next part'
                    : 'Finish',
              ready: !auto,
              go: at < steps.length - 1 ? forward : onDone,
            },
        title: `${number + 1}. ${chapter.title}`,
        progress: (at + 1) / steps.length,
        parts,
      }}
    >
      {glowing.length > 0 && <style>{`:is(${glowing.join()}) { ${GLOW} }`}</style>}
      {Solo ? (
        <Solo />
      ) : (
        <LessonTable
          game={game}
          start={start}
          names={chapter.names ?? []}
          auto={auto}
          onAuto={() =>
            setMoved((last) => ({ step: at, count: last.step === at ? last.count + 1 : 1 }))
          }
        />
      )}
    </CoachContext>
  )
}

/** A table with friends that lives on this phone. The coach plays for everybody else. */
function LessonTable({
  game,
  start,
  names,
  auto,
  onAuto,
}: {
  game: GameId
  start: object
  names: string[]
  auto: object | undefined
  onAuto: () => void
}) {
  const coach = useCoach()!
  if (!isTableGame(game)) throw new Error(`${game} has no table`)
  const { turn, play, board } = useLocalTable(game, start, 0, names)
  useEffect(() => {
    if (!auto) return
    const timer = setTimeout(() => play(auto, onAuto), 500 + beatLength() * 1.5)
    return () => clearTimeout(timer)
    // The move plays once, when its step begins.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [auto])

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
