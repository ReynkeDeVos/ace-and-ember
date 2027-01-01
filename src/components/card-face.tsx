import { cn } from 'cn'
import type { ReactNode } from 'react'

import { rankLabel, type Card } from '#/games/cards'
import { artFor, figureFor, type GameId } from '#/games/catalog'

import { SUIT_GLOW, SUIT_INK, SuitShape } from './suit-shape'

/** Prints a card. It fills its parent, so the table decides how large a card is. */
export function CardFace({
  card,
  game,
  foe,
  className,
}: {
  card: Card
  game: GameId
  /** Still against you, in games where a card can change sides. */
  foe?: boolean
  className?: string
}) {
  const art = artFor(game, card, foe)
  const figure = figureFor(game, card, foe)
  return (
    <span
      className={cn(
        'card-face relative block size-full overflow-hidden rounded-card text-left shadow-paper',
        art ? 'bg-ground text-paper' : 'bg-paper text-ink',
        className,
      )}
    >
      {art && (
        <>
          <img
            src={art}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover object-[50%_35%]"
          />
          {/* Both corners stay dark enough to read. */}
          <span className="absolute inset-0 bg-linear-to-b from-black/80 via-black/25 via-28% to-transparent to-45%" />
        </>
      )}
      {figure && (
        <img
          src={figure}
          alt=""
          draggable={false}
          className={cn(
            'absolute bottom-0 left-1/2 max-w-none -translate-x-1/2',
            // A treasure is as wide as high, so it may fill the width.
            game === 'loop' ? 'card-object' : 'card-figure',
            // The low guild members and the Jester are drawn small.
            card.rank <= 5 && figure.includes('/crew/') && 'origin-bottom scale-125',
          )}
        />
      )}
      {!art && !figure && card.suit && (
        <span className="card-pip">
          <SuitShape suit={card.suit} className={cn('w-full', SUIT_INK[card.suit])} />
        </span>
      )}
      {/* Every game prints the number on the upper left and the suit on the upper right. */}
      <span className="absolute inset-x-[6cqmin] top-[4cqmin] flex items-center justify-between">
        <span
          className={cn('pb-[0.1em] font-display card-rank leading-none', figure && 'card-cut')}
        >
          {rankLabel(card)}
        </span>
        {card.suit && (
          <SuitShape
            suit={card.suit}
            className={cn(
              'card-suit',
              art ? SUIT_GLOW[card.suit] : SUIT_INK[card.suit],
              // Number and suit stay readable where the figure reaches behind them.
              figure && 'card-cut overflow-visible',
              art && 'drop-shadow-[0_1px_2px_rgb(0_0_0/0.8)]',
            )}
          />
        )}
      </span>
    </span>
  )
}

export function CardBack({ game, className }: { game: GameId; className?: string }) {
  return (
    <img
      src={`/art/${game}/back.webp`}
      alt=""
      data-back=""
      draggable={false}
      className={cn(
        'block size-full rounded-card object-cover shadow-paper',
        // The dark back needs a light paper edge to read as a card on the dark table.
        // Rooms and soil are part of the ground instead.
        game !== 'loop' && game !== 'treasure' && 'border-2 border-paper',
        className,
      )}
    />
  )
}

/**
 * A card that lay face down and now lies open. It is lifted a little and turned over, back first, like
 * a card of paper. What is around it has the kind `turned`, so the back does not fade away as well.
 */
export function TurnedCard({
  game,
  back,
  children,
}: {
  game: GameId
  /** How its back looked before. */
  back?: string
  children: ReactNode
}) {
  return (
    <span className="relative block size-full animate-turn transform-3d">
      <span className="block size-full backface-hidden">{children}</span>
      <span aria-hidden="true" className="absolute inset-0 rotate-y-180 backface-hidden">
        <CardBack game={game} className={back} />
      </span>
    </span>
  )
}
