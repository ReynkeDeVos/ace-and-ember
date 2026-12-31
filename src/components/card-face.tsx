import { cn } from 'cn'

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
          <span className="absolute inset-0 bg-radial-[at_0%_0%] from-black/75 to-transparent to-55%" />
        </>
      )}
      {figure && (
        <img
          src={figure}
          alt=""
          draggable={false}
          className={cn(
            'absolute right-0 bottom-0 card-figure',
            // The Jester has no suit to show instead.
            card.suit && 'tiny-card:hidden',
            // The low guild members are drawn small. A tall card has room to bring them closer.
            card.rank <= 5 && figure.includes('/crew/') && 'origin-bottom tall-card:scale-120',
          )}
        />
      )}
      <span className="absolute top-[4cqmin] left-[7cqmin] flex flex-col items-center tall-card:flex-row tall-card:gap-[5cqmin] flat-card:flex-row">
        <span
          className={cn('pb-[0.1em] font-display card-rank leading-none', figure && 'card-cut')}
        >
          {rankLabel(card)}
        </span>
        {card.suit && (
          <SuitShape
            suit={card.suit}
            className={cn(
              'card-suit-small',
              !art && game !== 'duel52' && 'flat-card:hidden',
              art ? SUIT_GLOW[card.suit] : SUIT_INK[card.suit],
              // Number and suit stay readable where the figure reaches behind them.
              figure && 'card-cut overflow-visible',
            )}
          />
        )}
      </span>
      {!art && card.suit && (
        <SuitShape
          suit={card.suit}
          className={cn(
            'absolute right-[7cqw] bottom-[6cqh] w-[min(62cqmin,50cqh)]',
            figure && 'not-tiny-card:hidden',
            // The power of the troop lies there.
            game === 'duel52' && 'hidden',
            SUIT_INK[card.suit],
          )}
        />
      )}
    </span>
  )
}

export function CardBack({ game, className }: { game: GameId; className?: string }) {
  return (
    <img
      src={`/art/${game}/back.webp`}
      alt=""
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
