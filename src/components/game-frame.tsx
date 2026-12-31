import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { ArrowLeft, BookOpen } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { MusicButton, MusicSettings, SoundSettings } from '#/components/music-button'
import { PaperEdge } from '#/components/paper-edge'
import { Rules } from '#/components/rules'
import { Button, buttonVariants } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { GAME_INFO, type GameId } from '#/games/catalog'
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
  useEffect(() => {
    setScene(game)
    document.documentElement.dataset['game'] = game
    return () => {
      delete document.documentElement.dataset['game']
    }
  }, [game])

  return (
    <div data-game={game} className="relative isolate overflow-x-clip bg-ground">
      <img
        src={`/art/${game}/table.webp`}
        alt=""
        className="fixed inset-0 -z-10 size-full object-cover object-top"
      />
      {/* The table never scrolls, so a finger that slips down must not reload the page. */}
      <div
        className={cn(
          'mx-auto flex max-w-lg flex-col pt-safe',
          scrolls ? 'min-h-dvh' : 'h-dvh touch-pinch-zoom',
        )}
      >
        <header className="flex shrink-0 items-center gap-1 px-1">
          <Link
            to="/"
            aria-label="Back to all games"
            className={buttonVariants({ variant: 'bare', size: 'icon' })}
          >
            <ArrowLeft className="size-6" />
          </Link>
          <h1 className="min-w-0 flex-1 truncate pt-1 text-2xl">
            {/* Beside three buttons there is no room for the name of the series. */}
            {GAME_INFO[game].name.replace('Regicide: ', '')}
          </h1>
          <MusicButton />
          <Drawer>
            <DrawerTrigger
              render={
                <Button variant="bare" size="icon" aria-label="Rules and menu">
                  <BookOpen className="size-6" />
                </Button>
              }
            />
            <DrawerContent
              title={GAME_INFO[game].name}
              footer={<DrawerClose render={<Button>Back to the table</Button>} />}
            >
              <div className="mt-4 grid gap-3">
                <MusicSettings scene={game} />
                <SoundSettings />
                {menu}
              </div>
              <Rules game={game} />
            </DrawerContent>
          </Drawer>
        </header>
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
  return (
    <section className="relative z-10 mt-auto shrink-0">
      <PaperEdge className="text-panel" />
      {aside && <div className="absolute bottom-3 left-4 z-10 h-34 w-24">{aside}</div>}
      <div className={cn('bg-panel pt-1 pr-4 pb-safe', aside ? 'pl-32' : 'pl-4')}>
        <p
          aria-live="polite"
          className="flex min-h-12 items-center justify-center text-center text-lg leading-tight font-bold text-balance"
        >
          <span>{hint}</span>
        </p>
        <div className="mt-1 grid auto-cols-fr grid-flow-col gap-3">{children}</div>
      </div>
    </section>
  )
}

/** A move that cannot be taken back asks once. */
export function ConfirmButton({
  label,
  title,
  description,
  confirm,
  variant = 'quiet',
  disabled,
  onConfirm,
}: {
  label: ReactNode
  title: string
  description: string
  confirm: string
  variant?: 'quiet' | 'danger'
  disabled?: boolean
  onConfirm: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        disabled={disabled}
        render={
          <Button variant={variant} disabled={disabled}>
            {label}
          </Button>
        }
      />
      <DrawerContent
        title={title}
        description={description}
        footer={
          <>
            <DrawerClose render={<Button variant="quiet">Cancel</Button>} />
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
