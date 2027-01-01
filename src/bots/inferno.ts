import { range } from '#/games/cards'
import {
  canFeign,
  canJoin,
  canYield,
  defeatedCount,
  ENEMIES,
  fullStrength,
  healthOf,
  immunitiesOf,
  incomingDamage,
  maxHand,
  playBlocked,
  playInferno,
  previewAttack,
  ROYALS,
  shieldOf,
  sumOf,
  turnsOf,
  type InfernoAction,
  type InfernoCard,
  type InfernoState,
} from '#/games/inferno'
import { valueOf } from '#/games/regicide'

import { drawnBy, handsFilled, needsCards, thirst } from './hands'
import { anySeed, mix, shuffled } from './mix'
import { pick, type Mind, type Random } from './search'

const idsOf = (cards: readonly InfernoCard[]) => cards.map(({ id }) => id)
const leftOf = (state: InfernoState) => healthOf(state.enemy) - state.damage

/** Every group of these cards that is allowed. */
function groupsOf(cards: readonly InfernoCard[], fits: (group: InfernoCard[]) => boolean) {
  const groups: InfernoCard[][] = []
  const grow = (group: InfernoCard[], from: number) => {
    for (let i = from; i < cards.length; i++) {
      const next = [...group, cards[i]!]
      if (!fits(next)) continue
      groups.push(next)
      grow(next, i + 1)
    }
  }
  grow([], 0)
  return groups
}
/** All attacks: single cards, an animal with another card, and equal numbers. */
const attacksOf = (hand: readonly InfernoCard[]) =>
  groupsOf(hand, (group) => playBlocked(group) === null)

const isJester = (cards: readonly InfernoCard[]) => cards[0]?.rank === 0

/** After this attack the enemy is beaten, or the rest of the hand can pay for its hit. */
function survives(
  state: InfernoState,
  hand: readonly InfernoCard[],
  cards: readonly InfernoCard[],
) {
  // Whoever plays a Jester is not hit before the attack that follows.
  if (isJester(cards)) return hand.length > 1
  const { damage, shield, draw } = previewAttack(state, cards)
  const hit = incomingDamage(state) - shield
  const rest = sumOf(hand) - sumOf(cards)
  const room = maxHand(state.hands.length) - hand.length + cards.length
  // A card that is drawn is worth about 5.
  const fresh = Math.min(Math.ceil(draw / state.hands.length), room, state.tavern.length)
  return leftOf(state) <= damage || rest + 4 * fresh >= hit
}

/** Ways to pay for a hit, the cheapest first. The card that the enemy gets counts once more. */
function paymentsOf(state: InfernoState, hand: readonly InfernoCard[]): InfernoAction[] {
  const need = incomingDamage(state)
  const immune = immunitiesOf(state)
  const costOfLast = (last: InfernoCard) =>
    1.5 * valueOf(last) +
    // A royal of stars learns from it.
    (state.enemy.suit === 'stars' && last.suit && !immune.includes(last.suit) ? 4 : 0)
  const ways = groupsOf(hand, () => true).flatMap((group) => {
    const sum = sumOf(group)
    const feigns = group.length === hand.length && canFeign(hand, state.hands.length)
    if (sum < need && !feigns) return []
    const [last] = group
      .filter((card) => feigns || sum - valueOf(card) < need)
      .toSorted((a, b) => costOfLast(a) - costOfLast(b))
    return last
      ? [
          {
            cards: [...group.filter((card) => card !== last), last],
            cost: sum + 2 * group.length + costOfLast(last),
          },
        ]
      : []
  })
  return ways
    .toSorted((a, b) => a.cost - b.cost)
    .slice(0, 6)
    .map(({ cards }) => ({ type: 'suffer', cardIds: idsOf(cards) }))
}

/** What an attack is good for, roughly in points of damage. */
function worthOf(state: InfernoState, cards: readonly InfernoCard[]) {
  const preview = previewAttack(state, cards)
  const { damage, look, heal, shield } = preview
  const left = leftOf(state) - damage
  const room = state.hands.length * maxHand(state.hands.length) - state.hands.flat().length
  return (
    damage +
    // The best of some cards, which comes on top.
    (look > 0 ? 3 + 0.5 * Math.min(look, 9) : 0) +
    0.5 * Math.min(heal, state.discard.length) +
    1.1 *
      thirst(state.hands, maxHand(state.hands.length)) *
      Math.min(drawnBy(preview, state), room + cards.length) +
    0.9 * Math.min(shield, incomingDamage(state)) +
    (left === 0 ? 25 : left < 0 ? 14 + left : 0)
  )
}

/** The cards this seat would add to the attack of somebody else, or null. */
function wouldJoin(state: InfernoState, seat: number): InfernoCard[] | null {
  const { forming } = state
  if (!forming) return null
  const hand = state.hands[seat] ?? []
  const before = worthOf(state, forming.cards)
  // It falls anyway, and a mage only makes the blow harder.
  if (previewAttack(state, forming.cards).damage >= leftOf(state)) return null
  const gains = groupsOf(hand, (group) => canJoin(forming, group)).map((cards) => ({
    cards,
    // A card in the hand is worth more than its number. The last one even more.
    gain:
      worthOf(state, [...forming.cards, ...cards]) -
      before -
      sumOf(cards) -
      4 * cards.length -
      (cards.length === hand.length ? 5 : 0),
  }))
  const best = gains.toSorted((a, b) => b.gain - a.gain)[0]
  return best && best.gain > 0 ? best.cards : null
}

/** How much this seat could do with the Jester: the share of the enemy's health, or 0. */
function jesterShare(state: InfernoState, seat: number): number {
  const hand = state.hands[seat] ?? []
  const shares = attacksOf(hand)
    .filter((cards) => survives(state, hand, cards))
    .map((cards) => previewAttack(state, cards).damage / leftOf(state))
  return Math.min(1, Math.max(0, ...shares))
}
const WANTS = 0.5

/** The move of a seat that is asked beside the turn: to add a card, or to take the Jester. */
export function answerOf(state: InfernoState, seat: number): InfernoAction {
  if (state.phase === 'join') {
    const cards = wouldJoin(state, seat)
    return cards ? { type: 'join', cardIds: idsOf(cards) } : { type: 'pass' }
  }
  return { type: jesterShare(state, seat) >= WANTS ? 'claim' : 'pass' }
}

/** Computers that want nothing say so at once, so nobody waits for them. */
export function withPasses(
  state: InfernoState,
  isComputer: (seat: number) => boolean,
): InfernoState {
  if (state.phase !== 'join' && state.phase !== 'claim') return state
  const passes = state.waiting.filter(
    (seat) => isComputer(seat) && answerOf(state, seat).type === 'pass',
  )
  let next = state
  for (const seat of passes) {
    if (next.phase !== state.phase) break
    const result = playInferno(next, seat, { type: 'pass' })
    if (result.ok) next = result.state
  }
  return next
}

export const infernoMind: Mind<InfernoState, InfernoAction> = {
  turnOf: (state) => turnsOf(state)[0] ?? null,
  play: playInferno,
  movesOf(state) {
    const seat = turnsOf(state)[0]
    if (seat === undefined) return []
    const hand = state.hands[seat]!
    switch (state.phase) {
      case 'play': {
        const all = attacksOf(hand)
        // A Jack is no reason for a Jester, as long as somebody can fight it without one.
        const spares =
          state.enemy.rank === 11 &&
          all.some((cards) => !isJester(cards) && survives(state, hand, cards))
        const attacks = spares ? all.filter((cards) => !isJester(cards)) : all
        const attack = (cards: InfernoCard[]): InfernoAction => ({
          type: 'attack',
          cardIds: idsOf(cards),
        })
        // A companion who only waits helps nobody, so it passes when every attack would be its last.
        if (canYield(state) && !attacks.some((cards) => survives(state, hand, cards)))
          return [...attacks.map(attack), { type: 'yield' }]
        // An exact hit brings the royal to your side. Only an attack with fewer cards is worth a thought then.
        const exact = attacks.filter((cards) => {
          const { damage, look } = previewAttack(state, cards)
          return !isJester(cards) && look === 0 && damage === leftOf(state)
        })
        if (exact.length === 0 && needsCards(state.hands, maxHand(state.hands.length))) {
          // Somebody has hardly a card left. If everybody can draw now, only a kill or a Jester is as good.
          const draws = attacks.filter(
            (cards) =>
              drawnBy(previewAttack(state, cards), state) >= 3 && survives(state, hand, cards),
          )
          if (draws.length > 0)
            return attacks
              .filter(
                (cards) =>
                  draws.includes(cards) ||
                  isJester(cards) ||
                  previewAttack(state, cards).damage >= leftOf(state),
              )
              .map(attack)
        }
        const fewest = Math.min(...exact.map(({ length }) => length))
        return attacks.filter((cards) => cards.length < fewest || exact.includes(cards)).map(attack)
      }
      case 'choose':
        return state.seen
          .filter(({ rank }) => rank > 0)
          .map(({ id }) => ({ type: 'choose', cardId: id }))
      case 'suffer':
        return paymentsOf(state, hand)
      default:
        return [answerOf(state, seat)]
    }
  },
  depth: 9,
  imagine(state, seat, random) {
    const hands = state.hands.map((hand) => [...hand])
    const tavern = [...state.tavern]
    // Only the player of a mage knows what it sees.
    const seen = [...state.seen]
    mix(
      [
        tavern,
        ...hands.filter((_, other) => other !== seat),
        ...(seat === state.turn ? [] : [seen]),
      ],
      [],
      random,
    )
    // The ranks come in order and stars last, but nobody knows the other suits.
    const castle = [11, 12, 13].flatMap((rank) => {
      const waits = ROYALS.filter(
        (royal) => royal.rank === rank && state.castle.some(({ id }) => id === royal.id),
      )
      return shuffled(
        waits.filter(({ suit }) => suit !== 'stars'),
        random,
      ).concat(waits.filter(({ suit }) => suit === 'stars'))
    })
    return { ...state, hands, tavern, castle, seen, rng: anySeed(random) }
  },
  rate(state) {
    if (state.phase === 'won') return 1
    const beaten =
      defeatedCount({ phase: state.phase, castleCount: state.castle.length }) +
      Math.min(1, state.damage / healthOf(state.enemy))
    if (state.phase === 'lost') return (0.3 * beaten) / ENEMIES
    const cards = state.hands.flat()
    const full = maxHand(state.hands.length) * state.hands.length
    const danger = Math.max(0, fullStrength(state) - shieldOf(state))
    return (
      0.25 +
      (0.35 * beaten) / ENEMIES +
      0.22 * handsFilled(state.hands, maxHand(state.hands.length)) +
      0.08 * Math.min(1, sumOf(cards) / (full * 7)) +
      0.06 * Math.min(1, state.tavern.length / 20) +
      0.04 * (1 - Math.min(1, danger / 30))
    )
  },
  guess(state, moves, random: Random) {
    if (state.phase === 'suffer') return moves[0]!
    if (moves.length === 1) return moves[0]!
    const hand = state.hands[state.turn]!
    const worth = (action: InfernoAction) => {
      if (action.type === 'choose') {
        const card = state.seen.filter(({ id }) => id === action.cardId)
        return worthOf(state, [...(state.forming?.cards ?? []), ...card])
      }
      if (action.type !== 'attack') return 4
      const cards = hand.filter(({ id }) => action.cardIds.includes(id))
      return isJester(cards) ? 8 : worthOf(state, cards)
    }
    const some = range(1, 4).map(() => pick(moves, random))
    return some.reduce((best, other) => (worth(other) > worth(best) ? other : best))
  },
}
