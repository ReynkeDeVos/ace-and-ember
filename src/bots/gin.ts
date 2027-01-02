import { cardsOf, range, type Card } from '#/games/cards'
import { arrange, deadwoodWithout, gin, totalOf, type GinAction, type GinState } from '#/games/gin'

import type { Level } from './levels'
import { pick, type Random } from './search'

const DECK = cardsOf(range(1, 13))
const least = (hand: readonly Card[], not?: string | null) =>
  Math.min(...hand.filter(({ id }) => id !== not).map((card) => deadwoodWithout(hand, card)))

/**
 * Gin Rummy is about one's own hand, so counting does better than playing on in the head: which
 * card leaves the least deadwood, today and after the next card?
 */
export function ginMove(state: GinState, level: Level, random: Random): GinAction | null {
  const careful = level === 'strong'
  const moves = gin.movesOf(state)
  const seat = gin.turnOf(state)
  if (seat === null || moves.length <= 1) return moves[0] ?? null
  const view = gin.viewFor(state, seat)
  const { hand, top } = view
  // Everything that ever lay open on the pile is known to an attentive player.
  const seen = new Set([...hand, ...state.pile].map(({ id }) => id))
  const unseen = DECK.filter(({ id }) => !seen.has(id))
  const afterDraw = (cards: readonly Card[]) =>
    unseen.reduce((sum, card) => sum + least([...cards, card]), 0) / unseen.length

  const draw = moves.find(({ type }) => type === 'draw' || type === 'refuse')
  if (draw) {
    const take = moves.find(({ type }) => type === 'take')
    if (!take || !top) return draw
    const now = totalOf(arrange(hand).deadwood)
    // It may only be taken to knock. With much deadwood that is easily undercut.
    if (state.onlyKnock) {
      const knock = least([...hand, top], state.options.putBack ? null : top.id)
      return knock <= Math.min(state.limit, careful ? 6 : state.limit) ? take : draw
    }
    const taken = least([...hand, top], top.id)
    // The open card tells the other side something, so it has to be worth it.
    const wins = taken === 0 || (taken < now - 4 && taken < afterDraw(hand) + 1)
    return wins || (!careful && taken < now - 1) ? take : draw
  }

  const worthOf = (move: GinAction) => {
    const card = 'cardId' in move && hand.find(({ id }) => id === move.cardId)
    return card ? deadwoodWithout(hand, card) : Infinity
  }
  const discards = moves.flatMap((move) => {
    const card = 'cardId' in move && hand.find(({ id }) => id === move.cardId)
    // To throw back what you just took is allowed in a variant, but it wastes the turn.
    if (move.type !== 'discard' || !card || card.id === state.taken) return []
    const rest = hand.filter((c) => c !== card)
    const deadwood = totalOf(arrange(rest).deadwood)
    return [{ move, card, rest, deadwood }]
  })
  // The open card was taken to knock, so nothing else is left to do.
  if (discards.length === 0)
    return moves.reduce((low, move) => (worthOf(move) < worthOf(low) ? move : low))
  const best = Math.min(...discards.map(({ deadwood }) => deadwood))
  const knock = moves.find(
    (move) =>
      move.type === 'knock' &&
      discards.some(({ card, deadwood }) => card.id === move.cardId && deadwood === best),
  )
  // Early on the others still hold a lot. Later a high knock is easily undercut.
  if (knock && (best <= 4 || state.stock.length > 12 || !careful)) return knock
  if (!careful) {
    const fine = discards.filter(({ deadwood }) => deadwood <= best + (level === 'easy' ? 5 : 20))
    return pick(fine, random).move
  }
  const worth = ({ rest, deadwood }: (typeof discards)[number]) => deadwood * 0.4 + afterDraw(rest)
  const [first, ...others] = discards.filter(({ deadwood }) => deadwood <= best + 6)
  let [chosen, value] = [first!, worth(first!)]
  for (const option of others) {
    const next = worth(option)
    if (next < value) [chosen, value] = [option, next]
  }
  return chosen.move
}
