import { card, type Card } from '#/games/cards'
import { arrange, gin, totalOf, type GinAction } from '#/games/gin'

/** Cards by short names: `10s` is the 10 of Spades. */
export const hand = (text: string): Card[] =>
  text.split(' ').map((name) => {
    const suit = { c: 'clubs', d: 'diamonds', h: 'hearts', s: 'spades' } as const
    const letter = name.slice(-1)
    if (letter !== 'c' && letter !== 'd' && letter !== 'h' && letter !== 's') throw new Error(name)
    return card(Number(name.slice(0, -1)), suit[letter])
  })

/** Keeps what fits and knocks at once, or a random match to one hundred takes far too long. */
export const eager: typeof gin = {
  ...gin,
  movesOf: (state) => {
    const moves = gin.movesOf(state)
    const knocks = moves.filter((move) => move.type === 'knock')
    if (knocks.length > 0) return knocks
    if (state.step !== 'discard') return moves
    const cards = state.cards[state.turn] ?? []
    const left = (move: GinAction) =>
      totalOf(arrange(cards.filter((c) => !('cardId' in move) || c.id !== move.cardId)).deadwood)
    const least = Math.min(...moves.map(left))
    return moves.filter((move) => left(move) === least)
  },
}
