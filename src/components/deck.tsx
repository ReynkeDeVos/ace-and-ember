import { cn } from 'cn'

import type { GameId } from '#/games/catalog'
import { listOf } from '#/lib/motion'

import { CardBack } from './card-face'

const place = (kinds: string) => ({ viewTransitionName: 'deck', viewTransitionClass: kinds })

/** The whole deck in the middle of the table while it is shuffled. */
export function Deck({
  game,
  leaves = false,
  rests = false,
}: {
  game: GameId
  /** It lies on a table that has its own pile, and is gone when all cards are dealt. */
  leaves?: boolean
  /** It is not shuffled yet. */
  rests?: boolean
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center">
      <div
        data-pile=""
        data-whole=""
        style={leaves ? undefined : place('deck whole')}
        className={cn('relative h-40 w-28 short:h-32 short:w-22', leaves && 'animate-put-away')}
      >
        <CardBack game={game} className="absolute inset-0 translate-x-1 translate-y-1" />
        <CardBack
          game={game}
          className={cn('absolute inset-0 [--side:-1]', !rests && 'animate-riffle')}
        />
        <CardBack
          game={game}
          className={cn('absolute inset-0 [--side:1]', !rests && 'animate-riffle')}
        />
      </div>
    </div>
  )
}

/** The rest of the deck, as a small pile beside its number. New cards come from here. */
export function Pile({
  game,
  name = '',
  cards,
  empty,
  className,
}: {
  game: GameId
  /** For a table with more than one pile. */
  name?: string
  /** Everybody may know what lies here, then a card that leaves the table only comes here if it is one of them. */
  cards?: readonly { id: string }[]
  empty: boolean
  className?: string
}) {
  return (
    <span
      data-pile={name}
      data-cards={cards && listOf(cards)}
      aria-hidden="true"
      style={name ? undefined : place('deck')}
      className={cn('relative block shrink-0', empty && 'opacity-30', className)}
    >
      <CardBack game={game} className="absolute inset-0 translate-x-0.5 translate-y-0.5" />
      <CardBack game={game} className="absolute inset-0" />
    </span>
  )
}
