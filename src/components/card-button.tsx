import { cn } from 'cn'
import type { ReactNode } from 'react'

import { cardName, type AnyCard } from '#/games/cards'
import { valueFor, type GameId } from '#/games/catalog'
import { travels } from '#/lib/motion'

import { CardFace } from './card-face'

/** A card that can be chosen. Only the card inside travels, so the button always takes a touch. */
export function CardButton({
  card,
  game,
  foe,
  chosen,
  dim = false,
  disabled,
  label,
  from,
  to,
  kinds,
  className,
  children,
  onClick,
}: {
  card: AnyCard
  game: GameId
  foe?: boolean
  chosen: boolean
  /** Not useful for the choice at hand. It can still be touched. */
  dim?: boolean
  disabled?: boolean
  label?: string
  /** The name of the pile it is drawn from. */
  from?: string
  /** The name of the pile it goes to, if not the discard pile. */
  to?: string
  /** How it enters and leaves, see motion.ts. */
  kinds?: string[]
  className?: string
  children?: ReactNode
  onClick: () => void
}) {
  const value = valueFor(game, card)
  return (
    <button
      type="button"
      aria-pressed={chosen}
      aria-label={`${label ?? cardName(card)}${value === null ? '' : `, ${value}`}`}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'relative min-h-0 min-w-0 rounded-card transition-[translate] duration-200 ease-paper',
        chosen && 'z-10 -translate-y-2 outline-4 outline-offset-0 outline-light',
        className,
      )}
    >
      <span
        data-card={card.id}
        data-from={from}
        data-to={to}
        style={travels(card.id, ...(kinds ?? []))}
        className={cn('block size-full transition-opacity duration-200', dim && 'opacity-55')}
      >
        <CardFace card={card} game={game} foe={foe} />
      </span>
      {children}
    </button>
  )
}
