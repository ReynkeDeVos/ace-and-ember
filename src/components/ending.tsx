import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { beatLength, isCalm } from '#/lib/beat'
import { useCoach } from '#/lib/coach'
import { t } from '#/lib/language'
import { hushMusic, wakeMusic } from '#/lib/music'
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
  last,
  hero,
  children,
  actions,
}: {
  won: boolean
  title: string
  /** Explains the last move while it still plays out. */
  last: ReactNode
  /** The card that decided the game. */
  hero: ReactNode
  children: ReactNode
  actions: ReactNode
}) {
  const coach = useCoach()
  const [open, setOpen] = useState(false)
  const scene = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    // The last blow lands first.
    const timer = setTimeout(
      () => {
        setOpen(true)
        playCues([[won ? 'win' : 'lose', won ? 0.5 : 1]])
        if (!won) hushMusic()
      },
      isCalm() ? 400 : 400 + beatLength() * 2,
    )
    return () => {
      clearTimeout(timer)
      wakeMusic()
    }
  }, [won])
  useEffect(() => {
    if (!open) return
    // A modal, so nothing behind the curtain can be reached.
    scene.current?.showModal()
    heading.current?.focus({ preventScroll: true })
  }, [open])

  return (
    <>
      <ActionPanel hint={last}>
        <span className="min-h-12" />
      </ActionPanel>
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
            won ? 'animate-dawn stage-dawn' : 'animate-dusk stage-dusk',
          )}
        >
          {won && (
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
          <div className="relative mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col pt-safe">
            <div className="relative grid min-h-0 flex-1 place-items-center px-6 pt-8 pb-4">
              <div
                className={cn(
                  'relative flex h-full max-h-88 items-center justify-center',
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
                  'outline-none short:text-5xl',
                  // One long word, like Unentschieden, would leave the screen.
                  /\S{12}/.test(title) ? 'text-5xl' : 'text-6xl',
                  won ? 'animate-lift-up' : 'animate-drop',
                )}
              >
                {title}
              </h2>
              <div className="animate-after">
                {/* In a lesson the coach has the last word, and the lesson goes on from here. */}
                <div className="mt-3 text-xl">{coach?.next ? <p>{coach.say}</p> : children}</div>
                <div className="mt-6 grid auto-cols-fr grid-flow-col gap-3 pb-2">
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
