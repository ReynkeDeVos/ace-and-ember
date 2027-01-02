import { expect } from 'vitest'

import { shuffle } from '#/games/cards'
import type { DuelRules } from '#/games/duel'

export const reload = (state: unknown): unknown => JSON.parse(JSON.stringify(state))

interface Setup<O> {
  seed: number
  seats: number
  options: O
}

/**
 * Plays random legal moves, checks every state, and proves that it survives a reload. Once a game
 * fails, others look for the same trouble in fewer moves, because a short game shows what is wrong.
 */
export function playOut<S, A, V, O>(
  rules: DuelRules<S, A, V, O>,
  setup: Setup<O>,
  check: (state: S) => void,
) {
  const played: A[] = []
  let end: S | null
  try {
    end = follow(rules, setup, check, 3999, played)
  } catch (error) {
    throw inFewerMoves(rules, check, { error, setup, played })
  }
  if (!end) throw new Error('This game never ends.')
  return end
}

function inFewerMoves<S, A, V, O>(
  rules: DuelRules<S, A, V, O>,
  check: (state: S) => void,
  shortest: { error: unknown; setup: Setup<O>; played: A[] },
) {
  const until = Date.now() + 5000
  for (let seed = 1; shortest.played.length > 0 && Date.now() < until; seed++) {
    const setup = { ...shortest.setup, seed }
    const played: A[] = []
    try {
      follow(rules, setup, check, shortest.played.length - 1, played)
    } catch (error) {
      shortest = { error, setup, played }
    }
  }
  const game = [shortest.setup, ...shortest.played].map((part) => JSON.stringify(part))
  return new Error(`${String(shortest.error)}\n${game.join('\n')}`, { cause: shortest.error })
}

/** Plays at most so many moves. Returns the state at the end, or null if the game goes on. */
function follow<S, A, V, O>(
  rules: DuelRules<S, A, V, O>,
  { seed, seats, options }: Setup<O>,
  check: (state: S) => void,
  most: number,
  played: A[],
) {
  let state = rules.create(seed, seats, options)
  let rng = seed
  for (let i = 0; ; i++) {
    check(state)
    if (i % 7 === 0) {
      expect(rules.stateSchema.parse(reload(state))).toEqual(state)
      for (let seat = 0; seat < seats; seat++) {
        const view = rules.viewFor(state, seat)
        expect(rules.viewSchema.parse(reload(view))).toEqual(view)
      }
    }
    const seat = rules.turnOf(state)
    if (seat === null) {
      const outcomes = Array.from({ length: seats }, (_, s) => rules.outcomeFor(state, s))
      expect(outcomes).not.toContain(null)
      return state
    }
    if (i === most) return null
    const moves = rules.movesOf(state)
    expect(moves.length).toBeGreaterThan(0)
    const [shuffled, next] = shuffle(moves, rng)
    rng = next
    const move = shuffled[0]!
    played.push(move)
    const result = rules.play(state, seat, move)
    if (!result.ok) throw new Error(`${result.reason} ${JSON.stringify(move)}`)
    state = result.state
  }
}

export function mustPlay<S, A, V, O>(rules: DuelRules<S, A, V, O>, start: S, ...actions: A[]): S {
  let state = start
  for (const action of actions) {
    const result = rules.play(state, rules.turnOf(state) ?? 0, action)
    if (!result.ok) throw new Error(`${result.reason} ${JSON.stringify(action)}`)
    state = result.state
  }
  return state
}

/** Every card in a game, wherever it lies. */
export function cardsOn(value: unknown): string[] {
  if (typeof value !== 'object' || !value) return []
  if ('id' in value && 'suit' in value) return [String(value.id)]
  return Object.entries(value).flatMap(([key, part]) => (key === 'events' ? [] : cardsOn(part)))
}

export const ids = (cards: readonly { id: string }[]) => cards.map((card) => card.id)
export function expectComplete(all: string[], size: number) {
  expect(new Set(all).size).toBe(all.length)
  expect(all.length).toBe(size)
}
/** None of these cards may be named in what a player gets to see. */
export function expectSecret(view: unknown, cards: readonly { id: string }[]) {
  const text = JSON.stringify(view)
  // One check for all cards. One for each card would take a tenth of the time of all tests.
  expect(cards.filter(({ id }) => text.includes(`"${id}"`))).toEqual([])
}
