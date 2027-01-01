/** How the computers look at everybody's hands in Regicide and Inferno. How many cards somebody holds is open. */
type Hands = readonly (readonly unknown[])[]

/**
 * How well everybody is supplied, from 0 to 1. The first cards of a hand count the most, because
 * whoever runs out of them loses the game for all.
 */
export const handsFilled = (hands: Hands, limit: number) =>
  (hands.reduce((sum, hand) => sum + hand.length / limit, 0) / hands.length +
    Math.sqrt(Math.min(...hands.map(({ length }) => length)) / limit)) /
  2
/** Somebody at the table holds so few cards that the next hit could be the last one. */
export const needsCards = (hands: Hands, limit: number) =>
  hands.some(({ length }) => length <= 0.45 * limit)
/** What a drawn card is worth, more as long as somebody has hardly any left. */
export const thirst = (hands: Hands, limit: number) =>
  1 + Math.max(0, 1 - (2 * Math.min(...hands.map(({ length }) => length))) / limit)

/** How many cards an attack really draws. Hearts come first, so they can fill an empty tavern. */
export const drawnBy = (
  { draw, heal }: { draw: number; heal: number },
  { tavern, discard }: { tavern: readonly unknown[]; discard: readonly unknown[] },
) => Math.min(draw, tavern.length + Math.min(heal, discard.length))
