import { cn } from 'cn'

import type { GameId } from '#/games/catalog'
import { listOf } from '#/lib/motion'

import { CardBack } from './card-face'

/** So many backs show how thick the deck is. Each of its last cards is one of them, see motion.ts. */
const BACKS = 6

/** The whole deck in the middle of the table while it is shuffled and dealt. */
export function Deck({
  game,
  rests = false,
}: {
  game: GameId
  /** It is not shuffled yet. */
  rests?: boolean
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center">
      <div data-pile="" data-whole="" className="relative h-40 w-28 short:h-32 short:w-22">
        {Array.from({ length: BACKS }, (_, i) => (
          <CardBack
            key={i}
            game={game}
            // The lowest card lies where the last one leaves from.
            style={{ '--side': i % 2 ? 1 : -1, top: `${-i * 0.8}px`, left: `${-i * 0.8}px` }}
            className={cn('absolute', !rests && 'animate-riffle')}
          />
        ))}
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
      data-empty={empty ? '' : undefined}
      aria-hidden="true"
      style={name ? undefined : { viewTransitionName: 'deck', viewTransitionClass: 'deck' }}
      className={cn('relative block shrink-0', empty && 'opacity-30', className)}
    >
      <CardBack game={game} className="absolute inset-0 translate-x-0.5 translate-y-0.5" />
      <CardBack game={game} className="absolute inset-0" />
    </span>
  )
}
