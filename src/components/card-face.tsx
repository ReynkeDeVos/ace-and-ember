import { cn } from 'cn'

import { rankLabel, type Card } from '#/games/cards'
import { artFor, figureFor, type GameId } from '#/games/catalog'

import { SUIT_GLOW, SUIT_INK, SuitShape } from './suit-shape'

/** Prints a card. It fills its parent, so the table decides how large a card is. */
export function CardFace({
  card,
  game,
  className,
}: {
  card: Card
  game: GameId
  className?: string
}) {
  const art = artFor(game, card)
  const figure = figureFor(game, card)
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
          className="absolute right-0 bottom-0 card-figure tiny-card:hidden"
        />
      )}
      <span className="absolute top-[4cqmin] left-[7cqmin] flex flex-col items-center">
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
      src={game === 'loop' ? '/art/loop/back.webp' : '/art/back.webp'}
      alt=""
      draggable={false}
      className={cn(
        'block size-full rounded-card object-cover shadow-paper',
        // The stone relief is painted for large pictures and needs more light on a phone.
        game === 'loop' && 'brightness-170',
        // The dark back needs a light paper edge to read as a card on the dark table.
        game !== 'loop' && 'border-2 border-paper',
        className,
      )}
    />
  )
}
