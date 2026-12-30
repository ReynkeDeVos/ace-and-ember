import { expect, test } from 'vitest'

import {
  captureSchema,
  createCapture,
  playCapture,
  type CaptureAction,
  type CaptureState,
} from '#/games/capture'
import { card, joker, range, shuffle, SUITS, type MoveResult } from '#/games/cards'
import {
  createEmissary,
  emissarySchema,
  playEmissary,
  type EmissaryAction,
  type EmissaryState,
} from '#/games/emissary'
import {
  COLS,
  createTreasure,
  found,
  isSkull,
  playTreasure,
  probes,
  reachable,
  scoreOf,
  sidesAfterFill,
  SURFACE,
  treasureSchema,
  tunnelOf,
  type TreasureAction,
  type TreasureState,
} from '#/games/treasure'

import { expectComplete, ids, reload } from './playout'

/** Plays random moves until nothing is possible any more. */
function wander<S extends { phase: string }, A>(
  start: S,
  play: (state: S, action: A) => MoveResult<S>,
  tries: (state: S) => A[],
  check: (state: S) => void,
) {
  let state = start
  let rng = 7
  for (let i = 0; i < 1500 && state.phase === 'playing'; i++) {
    check(state)
    const [actions, next] = shuffle(tries(state), rng)
    rng = next
    let result: MoveResult<S> = { ok: false, reason: '' }
    for (const action of actions) {
      result = play(state, action)
      if (result.ok) break
    }
    // A running game always offers a move.
    if (!result.ok) throw new Error(`${result.reason} ${JSON.stringify(state)}`)
    state = result.state
  }
  return state
}

test('Card Capture: random games keep every card and never get stuck', () => {
  for (let seed = 1; seed <= 60; seed++)
    wander<CaptureState, CaptureAction>(
      createCapture(seed),
      playCapture,
      ({ hand, row, step }) => {
        if (step === 'discard') {
          const [some] = shuffle(ids(hand), seed)
          return range(0, hand.length).map((n) => ({ type: 'draw', cardIds: some.slice(0, n) }))
        }
        const pairs = hand.flatMap((a, i) => hand.slice(i + 1).map((b) => [a.id, b.id]))
        const sets: string[][] = [...pairs, ...hand.map((c) => [c.id])]
        return [
          ...row.flatMap((enemy) =>
            sets.map((cardIds): CaptureAction => ({ type: 'capture', enemyId: enemy.id, cardIds })),
          ),
          ...hand.map((c) => ({ type: 'yield', cardId: c.id }) as const),
        ]
      },
      (s) => {
        expect(captureSchema.parse(reload(s))).toEqual(s)
        expectComplete(
          ids([...s.enemies, ...s.row, ...s.deck, ...s.hand, ...s.discard, ...s.lost]),
          54,
        )
      },
    )
})

const siege = (more: Partial<CaptureState>): CaptureState => ({
  ...createCapture(1),
  row: [card(12, 'hearts'), card(7, 'hearts'), card(8, 'clubs'), card(9, 'spades')],
  hand: [card(3, 'hearts'), card(4, 'hearts'), joker(1), card(2, 'clubs')],
  ...more,
})

const capture = (enemyId: string, ...cardIds: string[]) =>
  playCapture(siege({}), { type: 'capture', enemyId, cardIds })

test('Card Capture: only the same suit counts, a Joker copies the best card of it', () => {
  expect(capture('hearts-7', 'hearts-3', 'hearts-4').ok).toBe(true)
  expect(capture('hearts-7', 'hearts-4', 'clubs-2').ok).toBe(false)
  // The Joker counts four, although the four stays in the hand.
  expect(capture('hearts-7', 'hearts-3', 'joker-1').ok).toBe(true)
  expect(capture('spades-9', 'joker-1').ok).toBe(false)
})

test('Card Capture: a royal at the front must not be yielded, two cards send it away', () => {
  const lost = playCapture(siege({}), { type: 'yield', cardId: 'clubs-2' })
  expect(lost.ok && lost.state.phase).toBe('lost')
  const away = playCapture(siege({}), {
    type: 'sacrifice',
    enemyId: 'hearts-12',
    cardIds: ['clubs-2', 'hearts-3'],
  })
  if (!away.ok) throw new Error(away.reason)
  expect(away.state.enemies.at(-1)?.id).toBe('hearts-12')
  expect(ids(away.state.lost)).toEqual(['hearts-3', 'clubs-2'])
})

test('The Emissary: random journeys keep every card and never get stuck', () => {
  for (let seed = 1; seed <= 150; seed++)
    wander<EmissaryState, EmissaryAction>(
      createEmissary(seed),
      playEmissary,
      (s) => [
        ...range(0, 7).map((place) => ({ type: 'visit', place }) as const),
        { type: 'listen' },
        ...s.hand.map((c) => ({ type: 'answer', cardId: c.id }) as const),
        ...s.hand.flatMap((a, i) =>
          s.hand
            .slice(i + 1)
            .map((b): EmissaryAction => ({ type: 'discard', cardIds: [a.id, b.id] })),
        ),
        { type: 'discard', cardIds: s.hand.slice(0, 2).map((c) => c.id) },
        ...SUITS.map((suit) => ({ type: 'help', from: { suit }, swapWith: seed % 8 }) as const),
        ...s.won.map((place) => ({ type: 'help', from: { place }, swapWith: seed % 8 }) as const),
      ],
      (s) => {
        expect(emissarySchema.parse(reload(s))).toEqual(s)
        const topic = s.topic ? [s.topic] : []
        expectComplete(ids([...s.hand, ...s.deck, ...s.discard, ...s.scored, ...topic]), 32)
      },
    )
})

test('The Emissary: the suit of the ruler is trump, and the exact number of wins decides', () => {
  const rulers = [card(12, 'hearts'), ...createEmissary(1).rulers.slice(1)]
  const start: EmissaryState = {
    ...createEmissary(1),
    rulers,
    at: 0,
    hand: [card(2, 'hearts')],
    topic: card(8, 'clubs'),
  }
  const won = playEmissary(start, { type: 'answer', cardId: 'hearts-2' })
  expect(won.ok && won.state).toMatchObject({ won: [0], at: null })
  const none = playEmissary(
    { ...start, hand: [card(2, 'spades')] },
    {
      type: 'answer',
      cardId: 'spades-2',
    },
  )
  expect(none.ok && none.state.phase).toBe('lost')
  const wrong = playEmissary(
    { ...start, hand: [card(2, 'hearts'), card(3, 'clubs')] },
    {
      type: 'answer',
      cardId: 'hearts-2',
    },
  )
  expect(wrong.ok).toBe(false)
})

const digs = (s: TreasureState): TreasureAction[] => [
  ...[...reachable(s)].flatMap((cell): TreasureAction[] => [
    { type: 'clear', cell },
    { type: 'dig', cell },
  ]),
  ...probes(s).map(({ from, direction }) => ({ type: 'probe', from, direction }) as const),
  { type: 'trade', cardIds: s.diamonds.map((c) => c.id) },
]

test('Treasure, in Spades: random digs keep every card and never get stuck', () => {
  let wins = 0
  for (let seed = 1; seed <= 200; seed++) {
    const end = wander(createTreasure(seed, seed % 2 === 0), playTreasure, digs, (s) => {
      expect(treasureSchema.parse(reload(s))).toEqual(s)
      const cards = s.grid.flatMap((place) => (place ? [place.card] : []))
      const skull = s.skull === 'cleared' ? 1 : 0
      const all = [...cards, ...s.clubs, ...s.hearts, ...s.diamonds, ...s.traded]
      expectComplete(ids(all), 40 - skull)
    })
    if (end.phase === 'won') wins += 1
    if (end.phase === 'won') expect(end.skull).not.toBe('buried')
  }
  expect(wins).toBeLessThan(200)
})

test('Treasure, in Spades: the skull lies deep and has to be cleared', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = createTreasure(seed, true)
    expect(s.grid.findIndex((place) => place && isSkull(s, place.card))).toBeGreaterThan(9)
  }
  // Everything is found except the skull, which lies right below the surface.
  const base = createTreasure(1, true)
  const diamonds = range(1, 13).map((rank) => card(rank, 'diamonds'))
  const grid = base.grid.map((_, i) =>
    i === 0 ? { card: card(11, 'hearts'), open: true } : { card: card(2, 'clubs'), open: true },
  )
  const s: TreasureState = { ...base, grid, diamonds, at: SURFACE }
  expect(found(s)).toBe(13)
  const other = playTreasure(s, { type: 'clear', cell: 1 })
  expect(other.ok && other.state.phase).toBe('playing')
  const done = playTreasure(s, { type: 'clear', cell: 0 })
  expect(done.ok && done.state.phase).toBe('won')
  expect(done.ok && scoreOf(done.state)).toBe(100 + 85 + 24)
})

test('Treasure, in Spades: a trap goes off with two gaps, a fill can cut the tunnel', () => {
  const base = createTreasure(1)
  const soil = { card: card(2, 'clubs'), open: true }
  const grid = base.grid.map((): TreasureState['grid'][number] => soil)
  grid[COLS + 1] = { card: joker(1), open: true }
  grid[1] = null
  const s: TreasureState = { ...base, grid, at: 1 }
  const left = playTreasure(s, { type: 'clear', cell: 0 })
  if (!left.ok) throw new Error(left.reason)
  expect(left.state.phase).toBe('playing')
  const boom = playTreasure(left.state, { type: 'clear', cell: COLS })
  expect(boom.ok && boom.state).toMatchObject({ phase: 'lost', end: 'blast', trap: COLS + 1 })

  const shaft = base.grid.map((): TreasureState['grid'][number] => soil)
  shaft[0] = shaft[COLS] = shaft[2 * COLS] = null
  const deep: TreasureState = { ...base, grid: shaft, at: 0, clubs: [card(3, 'clubs')] }
  expect(sidesAfterFill(deep, COLS)).toEqual([0, 2 * COLS])
  const cut = playTreasure(deep, { type: 'fill', cell: COLS, stay: 2 * COLS })
  if (!cut.ok) throw new Error(cut.reason)
  expect(tunnelOf(cut.state.grid, cut.state.at).has(SURFACE)).toBe(false)
})
