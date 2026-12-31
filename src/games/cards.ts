import { z } from 'zod'

export const SUITS = ['clubs', 'diamonds', 'hearts', 'spades'] as const
export type Suit = (typeof SUITS)[number]

/** Rank 1 is the ace, 11 to 13 are the court cards. A joker has rank 0 and no suit. */
export const cardSchema = z.object({
  id: z.string(),
  rank: z.int().min(0).max(13),
  suit: z.enum(SUITS).nullable(),
})
export type Card = z.infer<typeof cardSchema>

const RANK_LABELS: Record<number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }
const RANK_NAMES: Record<number, string> = {
  0: 'Joker',
  1: 'Ace',
  11: 'Jack',
  12: 'Queen',
  13: 'King',
}
const SUIT_NAMES: Record<Suit, string> = {
  clubs: 'Clubs',
  diamonds: 'Diamonds',
  hearts: 'Hearts',
  spades: 'Spades',
}

export const rankLabel = (card: Card) =>
  card.rank === 0 ? '' : (RANK_LABELS[card.rank] ?? String(card.rank))
export const suitName = (suit: Suit) => SUIT_NAMES[suit]
export const cardName = (card: Card) =>
  card.suit
    ? `${RANK_NAMES[card.rank] ?? card.rank} of ${SUIT_NAMES[card.suit]}`
    : (RANK_NAMES[card.rank] ?? 'Joker')

export const card = (rank: number, suit: Suit): Card => ({ id: `${suit}-${rank}`, rank, suit })
export const joker = (n = 1): Card => ({ id: `joker-${n}`, rank: 0, suit: null })
export const cardsOf = (ranks: readonly number[], suits: readonly Suit[] = SUITS) =>
  suits.flatMap((suit) => ranks.map((rank) => card(rank, suit)))

export const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** One step of mulberry32. Returns a number in [0, 1) and the next generator state. */
function nextRandom(state: number): [value: number, state: number] {
  const next = (state + 0x6d2b79f5) | 0
  let t = Math.imul(next ^ (next >>> 15), 1 | next)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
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
  const copy: Record<string, unknown> = {}
  for (const [key, part] of Object.entries(value)) copy[key] = copyOf(part)
  return copy
}

/** Every engine answers a move with a new state, or with the reason it is not allowed. */
export type MoveResult<S> = { ok: true; state: S } | { ok: false; reason: string }
export const refuse = (reason: string) => ({ ok: false, reason }) as const
