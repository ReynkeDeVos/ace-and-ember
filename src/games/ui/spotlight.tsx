import { useEffect } from 'react'

import { CardFace } from '#/components/card-face'
import { cardName } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import { duelInCup, type Shown } from '#/games/follow'
import { t } from '#/lib/language'
import { changeWaits, ignoreTaps, travels } from '#/lib/motion'

import { captionOf as cuttleCaption } from './cuttle-board'
import { captionOf as infernoCaption } from './inferno-board'
import { captionOf as regicideCaption } from './regicide-board'

/** A move of somebody else that is about to take effect. */
export interface Spot {
  shown: Shown
  before: unknown
  after: unknown
}

/**
 * The cards of somebody else, large in the middle. They fly in from the seat and go on to their place
 * once the move takes effect. A tap anywhere on the screen does not wait for that.
 */
export function Spotlight({
  game,
  spot: { shown, before, after },
  nameOf,
  onSkip,
}: {
  game: TableGame
  spot: Spot
  nameOf: (seat: number) => string
  onSkip: (() => void) | undefined
}) {
  // The cards come and go by themselves. A tap at that moment was meant for what was there before.
  useEffect(() => {
    ignoreTaps()
    return () => ignoreTaps()
  }, [])
  const cup = duelInCup(after)
  const [title, detail] =
    game === 'regicide'
      ? regicideCaption(before, after, nameOf)
      : game === 'inferno'
        ? infernoCaption(before, after, nameOf)
        : cup
          ? cuttleCaption(cup.view, (place) => nameOf(cup.at[place] ?? place))
          : cuttleCaption(after, nameOf)
  const told = [title, shown.cards.map(cardName).join(', '), detail].filter(Boolean).join('. ')
  return (
    <button
      type="button"
      data-shown=""
      aria-label={t(`${told}. Go on`, `${told}. Weiter`)}
      onClick={() => !changeWaits() && onSkip?.()}
      className="fixed inset-0 z-30 cursor-pointer text-center text-paper"
    >
      <span
        style={{ viewTransitionName: 'shown', viewTransitionClass: 'shown' }}
        className="absolute top-[56%] left-1/2 block w-max max-w-[min(94vw,30rem)] -translate-x-1/2 -translate-y-1/2 rounded-card bg-night/92 px-4 pt-4 pb-3 shadow-lift outline-2 outline-mid"
      >
        <span className="flex justify-center gap-1.5">
          {shown.cards.map((card) => (
            <span
              key={card.id}
              data-card={card.id}
              data-from={`seat-${shown.seat}`}
              style={travels(card.id, 'played')}
              className="block aspect-[5/7] w-28 min-w-0 shrink short:w-22 wide:w-36"
            >
              <CardFace card={card} game={game} />
            </span>
          ))}
        </span>
        <strong className="mt-3 block text-xl leading-tight text-balance">{title}</strong>
        {detail && (
          <span className="mt-0.5 block text-lg leading-tight text-balance">{detail}</span>
        )}
      </span>
    </button>
  )
}
