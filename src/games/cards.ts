import { z } from 'zod'

import { t } from '#/lib/language'

export const SUITS = ['clubs', 'diamonds', 'hearts', 'spades'] as const
export type Suit = (typeof SUITS)[number]

/** Rank 1 is the ace, 11 to 13 are the court cards. A joker has rank 0 and no suit. */
export const cardSchema = z.object({
  id: z.string(),
  rank: z.int().min(0).max(13),
  suit: z.enum(SUITS).nullable(),
})
export type Card = z.infer<typeof cardSchema>

/** Regicide: Inferno has a fifth suit, the stars. Everything that only shows a card knows it too. */
export const FIVE_SUITS = ['stars', 'hearts', 'diamonds', 'clubs', 'spades'] as const
export type AnySuit = (typeof FIVE_SUITS)[number]
export interface AnyCard extends Omit<Card, 'suit'> {
  suit: AnySuit | null
}

const RANK_LABELS: Record<number, [en: string, de: string]> = {
  1: ['A', 'A'],
  11: ['J', 'B'],
  12: ['Q', 'D'],
  13: ['K', 'K'],
}
const RANK_NAMES: Record<number, [en: string, de: string]> = {
  0: ['Joker', 'Joker'],
  1: ['Ace', 'Ass'],
  11: ['Jack', 'Bube'],
  12: ['Queen', 'Dame'],
  13: ['King', 'König'],
}
const SUIT_NAMES: Record<AnySuit, [en: string, de: string]> = {
  clubs: ['Clubs', 'Kreuz'],
  diamonds: ['Diamonds', 'Karo'],
  hearts: ['Hearts', 'Herz'],
  spades: ['Spades', 'Pik'],
  stars: ['Stars', 'Stern'],
}

export const rankLabel = ({ rank }: AnyCard) =>
  rank === 0 ? '' : t(...(RANK_LABELS[rank] ?? [String(rank), String(rank)]))
export const suitName = (suit: AnySuit) => t(...SUIT_NAMES[suit])
export const rankName = (rank: number) => t(...(RANK_NAMES[rank] ?? [String(rank), String(rank)]))
/** "Queen of Hearts" and "Herz-Dame", "7 of Spades" and "Pik 7". */
export const cardName = ({ rank, suit }: AnyCard) =>
  suit
    ? t(
        `${rankName(rank)} of ${suitName(suit)}`,
        `${suitName(suit)}${RANK_NAMES[rank] ? '-' : ' '}${rankName(rank)}`,
      )
    : rankName(0)

export const card = (rank: number, suit: Suit): Card => ({ id: `${suit}-${rank}`, rank, suit })
export const joker = (n = 1): Card => ({ id: `joker-${n}`, rank: 0, suit: null })
export const cardsOf = (ranks: readonly number[], suits: readonly Suit[] = SUITS) =>
  suits.flatMap((suit) => ranks.map((rank) => card(rank, suit)))

export const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** One step of mulberry32. Returns a number in [0, 1) and the next generator state. */
function nextRandom(state: number): [value: number, state: number] {
  const next = (state + 0x6d2b79f5) | 0
  let mixed = Math.imul(next ^ (next >>> 15), 1 | next)
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
  return [((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296, next]
}

export function shuffle<T>(items: readonly T[], rng: number): [items: T[], rng: number] {
  const result = [...items]
  let state = rng
  for (let i = result.length - 1; i > 0; i--) {
    const [value, next] = nextRandom(state)
    state = next
    const j = Math.floor(value * (i + 1))
    const a = result[i]!
    result[i] = result[j]!
    result[j] = a
  }
  return [result, state]
}

/** Takes the top card. An empty deck is made anew from the discard pile. */
export function drawOne(state: { deck: Card[]; discard: Card[]; rng: number }): Card | null {
  if (state.deck.length === 0) {
    ;[state.deck, state.rng] = shuffle(state.discard, state.rng)
    state.discard = []
  }
  return state.deck.shift() ?? null
}

export const newSeed = () => crypto.getRandomValues(new Int32Array(1))[0] ?? 1

/**
 * A deep copy of a game, which is plain data. A computer player copies thousands of tables for each
 * move, and `structuredClone` takes several times as long. Cards never change, so they are shared.
 */
export function copyOf<T>(value: T): T
export function copyOf(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((part) => copyOf(part))
  if (typeof value !== 'object' || value === null || ('suit' in value && 'id' in value))
    return value
  // A flat copy whose nested parts are then replaced is faster than one that is built key by key.
  const copy: Record<string, unknown> = { ...value }
  for (const key in copy) {
    const part = copy[key]
    if (typeof part === 'object' && part !== null) copy[key] = copyOf(part)
  }
  return copy
}

/** Every engine answers a move with a new state, or with the reason it is not allowed. */
export type MoveResult<S> = { ok: true; state: S } | { ok: false; reason: string }
export const refuse = (reason: string) => ({ ok: false, reason }) as const
