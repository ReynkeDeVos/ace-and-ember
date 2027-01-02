import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { ArrowLeft, BookOpen, GraduationCap } from 'lucide-react'
import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react'

import { Deck } from '#/components/deck'
import { MusicButton, MusicSettings, SoundSettings } from '#/components/music-button'
import { PaperEdge } from '#/components/paper-edge'
import { Rules } from '#/components/rules'
import { Button, buttonVariants } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { GAME_INFO, type GameId } from '#/games/catalog'
import { useCoach, type Coach } from '#/lib/coach'
import { t } from '#/lib/language'
import { hasMat } from '#/lib/mat'
import { isShuffling, leaveTable, watchShuffling } from '#/lib/motion'
import { setScene } from '#/lib/music'

/** The stage around a table: fills the phone once and never scrolls. */
export function GameFrame({
  game,
  menu,
  scrolls = false,
  children,
}: {
  game: GameId
  /** Actions of this table, such as starting over. */
  menu?: ReactNode
  /** A form that scrolls, not a table that stands still. */
  scrolls?: boolean
  children: ReactNode
}) {
  const coach = useCoach()
  const shuffles = useSyncExternalStore(watchShuffling, isShuffling, () => false)
  // Beside three buttons there is no room for the name of the series.
  const title = (coach?.title ?? GAME_INFO[game].name).replace('Regicide: ', '')
  useEffect(() => {
    setScene(game)
    document.documentElement.dataset['game'] = game
    return () => {
      delete document.documentElement.dataset['game']
    }
  }, [game])
  useLayoutEffect(() => leaveTable, [])

  return (
    <div
      data-game={game}
      data-mat={hasMat(game) && !scrolls ? '' : undefined}
      className="relative isolate overflow-x-clip bg-ground"
    >
      <img
        src={`/art/${game}/table.webp`}
        alt=""
        className="fixed inset-0 -z-10 size-full object-cover object-top"
      />
      {/* The table never scrolls, so a finger that slips down must not reload the page. */}
      <div
        className={cn(
          'mx-auto flex flex-col pt-safe',
          scrolls ? 'min-h-dvh max-w-lg' : 'h-dvh max-w-(--stage) touch-pinch-zoom',
        )}
      >
        {shuffles && <Deck game={game} />}
        <header className="flex shrink-0 items-center gap-1 px-1">
          <Link
            to="/"
            aria-label={t('Back to all games', 'Zurück zu allen Spielen')}
            className={buttonVariants({ variant: 'bare', size: 'icon' })}
          >
            <ArrowLeft className="size-6" />
          </Link>
          <h1
            className={cn(
              'min-w-0 flex-1 pt-1 leading-none',
              // Beside the buttons there is little room.
              title.length > 16 ? 'text-xl' : 'text-2xl',
            )}
          >
            {title}
          </h1>
          <MusicButton />
          <Drawer>
            <DrawerTrigger
              render={
                <Button
                  variant="bare"
                  size="icon"
                  aria-label={t('Rules and menu', 'Regeln und Menü')}
                >
                  <BookOpen className="size-6" />
                </Button>
              }
            />
            <DrawerContent
              title={GAME_INFO[game].name}
              footer={
                scrolls ? (
                  <DrawerClose render={<Button>{t('Close', 'Schließen')}</Button>} />
                ) : (
                  <BackToTable />
                )
              }
            >
              <div className="mt-4 grid gap-3 short:gap-2">
                <MusicSettings scene={game} />
                <SoundSettings />
                {coach ? (
                  coach.parts
                ) : (
                  <>
                    {menu}
                    <Link
                      to="/learn/$game"
                      params={{ game }}
                      className={buttonVariants({ variant: 'quiet' })}
                    >
                      <GraduationCap />
                      {t('Learn to play', 'Spielen lernen')}
                    </Link>
                    {game === 'duels' && (
                      <Link
                        to="/learn/$game"
                        params={{ game: 'nemesis' }}
                        className={buttonVariants({ variant: 'quiet' })}
                      >
                        <GraduationCap />
                        {t('How the Nemesis works', 'So funktioniert die Nemesis')}
                      </Link>
                    )}
                  </>
                )}
              </div>
              <Rules game={game} />
            </DrawerContent>
          </Drawer>
        </header>
        {coach && (
          <div
            role="progressbar"
            aria-label={t('Chapter progress', 'Fortschritt im Kapitel')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(coach.progress * 100)}
            className="mx-4 -mt-1 mb-2 h-1 shrink-0 overflow-hidden rounded-sm bg-black/50"
          >
            <span
              className="block h-full origin-left bg-light transition-transform duration-300 ease-paper"
              style={{ transform: `scaleX(${coach.progress})` }}
            />
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

/** The front paper layer: one line that explains the moment, and the moves below it. */
export function ActionPanel({
  hint,
  aside,
  children,
}: {
  hint: ReactNode
  /** A card that stands in front of the panel, on its left. */
  aside?: ReactNode
  children: ReactNode
}) {
  const coach = useCoach()
  return (
    <section className="relative z-10 mt-auto shrink-0">
      {/* The front layer of paper reaches from edge to edge, however wide the screen is. */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-1/2 flex w-screen -translate-x-1/2 flex-col"
      >
        <PaperEdge className="text-panel" />
        <span className="flex-1 bg-panel" />
      </span>
      {aside && (
        <div
          className={cn(
            'absolute bottom-3 left-4 z-10',
            coach ? 'h-24 w-17 tight:h-16 tight:w-11' : 'h-34 w-24',
          )}
        >
          {aside}
        </div>
      )}
      <div
        className={cn(
          'relative mx-auto max-w-lg px-4 pt-4.5 pb-safe',
          // A play mat needs the height, so words and moves lie side by side.
          'mat:wide:grid mat:wide:max-w-5xl mat:wide:grid-cols-[minmax(0,1fr)_auto] mat:wide:items-center mat:wide:gap-6',
        )}
      >
        {coach && <CoachSays coach={coach} />}
        <p
          aria-live="polite"
          className={cn(
            'flex min-h-12 items-center justify-center text-center text-lg leading-tight font-bold text-balance',
            coach && hint === null && 'hidden',
            coach && 'min-h-10 text-base font-medium tight:hidden mat:wide:hidden',
            'mat:wide:justify-start mat:wide:text-left mat:wide:text-xl mat:wide:leading-tight',
            aside && (coach ? 'pl-21' : 'pl-28'),
          )}
        >
          {!coach?.next && <span>{hint}</span>}
        </p>
        <div
          className={cn(
            'mt-1 grid auto-cols-fr grid-flow-col gap-3 mat:wide:mt-0 mat:wide:auto-cols-[minmax(13rem,auto)] mat:wide:has-[>:nth-child(4)]:auto-cols-[8.5rem]',
            aside && (coach ? 'pl-21 tight:pl-15' : 'pl-28'),
          )}
        >
          {coach?.next ? (
            <>
              {coach.next.skip && (
                <Button variant="quiet" onClick={coach.next.skip}>
                  {t('No, finish', 'Nein, fertig')}
                </Button>
              )}
              <Button disabled={!coach.next.ready} onClick={coach.next.go}>
                {coach.next.label}
              </Button>
            </>
          ) : (
            children
          )}
        </div>
      </div>
    </section>
  )
}

/** The Jester who runs the lesson, and what they say. */
function CoachSays({ coach: { say, nudged } }: { coach: Coach }) {
  return (
    <div className="relative mb-1.5 flex min-h-26 items-center rounded-card bg-paper py-2 pr-3 pl-14 text-ink shadow-paper tight:min-h-22 mat:wide:mb-0">
      <img
        src="/art/regicide/crew/jester.webp"
        alt=""
        className="absolute bottom-0 left-1 h-22 w-12 object-cover object-bottom"
      />
      <p
        key={nudged}
        aria-live="polite"
        className={cn(
          'text-lg leading-tight font-bold tight:text-base',
          nudged > 0 && 'animate-shake',
        )}
      >
        {say}
        {nudged > 0 && (
          <span className="block text-base font-medium">
            {t('Not that yet. Follow the glow.', 'Noch nicht. Folge dem Leuchten.')}
          </span>
        )}
      </p>
    </div>
  )
}

/** Closes a drawer that only shows something. */
export const BackToTable = () => (
  <DrawerClose render={<Button>{t('Back to the table', 'Zurück an den Tisch')}</Button>} />
)

/** A move that cannot be taken back asks once. */
export function ConfirmButton({
  label,
  title,
  description,
  confirm,
  disabled,
  onConfirm,
}: {
  label: ReactNode
  title: string
  description: string
  confirm: string
  disabled?: boolean
  onConfirm: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        disabled={disabled}
        render={
          <Button variant="quiet" disabled={disabled}>
            {label}
          </Button>
        }
      />
      <DrawerContent
        title={title}
        description={description}
        footer={
          <>
            <DrawerClose render={<Button variant="quiet">{t('Cancel', 'Abbrechen')}</Button>} />
            <Button
              variant="danger"
              onClick={() => {
                setOpen(false)
                onConfirm()
              }}
            >
              {confirm}
            </Button>
          </>
        }
      />
    </Drawer>
  )
}

export function Meter({
  value,
  max,
  preview = 0,
  label,
}: {
  value: number
  max: number
  /** The part that the chosen move would take away. */
  preview?: number
  label: string
}) {
  const kept = Math.max(0, value - preview)
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="relative h-3 overflow-hidden rounded-sm bg-black/50"
    >
      <span
        className="absolute inset-0 origin-left bg-paper/45 transition-transform duration-300 ease-paper"
        style={{ transform: `scaleX(${value / max})` }}
      />
      <span
        className="absolute inset-0 origin-left bg-light transition-transform duration-300 ease-paper"
        style={{ transform: `scaleX(${kept / max})` }}
      />
    </div>
  )
}
