import { z } from 'zod'

import {
  cardSchema,
  cardsOf,
  range,
  refuse,
  shuffle,
  type Card,
  type MoveResult,
  type Suit,
} from './cards'

export const KINGDOMS = 8

export const emissarySchema = z.object({
  v: z.literal(1),
  rng: z.int(),
  /** From left to right. The first ruler wants one win, the last one eight. */
  rulers: z.array(cardSchema).length(KINGDOMS),
  /** The places of the kingdoms that support you. */
  won: z.array(z.int()),
  /** Rulers whose help is spent for good, by place. */
  spent: z.array(z.int()),
  /** Advisors that are tired until the next kingdom. */
  tired: z.array(z.enum(['clubs', 'diamonds', 'hearts', 'spades'])),
  /** The kingdom you are visiting, or null while you choose one. */
  at: z.int().nullable(),
  hand: z.array(cardSchema),
  deck: z.array(cardSchema),
  discard: z.array(cardSchema),
  /** The answers that won a debate here. */
  scored: z.array(cardSchema),
  /** What the ruler talks about right now. */
  topic: cardSchema.nullable(),
  last: z.object({ topic: cardSchema, answer: cardSchema, won: z.boolean() }).nullable(),
  /** Diamonds help: two cards have to go. */
  discarding: z.boolean(),
  phase: z.enum(['playing', 'won', 'lost']),
})
export type EmissaryState = z.infer<typeof emissarySchema>

/** Who helps: one of the four advisors, or the ruler of a kingdom that supports you. */
export type Helper = { suit: Suit } | { place: number }

export type EmissaryAction =
  | { type: 'visit'; place: number }
  /** The ruler opens the next debate. */
  | { type: 'listen' }
  | { type: 'answer'; cardId: string }
  | { type: 'help'; from: Helper; swapWith?: number }
  | { type: 'discard'; cardIds: string[] }

export const goalOf = (place: number) => place + 1
export const trumpOf = (state: EmissaryState): Suit | null =>
  state.at === null ? null : (state.rulers[state.at]?.suit ?? null)
export const isPlayable = (state: EmissaryState, card: Card) =>
  !state.topic ||
  card.suit === state.topic.suit ||
  !state.hand.some((other) => other.suit === state.topic?.suit)
/** Would this answer win the debate? */
export const wins = (topic: Card, answer: Card, trump: Suit | null) =>
  answer.suit === topic.suit
    ? answer.rank > topic.rank
    : answer.suit === trump && topic.suit !== trump

export const scoreOf = (state: EmissaryState) => state.won.length * 2 - state.spent.length

export function createEmissary(seed: number): EmissaryState {
  const [rulers, next] = shuffle(cardsOf([12, 13]), seed)
  const [deck, rng] = shuffle(cardsOf(range(1, 8)), next)
  return {
    v: 1,
    rng,
    rulers,
    won: [],
    spent: [],
    tired: [],
    at: null,
    hand: deck.slice(0, 8),
    deck: deck.slice(8),
    discard: [],
    scored: [],
    topic: null,
    last: null,
    discarding: false,
    phase: 'playing',
  }
}

function drawOne(state: EmissaryState): Card | null {
  if (state.deck.length === 0) {
    ;[state.deck, state.rng] = shuffle(state.discard, state.rng)
    state.discard = []
  }
  return state.deck.shift() ?? null
}

function drawToHand(state: EmissaryState, count: number) {
  for (let i = 0; i < count; i++) {
    const card = drawOne(state)
    if (card) state.hand.push(card)
  }
}

/** With an empty hand the ruler decides. */
function closeKingdom(state: EmissaryState) {
  if (state.hand.length > 0 || state.at === null || state.discarding) return
  if (state.scored.length !== goalOf(state.at)) {
    state.phase = 'lost'
    return
  }
  state.won.push(state.at)
  if (state.won.length === KINGDOMS) {
    state.phase = 'won'
    return
  }
  const [deck, rng] = shuffle([...state.deck, ...state.discard, ...state.scored], state.rng)
  Object.assign(state, {
    rng,
    deck: deck.slice(8),
    hand: deck.slice(0, 8),
    discard: [],
    scored: [],
    tired: [],
    at: null,
    last: null,
  })
}

/** Why nobody can help right now, or null. */
export function helpBlocked(state: EmissaryState): string | null {
  if (state.at === null) return 'Choose a kingdom first.'
  if (state.topic) return 'Help only comes between two debates.'
  if (state.discarding) return 'Finish the trade first.'
  return null
}

export function playEmissary(
  current: EmissaryState,
  action: EmissaryAction,
): MoveResult<EmissaryState> {
  if (current.phase !== 'playing') return refuse('This journey is over.')
  const state = structuredClone(current)

  switch (action.type) {
    case 'visit': {
      if (state.at !== null) return refuse('You are already at a court.')
      if (!state.rulers[action.place] || state.won.includes(action.place))
        return refuse('You have already been there.')
      state.at = action.place
      break
    }
    case 'listen': {
      if (state.at === null) return refuse('Choose a kingdom first.')
      if (state.topic) return refuse('Answer the ruler first.')
      if (state.discarding) return refuse('Finish the trade first.')
      state.topic = drawOne(state)
      // Every other card is in your hand or won, so this court cannot be finished any more.
      if (!state.topic) state.phase = 'lost'
      break
    }
    case 'answer': {
      const { topic } = state
      const card = state.hand.find(({ id }) => id === action.cardId)
      if (!topic) return refuse('Listen to the ruler first.')
      if (!card) return refuse('You do not hold that card.')
      if (!isPlayable(state, card)) return refuse('You have to answer with the same suit.')
      const won = wins(topic, card, trumpOf(state))
      state.hand = state.hand.filter((other) => other !== card)
      state.discard.push(topic)
      if (won) state.scored.push(card)
      else state.discard.push(card)
      state.last = { topic, answer: card, won }
      state.topic = null
      break
    }
    case 'discard': {
      const cards = state.hand.filter((card) => action.cardIds.includes(card.id))
      if (!state.discarding) return refuse('There is nothing to trade.')
      if (cards.length !== Math.min(2, state.hand.length) || cards.length !== action.cardIds.length)
        return refuse('Choose exactly two cards.')
      state.hand = state.hand.filter((card) => !cards.includes(card))
      state.discard.push(...cards)
      state.discarding = false
      break
    }
    case 'help': {
      const blocked = helpBlocked(state)
      if (blocked || state.at === null) return refuse(blocked ?? '')
      const { from } = action
      const suit = 'suit' in from ? from.suit : state.rulers[from.place]?.suit
      if (!suit) return refuse('Nobody is there.')
      if ('suit' in from) {
        if (state.tired.includes(suit)) return refuse('This advisor has already helped here.')
        state.tired.push(suit)
      } else {
        if (!state.won.includes(from.place) || state.spent.includes(from.place))
          return refuse('This ruler cannot help you.')
        state.spent.push(from.place)
      }
      const trump = trumpOf(state)
      if (suit === 'hearts') {
        state.discard.push(...state.hand.filter((card) => card.suit === trump))
        state.hand = state.hand.filter((card) => card.suit !== trump)
      }
      if (suit === 'clubs')
        drawToHand(state, state.hand.filter((card) => card.suit === 'clubs').length)
      if (suit === 'diamonds') {
        drawToHand(state, 2)
        state.discarding = true
      }
      if (suit === 'spades') {
        const other = action.swapWith
        if (other === undefined || other === state.at || state.won.includes(other))
          return refuse('Choose a ruler you have not visited yet.')
        const ruler = state.rulers[other]
        if (!ruler) return refuse('Nobody is there.')
        state.rulers[other] = state.rulers[state.at]!
        state.rulers[state.at] = ruler
      }
      break
    }
  }
  closeKingdom(state)
  return { ok: true, state }
}
