import { card, joker, type Card, type Suit } from '#/games/cards'

const SUIT: Record<string, Suit> = { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades' }

/** Reads cards from a line such as "H7 C13 S1". J is a Joker, K the second one. */
export const deal = (line: string): Card[] =>
  line
    .split(' ')
    .filter(Boolean)
    .map((name) => {
      const suit = SUIT[name.charAt(0)]
      return suit ? card(Number(name.slice(1)), suit) : joker(name === 'J' ? 1 : 2)
    })
export const one = (name: string): Card => deal(name)[0]!
/** The names of cards, as moves use them. */
export const ids = (line: string) => deal(line).map(({ id }) => id)
/** What is left of a deck once some cards lie somewhere else. */
export const without = (deck: readonly Card[], ...taken: (readonly Card[])[]) => {
  const gone = new Set(taken.flat().map(({ id }) => id))
  return deck.filter(({ id }) => !gone.has(id))
}
