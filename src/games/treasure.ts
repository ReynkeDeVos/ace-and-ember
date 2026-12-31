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

export const ROWS = 8
export const COLS = 5
const CELLS = ROWS * COLS
export const SPADES = 13
export const DIAMONDS = 13
/** The meadow above the first row. Every open place of that row is connected through it. */
export const SURFACE = -1

export const treasureSchema = z.object({
  v: z.literal(1),
  /** Row by row from the top. Null is a cleared place. */
  grid: z.array(z.object({ card: cardSchema, open: z.boolean() }).nullable()).length(CELLS),
  /** Where you are. You move freely through connected cleared places. */
  at: z
    .int()
    .min(SURFACE)
    .max(CELLS - 1),
  spades: z.int().min(0).max(SPADES),
  clubs: z.array(cardSchema),
  hearts: z.array(cardSchema),
  diamonds: z.array(cardSchema),
  /** The harder game: the Jack of Hearts has to be cleared as well before you leave. */
  skull: z.enum(['none', 'buried', 'cleared']),
  /** Diamonds that were traded for spades. They still count as found. */
  traded: z.array(cardSchema),
  phase: z.enum(['playing', 'won', 'lost']),
  /** What ended a lost game. */
  end: z.enum(['dug', 'blast', 'rock', 'stuck']).nullable(),
  /** The trap that went off. */
  trap: z.int().nullable(),
})
export type TreasureState = z.infer<typeof treasureSchema>

export type Direction = 'up' | 'down' | 'left' | 'right'
export type TreasureAction =
  /** Turns over a closed card beside the tunnel. */
  | { type: 'dig'; cell: number }
  /** Takes an open card out of the ground. */
  | { type: 'clear'; cell: number }
  | { type: 'probe'; from: number; direction: Direction }
  /** `stay` is the side you choose when the tunnel is cut in two. */
  | { type: 'fill'; cell: number; stay?: number }
  | { type: 'trade'; cardIds: string[] }

const rowOf = (cell: number) => Math.floor(cell / COLS)
const STEP: Record<Direction, [row: number, col: number]> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
}
const DIRECTIONS = ['up', 'down', 'left', 'right'] as const

/** The next place in a direction, or null at the edge. Up from the first row is the surface. */
function step(cell: number, direction: Direction, col = 0): number | null {
  if (cell === SURFACE) return direction === 'down' ? col : null
  const [dr, dc] = STEP[direction]
  const row = rowOf(cell) + dr
  const next = (cell % COLS) + dc
  if (next < 0 || next >= COLS || row >= ROWS) return null
  return row < 0 ? SURFACE : row * COLS + next
}
export function neighbours(cell: number): number[] {
  if (cell === SURFACE) return range(0, COLS - 1)
  return DIRECTIONS.map((d) => step(cell, d)).filter((c) => c !== null)
}

/** Every cleared place that can be reached from here. */
export function tunnelOf(grid: TreasureState['grid'], from: number): Set<number> {
  const seen = new Set([from])
  for (const cell of seen)
    for (const next of neighbours(cell)) if (next === SURFACE || !grid[next]) seen.add(next)
  return seen
}

/** The cards you can touch from your tunnel. */
export function reachable(state: TreasureState): Set<number> {
  const tunnel = tunnelOf(state.grid, state.at)
  return new Set([...tunnel].flatMap(neighbours).filter((c) => c !== SURFACE && !tunnel.has(c)))
}

export const pointsOf = (card: Card) => (card.rank >= 10 ? 10 : 5)
export const worth = (cards: readonly Card[]) => cards.reduce((sum, c) => sum + pointsOf(c), 0)
export const found = (state: TreasureState) => state.diamonds.length + state.traded.length
export const scoreOf = (state: TreasureState) =>
  (state.phase === 'won' ? 100 : 0) +
  worth(state.diamonds) +
  2 * state.spades -
  15 * (DIAMONDS - found(state))

/** Cleared places beside a card. Two of them set off an open trap. */
export const gapsBeside = (grid: TreasureState['grid'], cell: number) =>
  neighbours(cell).filter((next) => next !== SURFACE && !grid[next])

/** The Captain's Skull. */
export const isSkull = ({ skull }: Pick<TreasureState, 'skull'>, card: Card) =>
  skull !== 'none' && card.suit === 'hearts' && card.rank === 11

export function createTreasure(seed: number, withSkull = false): TreasureState {
  // One club stays out of the ground.
  const [clubs, a] = shuffle(cardsOf(range(1, 13), ['clubs']), seed)
  const [mixed, b] = shuffle([...clubs.slice(1), ...cardsOf(range(1, 13), ['hearts'])], a)
  const skull = mixed.filter((card) => isSkull({ skull: withSkull ? 'buried' : 'none' }, card))
  const plain = mixed.filter((card) => !skull.includes(card))
  const buried = [...plain.slice(2 * COLS), ...skull, ...cardsOf(range(1, 13), ['diamonds'])]
  const [traps, c] = shuffle([joker(1), joker(2)], b)
  // The traps go anywhere from the third row down, except into the two lowest corners.
  const deep = range(2 * COLS, CELLS - 1)
  const [spots, d] = shuffle(
    deep.filter((cell) => cell !== CELLS - 1 && cell !== CELLS - COLS),
    c,
  )
  const [rest] = shuffle(buried, d)
  const grid = range(0, CELLS - 1).map((cell) => {
    const card =
      cell < 2 * COLS
        ? plain[cell]
        : cell === spots[0]
          ? traps[0]
          : cell === spots[1]
            ? traps[1]
            : rest.shift()
    return { card: card!, open: cell < COLS }
  })
  return {
    v: 1,
    grid,
    at: SURFACE,
    spades: SPADES,
    skull: withSkull ? 'buried' : 'none',
    clubs: [],
    hearts: [],
    diamonds: [],
    traded: [],
    phase: 'playing',
    end: null,
    trap: null,
  }
}

/** The next two cards in a straight line from a cleared place of your tunnel. */
export function probeLine(state: TreasureState, from: number, direction: Direction, col = 0) {
  const line: number[] = []
  let cell = step(from, direction, col)
  while (cell !== null && cell !== SURFACE && state.grid[cell] && line.length < 2) {
    line.push(cell)
    cell = step(cell, direction)
  }
  return line
}
/** All probes that would show something new, by the first card they pass. */
export function probes(state: TreasureState) {
  const tunnel = tunnelOf(state.grid, state.at)
  return [...tunnel].flatMap((from) =>
    DIRECTIONS.flatMap((direction) =>
      (from === SURFACE ? range(0, COLS - 1) : [0]).flatMap((col) => {
        // From the surface every column is its own line. The place below stands for it.
        const cells = probeLine(state, from, direction, col)
        return cells.some((cell) => !state.grid[cell]?.open)
          ? [{ from: from === SURFACE ? SURFACE - col : from, direction, cells }]
          : []
      }),
    ),
  )
}

/** The parts of the tunnel that a filled place would leave, each named by one of its cells. */
export function sidesAfterFill(state: TreasureState, cell: number): number[] {
  const grid = state.grid.with(cell, { card: joker(0), open: true })
  const sides: number[] = []
  const seen = new Set<number>()
  for (const next of neighbours(cell)) {
    if ((next !== SURFACE && grid[next]) || seen.has(next)) continue
    sides.push(next)
    for (const c of tunnelOf(grid, next)) seen.add(c)
  }
  return sides
}

const canAct = (state: TreasureState) =>
  [...reachable(state)].some((cell) => {
    const place = state.grid[cell]
    if (!place?.open) return true
    if (place.card.suit === 'hearts') return state.spades > 0
    return place.card.suit !== null
  }) ||
  (state.spades > 0 && probes(state).length > 0) ||
  (state.spades < SPADES && worth(state.diamonds) >= 15)

/** Traps, victory and dead ends. */
function settle(state: TreasureState): MoveResult<TreasureState> {
  const trap = state.grid.findIndex(
    (place, cell) => place?.open && !place.card.suit && gapsBeside(state.grid, cell).length > 1,
  )
  if (trap !== -1) return { ok: true, state: { ...state, phase: 'lost', end: 'blast', trap } }
  if (
    found(state) === DIAMONDS &&
    state.skull !== 'buried' &&
    tunnelOf(state.grid, state.at).has(SURFACE)
  )
    return { ok: true, state: { ...state, phase: 'won' } }
  if (!canAct(state)) return { ok: true, state: { ...state, phase: 'lost', end: 'stuck' } }
  return { ok: true, state }
}

export function playTreasure(
  current: TreasureState,
  action: TreasureAction,
): MoveResult<TreasureState> {
  if (current.phase !== 'playing') return refuse('This dig is over.')
  const state = structuredClone(current)

  switch (action.type) {
    case 'dig': {
      const place = state.grid[action.cell]
      if (!place || !reachable(state).has(action.cell)) return refuse('You cannot reach that card.')
      if (place.open) return refuse('This card is already open.')
      place.open = true
      if (!place.card.suit)
        return { ok: true, state: { ...state, phase: 'lost', end: 'dug', trap: action.cell } }
      if (place.card.suit === 'hearts') {
        if (state.spades === 0) return { ok: true, state: { ...state, phase: 'lost', end: 'rock' } }
        state.spades -= 1
      }
      return settle(state)
    }
    case 'clear': {
      const place = state.grid[action.cell]
      if (!place || !reachable(state).has(action.cell)) return refuse('You cannot reach that card.')
      if (!place.open) return refuse('Turn the card over first.')
      const { suit } = place.card
      if (!suit) return refuse('A trap can never be cleared.')
      if (suit === 'hearts') {
        if (state.spades === 0) return refuse('Clearing a rock costs a spade.')
        state.spades -= 1
        // The skull comes with you and never fills a hole.
        if (isSkull(state, place.card)) state.skull = 'cleared'
        else state.hearts.push(place.card)
      } else if (suit === 'diamonds') state.diamonds.push(place.card)
      else state.clubs.push(place.card)
      state.grid[action.cell] = null
      state.at = action.cell
      return settle(state)
    }
    case 'probe': {
      if (state.spades === 0) return refuse('A probe costs a spade.')
      const probe = probes(state).find(
        ({ from, direction }) => from === action.from && direction === action.direction,
      )
      if (!probe) return refuse('There is nothing new to see in that direction.')
      state.spades -= 1
      for (const cell of probe.cells) state.grid[cell]!.open = true
      return settle(state)
    }
    case 'fill': {
      if (state.spades === 0) return refuse('Filling a place costs a spade.')
      if (action.cell === SURFACE || state.grid[action.cell])
        return refuse('Choose a cleared place.')
      if (!tunnelOf(state.grid, state.at).has(action.cell))
        return refuse('You can only fill a cleared place of your tunnel.')
      const card = state.clubs.pop() ?? state.hearts.pop()
      if (!card) return refuse('You have no soil or rock to fill it with.')
      const sides = sidesAfterFill(state, action.cell)
      const stay = action.stay ?? sides[0]
      if (stay === undefined || !sides.includes(stay)) return refuse('Choose the side you stay on.')
      state.spades -= 1
      state.grid[action.cell] = { card, open: true }
      state.at = stay
      return settle(state)
    }
    case 'trade': {
      const cards = state.diamonds.filter((card) => action.cardIds.includes(card.id))
      if (cards.length !== action.cardIds.length || worth(cards) < 15)
        return refuse('A spade costs diamonds worth 15 points or more.')
      if (state.spades === SPADES) return refuse('You still have all your spades.')
      state.diamonds = state.diamonds.filter((card) => !cards.includes(card))
      state.traded.push(...cards)
      state.spades += 1
      return settle(state)
    }
  }
}
