/** Fewer milliseconds between two cards, and nobody can follow them. */
const CLOSEST = 70
/** The whole deal takes no longer than this, however many cards and players there are. */
const LONGEST = 2100

/**
 * Who gets each card of a deal, in turn, as at a real table. Null is the player at this screen,
 * a number is the place in `others`. Hands of different sizes are spread evenly.
 */
export function dealOrder(own: number, others: readonly number[]): (number | null)[] {
  return [own, ...others]
    .flatMap((count, seat) =>
      Array.from({ length: count }, (_, i) => ({
        to: seat === 0 ? null : seat - 1,
        at: i / count,
        seat,
      })),
    )
    .toSorted((a, b) => a.at - b.at || a.seat - b.seat)
    .map(({ to }) => to)
}

/**
 * Milliseconds from one card to the next. The cards of the others leave between your own, so the
 * deal hardly takes longer with them. `alone` is the pace when nobody else gets any.
 */
export const dealStep = (cards: number, players: number, alone: number) =>
  Math.min(Math.max(alone / players, CLOSEST), LONGEST / Math.max(1, cards))
