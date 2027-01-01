import { copyOf, cardsOf, range, type Card } from '#/games/cards'
import { collapsi, type CollapsiAction, type CollapsiState } from '#/games/collapsi'
import {
  crown,
  stackValue,
  VITALITY,
  type CrownAction,
  type CrownPlayer,
  type CrownState,
} from '#/games/crown'
import {
  areFoes,
  cuttle,
  goalFor,
  hasGlasses,
  pointsOf,
  type CuttleAction,
  type CuttleState,
} from '#/games/cuttle'
import {
  duel52,
  healthOf,
  playDuel52,
  sideOf,
  type Duel52Action,
  type Duel52State,
} from '#/games/duel52'
import {
  attackOf,
  canYield,
  defeatedCount,
  ENEMIES,
  healthOf as enemyHealth,
  incomingDamage,
  maxHand,
  playBlocked,
  playRegicide,
  previewAttack,
  shieldOf,
  sumOf,
  valueOf,
  type RegicideAction,
  type RegicideState,
} from '#/games/regicide'

import { drawnBy, handsFilled, needsCards, thirst } from './hands'
import { anySeed, mix, shuffled } from './mix'
import { pick, type Mind } from './search'

const within = (value: number) => Math.min(0.98, Math.max(0.02, value))
const RATING = { won: 1, draw: 0.5, lost: 0 }

export const cuttleMind: Mind<CuttleState, CuttleAction> = {
  ...cuttle,
  depth: 6,
  imagine(state, seat, random) {
    const table = { ...copyOf(state), rng: anySeed(random) }
    const glasses = hasGlasses(table.players[seat]!)
    const closed = table.players.filter(
      (_, other) => other !== seat && !(glasses && areFoes(table.seats, seat, other)),
    )
    // A Four shows cards that are still in the hand of the other side.
    const rival = table.step === 'four' && table.pending && table.players[table.pending.seat ?? -1]
    const isShown = ({ id }: Card) => table.shown.some((card) => card.id === id)
    if (rival) rival.hand = rival.hand.filter((card) => !isShown(card))
    // Without a deck the hands of two players lie open.
    if (table.seats > 2 || table.deck.length > 0)
      mix([table.deck, ...closed.map(({ hand }) => hand)], [], random)
    if (rival) rival.hand.push(...table.shown)
    return table
  },
  rate(state, seat) {
    const end = cuttle.outcomeFor(state, seat)
    if (end) return RATING[end]
    const strength = (other: number) => {
      const player = state.players[other]!
      const goal = goalFor(player, state.seats)
      return (
        (goal === 0 ? 1 : pointsOf(player) / goal) +
        0.05 * player.hand.length +
        0.08 * player.royals.length
      )
    }
    const best = (foes: boolean) =>
      Math.max(
        ...state.players.flatMap((_, other) =>
          areFoes(state.seats, seat, other) === foes ? [strength(other)] : [],
        ),
      )
    return within(0.5 + 0.35 * (best(false) - best(true)))
  },
}

const healthLeft = ({ royal, damage }: CrownPlayer) =>
  VITALITY.slice(royal).reduce((sum, health) => sum + health, 0) - damage
const powerOf = (player: CrownPlayer) =>
  0.06 * healthLeft(player) +
  0.012 * (stackValue(player.weapons) + stackValue(player.armor)) +
  0.01 * player.hand.length
/**
 * Whether a royal stands aside. In a few hundred games of computers against each other, doing so
 * with little equipment won more often than always, never, or by the health that is left.
 */
export const crownAside = (state: CrownState): CrownAction => {
  const { weapons, armor } = state.players[state.turn]
  return { type: 'aside', go: stackValue(weapons) + stackValue(armor) < 10 }
}
export const crownMind: Mind<CrownState, CrownAction> = {
  ...crown,
  depth: 6,
  imagine(state, seat, random) {
    const table = { ...copyOf(state), rng: anySeed(random) }
    const [mine, theirs] = [table.players[seat]!, table.players[1 - seat]!]
    mix(
      [table.deck, table.discard, theirs.hand, ...Object.values(theirs.placed)],
      [...theirs.corruption, ...mine.corruption.filter(({ secret }) => secret)],
      random,
    )
    return table
  },
  guess: (state, moves, random) =>
    state.phase === 'aside' ? crownAside(state) : pick(moves, random),
  rate(state, seat) {
    const end = crown.outcomeFor(state, seat)
    if (end) return RATING[end]
    return within(0.5 + powerOf(state.players[seat]!) - powerOf(state.players[1 - seat]!))
  },
}

export const collapsiMind: Mind<CollapsiState, CollapsiAction> = {
  ...collapsi,
  // A round is short enough to play it to its end. The next one has another board.
  turnOf: (state) => (state.step === 'scored' ? null : collapsi.turnOf(state)),
  depth: 60,
  // Everything lies open.
  imagine: (state) => state,
  rate: ({ out, seats }, seat) => (out.includes(seat) ? out.indexOf(seat) / (seats - 1) : 1),
}

const DECK = cardsOf(range(1, 13))
/** Cards that stay out of the game. Which ones, nobody knows. */
function outsideOf(state: Duel52State): Card[] {
  const used = new Set(
    [
      state.deck,
      state.discard,
      ...state.hands,
      ...state.banners,
      ...state.heroes.map(({ card }) => [card]),
      [...state.lanes.flat(2), ...state.forts].map(({ card }) => card),
    ].flatMap((cards) => cards.map(({ id }) => id)),
  )
  return DECK.filter(({ id }) => !used.has(id))
}
const laneScore = (state: Duel52State, side: number, lane: number) => {
  const holder = state.won[lane]
  if (holder !== null && holder !== undefined && state.seats !== 3)
    return holder === side ? 2.2 : -2.2
  const strength = (units: Duel52State['lanes'][number][number], owner: number) =>
    units.reduce((sum, unit) => {
      const health = (healthOf(state, owner, unit) - unit.damage) / 2
      return sum + health * (unit.open ? 1.15 : 1) - (unit.frozen ? 0.25 : 0)
    }, 0)
  const sides = state.lanes[lane]!
  const theirs = sides.reduce(
    (sum, units, other) => sum + (other === side ? 0 : strength(units, other)),
    0,
  )
  return Math.tanh((strength(sides[side]!, side) - theirs / (sides.length - 1)) / 2.5)
}
export const duel52Mind: Mind<Duel52State, Duel52Action> = {
  ...duel52,
  play: (state, seat, action) => playDuel52(state, seat, action, true),
  depth: 4,
  imagine(state, seat, random) {
    const table = { ...copyOf(state), rng: anySeed(random) }
    const open = duel52.viewFor(state, seat)
    const known = new Set(
      [...open.lanes.flat(2), ...open.forts].flatMap(({ uid, card }) => (card ? [uid] : [])),
    )
    mix(
      [
        table.deck,
        // A banner of the Fours has shown the hand of the other side.
        ...table.hands.filter((_, other) => other !== seat && !open.glimpse),
      ],
      [...table.lanes.flat(2), ...table.forts].filter(({ uid }) => !known.has(uid)),
      random,
      outsideOf(state),
    )
    return table
  },
  rate(state, seat) {
    const end = duel52.outcomeFor(state, seat)
    if (end) return RATING[end]
    const side = sideOf(state, seat)
    const lanes = state.lanes.reduce((sum, _, lane) => sum + laneScore(state, side, lane), 0)
    const cards = state.hands.reduce(
      (sum, hand, other) => sum + (sideOf(state, other) === side ? hand.length : -hand.length),
      0,
    )
    return within(0.5 + 0.5 * Math.tanh(0.45 * lanes + 0.08 * cards))
  },
}

/** All attacks: single cards, an ace with another card, and equal numbers up to ten. */
export function attacksOf(hand: readonly Card[]) {
  const groups: Card[][] = []
  const grow = (group: Card[], from: number) => {
    for (let i = from; i < hand.length; i++) {
      const next = [...group, hand[i]!]
      if (playBlocked(next)) continue
      groups.push(next)
      if (next.length < 4) grow(next, i + 1)
    }
  }
  grow([], 0)
  return groups.map((cards) => ({ type: 'attack' as const, cardIds: cards.map(({ id }) => id) }))
}
/** After this attack the royal is beaten, or the rest of the hand can pay for its hit. */
export function survives(state: RegicideState, hand: readonly Card[], cards: readonly Card[]) {
  // After a Jester the royal does not hit at all.
  if (cards[0]?.rank === 0) return true
  const { damage, shield } = previewAttack(state, cards)
  const hit = attackOf(state.enemy) - shieldOf(state) - shield
  return state.damage + damage >= enemyHealth(state.enemy) || sumOf(hand) - sumOf(cards) >= hit
}
/** Ways to pay for a hit without a card too many, the cheapest first. */
function paymentsOf(hand: readonly Card[], damage: number): RegicideAction[] {
  const ways: Card[][] = []
  const grow = (paid: Card[], from: number) => {
    if (sumOf(paid) >= damage) {
      if (paid.every((card) => sumOf(paid) - valueOf(card) < damage)) ways.push(paid)
      return
    }
    for (let i = from; i < hand.length; i++) grow([...paid, hand[i]!], i + 1)
  }
  grow([], 0)
  return ways
    .toSorted((a, b) => sumOf(a) - sumOf(b) || a.length - b.length)
    .slice(0, 6)
    .map((cards) => ({ type: 'suffer', cardIds: cards.map(({ id }) => id) }))
}
export const regicideMind: Mind<RegicideState, RegicideAction> = {
  turnOf: ({ phase, turn }) => (phase === 'won' || phase === 'lost' ? null : turn),
  play: (state, _, action) => playRegicide(state, action),
  movesOf(state) {
    const hand = state.hands[state.turn]!
    switch (state.phase) {
      case 'play': {
        const cardsOfMove = ({ cardIds }: { cardIds: string[] }) =>
          hand.filter(({ id }) => cardIds.includes(id))
        const all = attacksOf(hand)
        const isJester = (move: (typeof all)[number]) => cardsOfMove(move)[0]?.rank === 0
        // A Jack is no reason for a Jester, as long as somebody can fight it without one.
        const spares =
          state.enemy.rank === 11 &&
          all.some((move) => !isJester(move) && survives(state, hand, cardsOfMove(move)))
        const attacks = spares ? all.filter((move) => !isJester(move)) : all
        // A companion who only waits helps nobody, so it passes when every attack would be its last.
        if (canYield(state) && !attacks.some((move) => survives(state, hand, cardsOfMove(move))))
          return [...attacks, { type: 'yield' }]
        // An exact kill brings the royal to your side. Only an attack with fewer cards is worth a thought then.
        const left = enemyHealth(state.enemy) - state.damage
        const exact = attacks.filter((move) => {
          const cards = cardsOfMove(move)
          return cards[0]?.rank !== 0 && previewAttack(state, cards).damage === left
        })
        const fewest = Math.min(...exact.map(({ cardIds }) => cardIds.length))
        if (exact.length === 0 && needsCards(state.hands, maxHand(state.hands.length))) {
          // Somebody has hardly a card left. If everybody can draw now, only a kill or a Jester is as good.
          const draws = attacks.filter((move) => {
            const cards = cardsOfMove(move)
            return drawnBy(previewAttack(state, cards), state) >= 3 && survives(state, hand, cards)
          })
          if (draws.length > 0)
            return attacks.filter((move) => {
              const cards = cardsOfMove(move)
              const ends = previewAttack(state, cards).damage >= left
              return ends || cards[0]?.rank === 0 || draws.includes(move)
            })
        }
        return attacks.filter((move) => move.cardIds.length < fewest || exact.includes(move))
      }
      case 'suffer':
        return paymentsOf(hand, incomingDamage(state))
      case 'chooseNext':
        return state.hands.map((_, player) => ({ type: 'chooseNext', player }))
      default:
        return []
    }
  },
  depth: 8,
  imagine(state, seat, random) {
    const hands = state.hands.map((hand) => [...hand])
    const tavern = [...state.tavern]
    mix([tavern, ...hands.filter((_, other) => other !== seat)], [], random)
    // Jacks, Queens and Kings come in this order, but nobody knows their suits.
    const castle = [11, 12, 13].flatMap((rank) =>
      shuffled(
        state.castle.filter((card) => card.rank === rank),
        random,
      ),
    )
    return { ...state, hands, tavern, castle, rng: anySeed(random) }
  },
  rate(state) {
    if (state.phase === 'won') return 1
    const beaten =
      defeatedCount({ phase: state.phase, castleCount: state.castle.length }) +
      Math.min(1, state.damage / enemyHealth(state.enemy))
    if (state.phase === 'lost') return (0.3 * beaten) / ENEMIES
    const cards = state.hands.flat()
    const full = maxHand(state.hands.length) * state.hands.length
    return (
      0.25 +
      (0.35 * beaten) / ENEMIES +
      0.25 * handsFilled(state.hands, maxHand(state.hands.length)) +
      0.08 * Math.min(1, sumOf(cards) / (full * 7)) +
      0.07 * Math.min(1, state.tavern.length / 20)
    )
  },
  guess(state, moves, random) {
    if (state.phase === 'suffer') return moves[0]!
    if (state.phase !== 'play') return pick(moves, random)
    const dry = thirst(state.hands, maxHand(state.hands.length))
    // Of a few attacks, the one that does the most.
    const worth = (action: RegicideAction) => {
      if (action.type !== 'attack') return 4
      const cards = state.hands[state.turn]!.filter(({ id }) => action.cardIds.includes(id))
      if (cards[0]?.rank === 0) return 5
      const preview = previewAttack(state, cards)
      const { damage, heal, shield } = preview
      const left = enemyHealth(state.enemy) - state.damage - damage
      return (
        damage +
        0.6 * heal +
        0.8 * dry * drawnBy(preview, state) +
        0.8 * shield +
        (left === 0 ? 25 : left < 0 ? 12 : 0)
      )
    }
    const some = range(1, 4).map(() => pick(moves, random))
    return some.reduce((best, other) => (worth(other) > worth(best) ? other : best))
  },
}
