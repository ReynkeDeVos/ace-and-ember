import { z } from 'zod'

import {
  cardSchema,
  cardsOf,
  joker,
  range,
  refuse,
  shuffle,
  type Card,
  type MoveResult,
} from './cards'

export const HAND = 4
export const ROW = 4
export const ROYALS = 16

export const captureSchema = z.object({
  v: z.literal(1),
  rng: z.int(),
  /** Index 0 is the top of each deck. */
  enemies: z.array(cardSchema),
  /** Index 0 is the front, where the enemy takes its card. New enemies join at the end. */
  row: z.array(cardSchema),
  deck: z.array(cardSchema),
  hand: z.array(cardSchema),
  discard: z.array(cardSchema),
  /** Out of the game. */
  lost: z.array(cardSchema),
  step: z.enum(['discard', 'act']),
  round: z.int(),
  phase: z.enum(['playing', 'won', 'lost']),
})
export type CaptureState = z.infer<typeof captureSchema>

export type CaptureAction =
  /** Throws the cards away and refills the hand to four. */
  | { type: 'draw'; cardIds: string[] }
  | { type: 'capture'; enemyId: string; cardIds: string[] }
  /** The front enemy takes one card with it. */
  | { type: 'yield'; cardId: string }
  /** Two cards send any enemy back under its deck. */
  | { type: 'sacrifice'; enemyId: string; cardIds: string[] }

export const isJoker = (card: Card) => card.rank === 0
/** Aces and court cards. Losing one of them loses the game. */
export const isRoyal = (card: Card) => card.rank === 1 || card.rank > 10
export const valueOf = (card: Card) => (card.rank === 1 ? 14 : card.rank)

/** A Joker copies the best card of the enemy's suit that is in the hand. */
export const jokerValue = (hand: readonly Card[], enemy: Card) =>
  Math.max(0, ...hand.filter((card) => card.suit === enemy.suit).map(valueOf))

export const strengthAgainst = (hand: readonly Card[], cards: readonly Card[], enemy: Card) =>
  cards.reduce((sum, card) => sum + (isJoker(card) ? jokerValue(hand, enemy) : valueOf(card)), 0)

/** Why these cards cannot capture the enemy, or null when they can. */
export function captureBlocked(
  hand: readonly Card[],
  cards: readonly Card[],
  enemy: Card,
): string | null {
  if (cards.length === 0) return 'Choose the cards you want to spend.'
  if (cards.some((card) => !isJoker(card) && card.suit !== enemy.suit))
    return 'Only cards of its own suit can capture an enemy.'
  if (cards.some(isJoker) && jokerValue(hand, enemy) === 0)
    return 'A Joker needs a card of that suit in your hand to copy.'
  const strength = strengthAgainst(hand, cards, enemy)
  return strength < valueOf(enemy) ? `${strength} is not enough, you need ${valueOf(enemy)}.` : null
}

export const royalsWon = ({ deck, hand, discard }: CaptureState) =>
  [...deck, ...hand, ...discard].filter(isRoyal).length

export function createCapture(seed: number): CaptureState {
  const [deck, rng] = shuffle([...cardsOf([2, 3, 4]), joker(1), joker(2)], seed)
  const [pile, next] = shuffle(cardsOf([1, ...range(5, 13)]), rng)
  const opening = pile.slice(0, ROW)
  const state: CaptureState = {
    v: 1,
    rng: next,
    enemies: [...pile.slice(ROW), ...opening.filter(isRoyal)],
    row: opening.filter((card) => !isRoyal(card)),
    deck,
    hand: [],
    discard: [],
    lost: [],
    step: 'discard',
    round: 1,
    phase: 'playing',
  }
  advance(state)
  draw(state)
  // Nothing can be thrown away from an empty hand, so the first round starts with four cards.
  state.step = 'act'
  return state
}

/** The enemies step up and new ones join. */
function advance(state: CaptureState) {
  while (state.row.length < ROW) {
    const enemy = state.enemies.shift()
    if (!enemy) return
    state.row.push(enemy)
  }
}

function draw(state: CaptureState) {
  while (state.hand.length < HAND) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return
      ;[state.deck, state.rng] = shuffle(state.discard, state.rng)
      state.discard = []
    }
    state.hand.push(state.deck.shift()!)
  }
}

function take(state: CaptureState, cardIds: readonly string[]): Card[] | null {
  const cards = state.hand.filter((card) => cardIds.includes(card.id))
  if (cards.length !== new Set(cardIds).size || cards.length !== cardIds.length) return null
  state.hand = state.hand.filter((card) => !cards.includes(card))
  return cards
}

export function playCapture(
  current: CaptureState,
  action: CaptureAction,
): MoveResult<CaptureState> {
  if (current.phase !== 'playing') return refuse('This game is over.')
  const state = structuredClone(current)

  if (action.type === 'draw') {
    if (state.step !== 'discard') return refuse('You have already drawn your cards.')
    const cards = take(state, action.cardIds)
    if (!cards) return refuse('You do not hold those cards.')
    state.discard.push(...cards)
    draw(state)
    state.step = 'act'
    if (state.hand.length === 0) state.phase = 'lost'
    return { ok: true, state }
  }

  if (state.step !== 'act') return refuse('Throw cards away or draw first.')
  switch (action.type) {
    case 'capture': {
      const enemy = state.row.find((card) => card.id === action.enemyId)
      if (!enemy) return refuse('That enemy is not in the row.')
      const cards = take(state, action.cardIds)
      if (!cards) return refuse('You do not hold those cards.')
      const blocked = captureBlocked(current.hand, cards, enemy)
      if (blocked) return refuse(blocked)
      state.row = state.row.filter((card) => card !== enemy)
      state.discard.push(...cards, enemy)
      break
    }
    case 'yield': {
      const enemy = state.row.shift()
      const cards = take(state, [action.cardId])
      if (!cards || !enemy) return refuse('You do not hold that card.')
      state.lost.push(enemy, ...cards)
      if ([enemy, ...cards].some(isRoyal)) state.phase = 'lost'
      break
    }
    case 'sacrifice': {
      const enemy = state.row.find((card) => card.id === action.enemyId)
      if (!enemy) return refuse('That enemy is not in the row.')
      const cards = take(state, action.cardIds)
      if (cards?.length !== 2) return refuse('A sacrifice takes exactly two cards.')
      if (cards.some(isRoyal)) return refuse('A royal or an ace can never be sacrificed.')
      state.row = state.row.filter((card) => card !== enemy)
      state.enemies.push(enemy)
      state.lost.push(...cards)
      break
    }
  }
  if (state.phase === 'lost') return { ok: true, state }
  if (royalsWon(state) === ROYALS && state.row.length + state.enemies.length === 0)
    return { ok: true, state: { ...state, phase: 'won' } }
  advance(state)
  state.round += 1
  state.step = 'discard'
  if (state.hand.length + state.deck.length + state.discard.length === 0) state.phase = 'lost'
  return { ok: true, state }
}
