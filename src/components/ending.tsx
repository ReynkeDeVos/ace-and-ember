import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { ArrowLeft, ArrowRight, History } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import type { GameId } from '#/games/catalog'
import { beatLength, isCalm } from '#/lib/beat'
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
 * A small phone shows only a strip of the picture. Where a head, a crown or a light would be cut off
 * in the middle of it, this is how far down the strip lies, in percent.
 */
const FOCUS: Partial<Record<`${GameId}/${'won' | 'lost' | 'learned'}`, number>> = {
  'regicide/won': 58,
  'regicide/lost': 25,
  'inferno/lost': 25,
  'scoundrel/won': 30,
  'scoundrel/lost': 28,
  'treasure/won': 25,
  'capture/won': 38,
  'duel52/won': 20,
  'gin/won': 30,
  'cuttle/won': 15,
  'crown/won': 25,
  'duels/won': 20,
  'inferno/learned': 40,
  'scoundrel/learned': 40,
  'loop/learned': 40,
  'gin/learned': 42,
  'cuttle/learned': 38,
  'duel52/learned': 46,
  'crown/learned': 40,
  'duels/learned': 33,
  'treasure/learned': 36,
  'capture/learned': 36,
  'emissary/learned': 40,
  'dead/learned': 48,
  'collapsi/learned': 32,
}

/** What somebody has reached: a number, and what it counts or whose it is. */
export interface Score {
  value: number
  label: string
}

/**
 * The last scene. The table stays as it ended until the player goes on. Then a defeat puts the light
 * out, a victory lets it flood the stage, and a picture shows how the story of this game ends. The
 * next game lifts this curtain again.
 */
export function Ending({
  won,
  learned = false,
  draw = false,
  team = false,
  game: named,
  button,
  title,
  last: words,
  scores,
  hero,
  children,
  actions,
}: {
  won: boolean
  /** The end of a lesson has a picture of its own, because no game was won. */
  learned?: boolean
  /** Nobody won, so the picture from the start of the game comes back. */
  draw?: boolean
  /** You did not play for yourself alone. */
  team?: boolean
  /** The game of the picture, where the table does not say it. */
  game?: GameId
  /** What the button below the finished table says, when nobody in particular holds the phone. */
  button?: string | undefined
  title: string
  /** Explains the last move while it still plays out. What the table tells, if this says nothing. */
  last?: ReactNode
  /** The result in numbers, your own first. */
  scores?: Score[]
  /** The card that decided the game, small beside the picture. */
  hero?: ReactNode
  children: ReactNode
  actions: ReactNode
}) {
  const replay = useReplayed()
  const last = words ?? replay?.last
  const game = named ?? replay?.game
  const end = learned ? 'learned' : won ? 'won' : 'lost'
  const picture = game && `/art/${game}/${draw ? 'stage-tall' : end}.webp`
  const focus = game && FOCUS[`${game}/${end}`]
  // Without a table there is nothing to look at first.
  const own = useState<Scene>('open')
  const [shows, setShows] = replay ? ([replay.scene, replay.setScene] as const) : own
  const open = shows === 'open' || shows === 'again'
  /** The scene that has settled: the last blow has landed, or the buttons have appeared. */
  const [settled, setSettled] = useState<Scene>()
  const ready = settled === shows
  const scene = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    // A second tap on the last move must not put the table away, and one more must not leave the scene.
    const quick = shows === 'away' || shows === 'again' || isCalm()
    const timer = setTimeout(() => setSettled(shows), quick ? 400 : 700 + beatLength() * 1.2)
    return () => clearTimeout(timer)
  }, [shows])
  useEffect(() => {
    if (shows === 'open') playCues([[won ? 'win' : 'lose', won ? 0.5 : 1]])
    if (open && !won) hushMusic()
  }, [shows, open, won])
  useEffect(() => wakeMusic, [])
  useEffect(() => {
    // It loads while the table is still there.
    if (picture) new Image().src = picture
  }, [picture])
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
        replay && (
          <ActionPanel hint={last}>
            <Button disabled={!ready} onClick={() => setShows('open')}>
              {button ??
                (draw
                  ? t('It’s a draw', 'Unentschieden')
                  : won
                    ? team
                      ? t('You have won', 'Ihr habt gewonnen')
                      : t('You have won', 'Du hast gewonnen')
                    : team
                      ? t('You have lost', 'Ihr habt verloren')
                      : t('You have lost', 'Du hast verloren'))}
            </Button>
          </ActionPanel>
        )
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
          <div className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain">
            <div className="relative min-h-64 flex-1 overflow-hidden tight:min-h-36">
              {picture && (
                <img
                  src={picture}
                  alt=""
                  style={{ objectPosition: draw ? undefined : `50% ${focus ?? 50}%` }}
                  className={cn(
                    'absolute top-0 left-0 w-full object-cover sm:left-1/2 sm:w-auto sm:-translate-x-1/2 sm:mask-x-from-80%',
                    // The title picture has its scene in the upper 65%.
                    draw ? 'h-[154%] object-top sm:aspect-4/5' : 'h-full sm:aspect-square',
                    won ? 'animate-after' : 'animate-unveil',
                  )}
                />
              )}
              {won && shows === 'open' && (
                <div aria-hidden="true" className="absolute inset-0">
                  {SPARKS.map((left, i) => (
                    <span
                      key={left}
                      style={{ left: `${left}%`, '--spark': i }}
                      className="absolute bottom-0 h-3 w-1.5 animate-spark bg-light"
                    />
                  ))}
                </div>
              )}
              {hero && (
                <div className="absolute inset-x-0 bottom-0 mx-auto max-w-lg">
                  {/* It sticks out from behind the paper in front. */}
                  <div className="absolute right-5 -bottom-1 aspect-[5/7] h-24 rotate-4 short:h-18">
                    <div className="size-full animate-after">{hero}</div>
                  </div>
                </div>
              )}
            </div>
            <div className="relative shrink-0 pt-3">
              <span aria-hidden="true" className="absolute inset-x-0 -top-3 bottom-0 flex flex-col">
                <PaperEdge className={won ? 'text-ground' : 'text-night'} />
                <span className={cn('flex-1', won ? 'bg-ground' : 'bg-night')} />
              </span>
              <div className="relative mx-auto max-w-lg px-5 pb-safe">
                <h2
                  id="ending"
                  ref={heading}
                  tabIndex={-1}
                  className={cn(
                    'wrap-anywhere outline-none',
                    // One long word, like Unentschieden, would leave the screen.
                    /\S{12}/.test(title)
                      ? 'text-[min(11vw,3rem)] leading-none'
                      : 'text-5xl short:text-4xl',
                    won ? 'animate-lift-up' : 'animate-drop',
                  )}
                >
                  {title}
                </h2>
                <div className="animate-after" inert={!ready}>
                  {scores && <Scores scores={scores} />}
                  <div className="mt-3 text-xl text-pretty short:text-lg">
                    <p className="font-bold">{last}</p>
                    {children}
                    {replay?.counts && <Tally />}
                  </div>
                  {replay && (
                    <Button
                      variant="bare"
                      className="mt-3 w-full"
                      onClick={() => !changeWaits() && withCardMotion(() => setShows('away'))}
                    >
                      <History />
                      {t('Review last moves', 'Letzte Züge ansehen')}
                    </Button>
                  )}
                  {/* Three in a row are too narrow for a phone, so the last one gets its own. */}
                  <div className="mt-4 grid auto-cols-fr grid-flow-col gap-3 pb-2 max-sm:*:px-2 max-sm:has-[>:nth-child(3)]:grid-flow-row max-sm:has-[>:nth-child(3)]:grid-cols-2 max-sm:has-[>:nth-child(3)]:*:last:col-span-2">
                    {actions}
                  </div>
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

function Scores({ scores }: { scores: Score[] }) {
  const alone = scores.length === 1
  return (
    <ul
      className={cn(
        'mt-2 flex items-end justify-center',
        scores.length > 2 ? 'gap-4 sm:gap-8' : 'gap-8',
      )}
    >
      {scores.map(({ value, label }, i) => (
        <li
          // The players of a table never change their places.
          // oxlint-disable-next-line react/no-array-index-key
          key={i}
          className={cn(
            'flex min-w-0 text-xl leading-tight font-bold',
            alone ? 'items-baseline gap-2.5' : 'flex-col-reverse items-center',
            i > 0 && 'text-paper-dim',
          )}
        >
          <strong
            className={cn(
              'font-display leading-none font-normal lining-nums',
              scores.length > 2 ? 'text-5xl' : 'text-7xl short:text-6xl',
              i === 0 && 'text-light',
            )}
          >
            {value}
          </strong>
          <span className={alone ? 'text-left text-balance' : 'max-w-full truncate'}>{label}</span>
        </li>
      ))}
    </ul>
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
