import { shuffle, type AnyCard } from '#/games/cards'

import type { Random } from './search'

/** The next shuffle is a secret too. */
export const anySeed = (random: Random) => Math.floor(random() * 2 ** 31)
export const shuffled = <T>(items: readonly T[], random: Random) =>
  shuffle(items, anySeed(random))[0]

/** Deals all cards in these piles and places anew. Cards from outside the game may come in. */
export function mix<C extends AnyCard>(
  piles: C[][],
  places: { card: C }[],
  random: Random,
  outside: readonly C[] = [],
) {
  const pool = shuffled([...piles.flat(), ...places.map(({ card }) => card), ...outside], random)
  for (const pile of piles) pile.splice(0, pile.length, ...pool.splice(0, pile.length))
  for (const place of places) place.card = pool.pop()!
}
