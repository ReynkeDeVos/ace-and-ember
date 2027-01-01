import { cn } from 'cn'
import { VenetianMask } from 'lucide-react'
import { useLayoutEffect } from 'react'

import { SUIT_INK, SuitShape } from '#/components/suit-shape'
import { FIVE_SUITS, rankLabel, type AnyCard } from '#/games/cards'
import type { Kit } from '#/lessons/lesson'
import { layTable } from '#/lib/motion'

import { cardsText } from './table-parts'

/** One row for each suit. Cards of a single number share one row, and so do Jokers and single cards. */
function rowsOf(cards: readonly AnyCard[]) {
  if (
    cards.every(({ rank }) => rank === cards[0]?.rank) ||
    new Set(cards.map(({ suit }) => suit)).size === cards.length
  )
    return [cards]
  return [...FIVE_SUITS, null]
    .map((suit) => cards.filter((card) => card.suit === suit))
    .filter((row) => row.length > 0)
}

/**
 * What lies in the box, before the first card is dealt. The whole deck lies open on the table, split
 * into the piles that the game makes of it.
 */
export function LessonKit({ kit: { groups }, lit }: { kit: Kit; lit: readonly number[] }) {
  useLayoutEffect(() => void layTable(), [])
  return (
    <div className="mx-auto flex min-h-0 w-fit flex-1 flex-wrap content-center gap-x-[calc(var(--mini)*0.5)] gap-y-5 px-4 [--mini:calc((min(100vw,32rem)-2rem)/14.1)] short:gap-y-2.5">
      {groups.map(({ name, cards, out }, i) => (
        <section
          key={name}
          data-kit={i}
          data-out={out ? '' : undefined}
          aria-label={`${name}, ${cardsText(cards.length)}`}
          className={cn(
            'transition-opacity duration-300',
            lit.length > 0 ? !lit.includes(i) && 'opacity-35' : out && 'opacity-35',
          )}
        >
          <h2 className="mb-1 font-sans text-base leading-none font-bold whitespace-nowrap short:text-sm">
            {name} <span className="font-medium lining-nums">{cards.length}</span>
          </h2>
          {rowsOf(cards).map((row) => (
            <div key={row[0]!.id} aria-hidden="true" className="flex">
              {row.map((card) => (
                <Mini key={card.id} card={card} />
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

/** A card so small that only its number and its suit find room. */
function Mini({ card }: { card: AnyCard }) {
  return (
    <span
      data-lies=""
      className="flex h-[calc(var(--mini)*1.6)] w-(--mini) flex-col items-center justify-center gap-0.5 rounded-sm border border-ground bg-paper text-ink short:h-[calc(var(--mini)*1.36)] short:gap-0"
    >
      {card.suit ? (
        <>
          <span className="font-display text-lg leading-none short:text-base">
            {rankLabel(card)}
          </span>
          <SuitShape suit={card.suit} className={cn('w-3.5 short:w-3', SUIT_INK[card.suit])} />
        </>
      ) : (
        <VenetianMask className="size-4.5" />
      )}
    </span>
  )
}
