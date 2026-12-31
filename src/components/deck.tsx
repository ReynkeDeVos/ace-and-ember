import { cn } from 'cn'

import type { GameId } from '#/games/catalog'

import { CardBack } from './card-face'

const place = (kinds: string) => ({ viewTransitionName: 'deck', viewTransitionClass: kinds })

/** The whole deck in the middle of the table while it is shuffled. */
export function Deck({ game }: { game: GameId }) {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      <div
        data-pile=""
        style={place('deck whole')}
        className="relative h-40 w-28 short:h-32 short:w-22"
      >
        <CardBack game={game} className="absolute inset-0 translate-x-1 translate-y-1" />
        <CardBack game={game} className="absolute inset-0 animate-riffle [--side:-1]" />
        <CardBack game={game} className="absolute inset-0 animate-riffle [--side:1]" />
      </div>
    </div>
  )
}

/** The rest of the deck, as a small pile beside its number. New cards come from here. */
export function Pile({
  game,
  name = '',
  empty,
  className,
}: {
  game: GameId
  /** For a table with more than one pile. */
  name?: string
  empty: boolean
  className?: string
}) {
  return (
    <span
      data-pile={name}
      aria-hidden="true"
      style={name ? undefined : place('deck')}
      className={cn('relative block shrink-0', empty && 'opacity-30', className)}
    >
      <CardBack game={game} className="absolute inset-0 translate-x-0.5 translate-y-0.5 border" />
      <CardBack game={game} className="absolute inset-0 border" />
    </span>
  )
}
