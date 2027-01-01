import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { ArrowLeft, ArrowRight, History } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { beatLength, isCalm } from '#/lib/beat'
import { useCoach } from '#/lib/coach'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { hushMusic, wakeMusic } from '#/lib/music'
import { useProfile } from '#/lib/profile'
import { useReplayed, type Scene } from '#/lib/replay'
import { playCues } from '#/lib/sound'

import { ActionPanel } from './game-frame'
import { PaperEdge } from './paper-edge'
import { Button, buttonVariants } from './ui/button'

/** Where the sparks of a victory rise, in percent of the width. */
const SPARKS = [6, 13, 21, 28, 34, 43, 52, 58, 66, 73, 79, 87, 94]

/**
 * The last scene. A defeat puts the light out, and whoever brought it stands in the red glow.
 * A victory lets the light flood the stage. The next game lifts this curtain again.
 */
export function Ending({
  won,
  title,
  last: words,
  hero,
  children,
  actions,
}: {
  won: boolean
  title: string
  /** Explains the last move while it still plays out. What the table tells, if this says nothing. */
  last?: ReactNode
  /** The card that decided the game. */
  hero: ReactNode
  children: ReactNode
  actions: ReactNode
}) {
  const coach = useCoach()
  const replay = useReplayed()
  const last = words ?? replay?.last
  const own = useState<Scene>('none')
  const [shows, setShows] = replay ? ([replay.scene, replay.setScene] as const) : own
  /** The curtain falls only once, however often the table below it changes. */
  const waits = shows === 'none'
  const open = shows === 'open' || shows === 'again'
  const scene = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!waits) return
    // The last blow lands first.
    const timer = setTimeout(
      () => {
        setShows('open')
        playCues([[won ? 'win' : 'lose', won ? 0.5 : 1]])
        if (!won) hushMusic()
      },
      isCalm() ? 400 : 400 + beatLength() * 2,
    )
    return () => clearTimeout(timer)
  }, [setShows, waits, won])
  useEffect(() => wakeMusic, [])
  useEffect(() => {
    if (!open) return
    // A modal, so nothing behind the curtain can be reached.
    scene.current?.showModal()
    heading.current?.focus({ preventScroll: true })
  }, [open])

  return (
    <>
      {shows === 'away' && replay ? (
        <LookBack
          replay={replay}
          last={last}
          // The curtain hides how the cards go back to their places.
          onDone={() => {
            replay.goBack(0)
            setShows('again')
          }}
        />
      ) : (
        <ActionPanel hint={last}>
          <span className="min-h-12" />
        </ActionPanel>
      )}
      {open && (
        <dialog
          ref={scene}
          aria-labelledby="ending"
          // The way back on a phone and Escape would otherwise put the scene away.
          closedby="none"
          onCancel={(event) => event.preventDefault()}
          onClose={(event) => {
            if (event.currentTarget.isConnected) event.currentTarget.showModal()
          }}
          style={{ viewTransitionName: 'curtain', viewTransitionClass: 'curtain' }}
          className={cn(
            'fixed inset-0 m-0 flex size-full max-h-none max-w-none flex-col overflow-visible border-0 p-0 text-center text-paper backdrop:hidden',
            won ? 'stage-dawn' : 'stage-dusk',
            // Whoever comes back to it has seen it happen.
            shows === 'again'
              ? 'transition-opacity duration-300 **:animate-none! starting:opacity-0'
              : won
                ? 'animate-dawn'
                : 'animate-dusk',
          )}
        >
          {won && shows === 'open' && (
            <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
              {SPARKS.map((left, i) => (
                <span
                  key={left}
                  style={{ left: `${left}%`, '--spark': i }}
                  className="absolute bottom-0 h-3 w-1.5 animate-spark bg-light"
                />
              ))}
            </div>
          )}
          <div className="relative mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col overflow-y-auto overscroll-contain pt-safe">
            <div className="relative grid min-h-28 flex-1 grid-rows-1 place-items-center px-6 pt-8 pb-4 short:pt-4">
              <div
                className={cn(
                  'relative flex h-full max-h-88 min-h-0 items-center justify-center',
                  won ? 'animate-lift-up' : 'animate-emerge',
                )}
              >
                {hero}
              </div>
            </div>
            <div className="shrink-0 px-5 pb-safe">
              <h2
                id="ending"
                ref={heading}
                tabIndex={-1}
                className={cn(
                  'wrap-anywhere outline-none',
                  // One long word, like Unentschieden, would leave the screen.
                  /\S{12}/.test(title)
                    ? 'text-[min(12vw,3rem)] leading-none'
                    : 'text-6xl short:text-5xl',
                  won ? 'animate-lift-up' : 'animate-drop',
                )}
              >
                {title}
              </h2>
              <div className="animate-after">
                {/* In a lesson the coach has the last word, and the lesson goes on from here. */}
                <div className="mt-3 text-xl text-pretty short:text-lg">
                  {coach?.next ? (
                    <p>{coach.say}</p>
                  ) : (
                    <>
                      <p className="font-bold">{last}</p>
                      {children}
                      {replay?.counts && <Tally />}
                    </>
                  )}
                </div>
                {!coach?.next && replay && (
                  <Button
                    variant="bare"
                    className="mt-3 w-full"
                    onClick={() => !changeWaits() && withCardMotion(() => setShows('away'))}
                  >
                    <History />
                    {t('Review last moves', 'Letzte Züge ansehen')}
                  </Button>
                )}
                <div className="mt-4 grid auto-cols-fr grid-flow-col gap-3 pb-2 max-sm:*:px-2">
                  {coach?.next ? (
                    <Button size="large" disabled={!coach.next.ready} onClick={coach.next.go}>
                      {coach.next.label}
                    </Button>
                  ) : (
                    actions
                  )}
                </div>
              </div>
            </div>
          </div>
          <PaperEdge
            className={cn(
              'absolute inset-x-0 top-full -mt-px rotate-180',
              won ? 'text-ground' : 'text-night',
            )}
          />
        </dialog>
      )}
    </>
  )
}

/** How often this game was won so far. The first game says nothing new. */
function Tally() {
  const game = useReplayed()?.game
  const record = useProfile()?.records[game ?? 'regicide']
  if (!game || !record || record.played < 2) return null
  return (
    <p className="text-lg text-paper-dim">
      {t(
        `Won ${record.won} of ${record.played} games so far.`,
        `Bisher ${record.won} von ${record.played} Spielen gewonnen.`,
      )}
    </p>
  )
}

/** Goes through the last moves, on the table itself. */
function LookBack({
  replay: { back, most, note, goBack },
  last,
  onDone,
}: {
  replay: NonNullable<ReturnType<typeof useReplayed>>
  last: ReactNode
  onDone: () => void
}) {
  const done = useRef<HTMLButtonElement>(null)
  const further = useRef<HTMLButtonElement>(null)
  // A board can change all of its parts on the way back, and the finger on the key stays where it is.
  const [onTheWay] = useState(back > 0)
  useEffect(() => (onTheWay ? further : done).current?.focus({ preventScroll: true }), [onTheWay])
  const go = (moves: number) => () => {
    if (!changeWaits()) withCardMotion(() => goBack(moves))
  }
  return (
    <ActionPanel
      hint={
        <>
          <span className="block text-base text-paper-dim">
            {back === 0
              ? t('The end', 'Das Ende')
              : t(
                  `${back} ${back === 1 ? 'move' : 'moves'} before the end`,
                  `${back} ${back === 1 ? 'Zug' : 'Züge'} vor dem Ende`,
                )}
          </span>
          {note ??
            (back === 0
              ? last
              : t('This is as far back as it goes.', 'Weiter zurück geht es nicht.'))}
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Button
          ref={further}
          variant="quiet"
          size="icon"
          className="w-full"
          aria-label={t('One move back', 'Einen Zug zurück')}
          disabled={back >= most}
          onClick={go(back + 1)}
        >
          <ArrowLeft />
        </Button>
        <Button
          variant="quiet"
          size="icon"
          className="w-full"
          aria-label={t('One move forward', 'Einen Zug vor')}
          disabled={back === 0}
          onClick={go(back - 1)}
        >
          <ArrowRight />
        </Button>
      </div>
      <Button ref={done} onClick={onDone}>
        {t('Done', 'Fertig')}
      </Button>
    </ActionPanel>
  )
}

/** The way out of a finished game that was played alone. */
export function ToAllGames() {
  return (
    <Link to="/" className={buttonVariants({ variant: 'quiet', size: 'large' })}>
      {t('All games', 'Alle Spiele')}
    </Link>
  )
}

/** One card in the light of the last scene. */
export function Hero({ won, children }: { won: boolean; children: ReactNode }) {
  return (
    <div className="relative aspect-[5/7] h-full">
      <span
        aria-hidden="true"
        className={cn(
          'absolute -inset-[45%] bg-radial to-transparent to-70%',
          won ? 'from-light/70' : 'from-danger/75',
        )}
      />
      <div className="relative size-full">{children}</div>
    </div>
  )
}
