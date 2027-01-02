import { z } from 'zod'

import { t } from '#/lib/language'

import {
  copyOf,
  cardSchema,
  range,
  refuse,
  shuffle,
  SUITS,
  type Card,
  type MoveResult,
} from './cards'
import { outcome, type DuelRules } from './duel'

/** Two players play until one of them has this many points. */
export const TARGET = 16

export const collapsiOptionsSchema = z.object({
  /** Four by four for two players, or six by six. More than two always need the big one. */
  board: z.enum(['small', 'big']),
  /** After each move the row or column of the pawn slides by one. */
  shift: z.boolean(),
  /** Everyone chooses a card to start on. */
  choice: z.boolean(),
  /** Several rounds with points, or a single one. */
  match: z.boolean(),
})
export type CollapsiOptions = z.infer<typeof collapsiOptionsSchema>
export const SIMPLE: CollapsiOptions = { board: 'small', shift: false, choice: false, match: false }

export const DIRECTIONS = ['up', 'right', 'down', 'left'] as const
export type Direction = (typeof DIRECTIONS)[number]
const STEP: Record<Direction, [row: number, col: number]> = {
  up: [-1, 0],
  right: [0, 1],
  down: [1, 0],
  left: [0, -1],
}

const tileSchema = z.object({
  card: cardSchema,
  row: z.int(),
  col: z.int(),
  /** Collapsed. Nobody can enter or pass it any more. */
  down: z.boolean(),
})
export type Tile = z.infer<typeof tileSchema>

const base = {
  v: z.literal(1),
  options: collapsiOptionsSchema,
  seats: z.int().min(2).max(4),
  tiles: z.array(tileSchema),
  /** The tile below each pawn. Null before the start and after it is out. */
  pawns: z.array(z.int().nullable()),
  /** Who could not move, first to last. */
  out: z.array(z.int()),
  /** How many of them fell with the last move. Tables from before this was counted say one. */
  fell: z.int().default(1),
  /** Who began this round. */
  first: z.int(),
  turn: z.int(),
  step: z.enum(['start', 'move', 'scored']),
  round: z.int(),
  scores: z.array(z.int()),
  /** Points of the last round. */
  gained: z.array(z.int()),
  /** Who has seen the result of the round. */
  ready: z.array(z.boolean()),
  /** The way of the last pawn that moved, from its first tile to its last. */
  path: z.object({ seat: z.int(), tiles: z.array(z.int()) }).nullable(),
  phase: z.enum(['playing', 'over']),
  winner: z.int().nullable(),
}
export const collapsiSchema = z.object({ ...base, rng: z.int() })
export type CollapsiState = z.infer<typeof collapsiSchema>
export const collapsiViewSchema = z.object({ ...base, me: z.int() })
export type CollapsiView = z.infer<typeof collapsiViewSchema>

export const collapsiActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start'), tile: z.int() }),
  z.object({
    type: z.literal('move'),
    tile: z.int(),
    /** Where the row or column slides. Only on a shifting board. */
    shift: z.enum(DIRECTIONS).nullable(),
  }),
  z.object({ type: z.literal('next') }),
])
export type CollapsiAction = z.infer<typeof collapsiActionSchema>

const isJack = (tile: Tile) => tile.card.rank === 11
export const stepsOf = (tile: Tile) => (isJack(tile) ? 1 : tile.card.rank)

/** The next tile in a direction. Beyond the edge it goes on at the other end, but never over a gap. */
export function nextTile(
  tiles: readonly Tile[],
  from: number,
  direction: Direction,
): number | null {
  const start = tiles[from]!
  const [dr, dc] = STEP[direction]
  let ahead = false
  let end = from
  let most = 0
  for (const [i, tile] of tiles.entries()) {
    if (dr === 0 ? tile.row !== start.row : tile.col !== start.col) continue
    const distance = dr === 0 ? (tile.col - start.col) * dc : (tile.row - start.row) * dr
    if (distance === 1) return i
    if (distance > 1) ahead = true
    if (distance < most) {
      most = distance
      end = i
    }
  }
  return ahead || end === from ? null : end
}

/** Every tile the pawn can reach with exactly its number of steps, with one way to get there. */
export function reach(
  { tiles, pawns }: Pick<CollapsiState, 'tiles' | 'pawns'>,
  seat: number,
): Map<number, number[]> {
  const found = new Map<number, number[]>()
  const start = pawns[seat]
  if (start === null || start === undefined) return found
  const steps = stepsOf(tiles[start]!)
  const walk = (path: number[]) => {
    const here = path.at(-1)!
    if (path.length === steps + 1) {
      if (!pawns.includes(here) && !found.has(here)) found.set(here, path)
      return
    }
    for (const direction of DIRECTIONS) {
      const next = nextTile(tiles, here, direction)
      if (next !== null && !tiles[next]!.down && !path.includes(next)) walk([...path, next])
    }
  }
  walk([start])
  return found
}

/** One card of each suit. The big board needs some numbers twice. */
const four = (rank: number, copy = ''): Card[] =>
  SUITS.map((suit) => ({ id: `${suit}-${rank}${copy}`, rank, suit }))
const deck = (big: boolean): Card[] =>
  (big
    ? [four(11), ...[1, 2, 3, 4].flatMap((rank) => [four(rank), four(rank, '-b')])]
    : [four(11).slice(1, 3), four(1), four(2), four(3), four(4).slice(1, 3)]
  ).flat()

function deal(state: CollapsiState) {
  const big = state.options.board === 'big'
  const [cards, rng] = shuffle(deck(big), state.rng)
  const size = big ? 6 : 4
  state.rng = rng
  state.tiles = cards.map((c, i) => ({
    card: c,
    row: Math.floor(i / size),
    col: i % size,
    down: false,
  }))
  state.pawns = state.scores.map(() => null)
  state.out = []
  state.fell = 0
  state.path = null
  state.turn = state.first
  state.ready = state.scores.map(() => false)
  const jacks = state.tiles.flatMap((tile, i) => (isJack(tile) ? [i] : []))
  if (state.options.choice) {
    for (const jack of jacks) state.tiles[jack]!.down = true
    state.step = 'start'
    return
  }
  // The first Jack belongs to whoever begins. The ones nobody needs collapse at once.
  jacks.forEach((jack, i) => {
    if (i < state.seats) state.pawns[(state.first + i) % state.seats] = jack
    else state.tiles[jack]!.down = true
  })
  state.step = 'move'
  settle(state)
}

function create(seed: number, seats: number, options: CollapsiOptions, first = 0): CollapsiState {
  const nobody = range(1, seats).map(() => 0)
  const state: CollapsiState = {
    v: 1,
    options: seats === 2 ? options : { ...options, board: 'big' },
    seats,
    tiles: [],
    pawns: [],
    out: [],
    fell: 0,
    first,
    turn: first,
    step: 'move',
    round: 1,
    scores: nobody,
    gained: nobody,
    ready: [],
    path: null,
    phase: 'playing',
    winner: null,
    rng: seed,
  }
  deal(state)
  return state
}

/** Whoever cannot move is out. The last one who can still stand wins the round. */
function settle(state: CollapsiState) {
  state.fell = 0
  while (state.out.length < state.seats - 1) {
    if (reach(state, state.turn).size > 0) return
    state.out.push(state.turn)
    state.fell++
    if (state.out.length < state.seats - 1) state.pawns[state.turn] = null
    pass(state)
  }
  const winner = range(0, state.seats - 1).find((seat) => !state.out.includes(seat))!
  const standing = state.tiles.filter((tile) => !tile.down).length
  state.gained = state.scores.map((_, seat) =>
    // Two players count the cards that still stand, more players the order in which they fell.
    state.seats === 2
      ? seat === winner
        ? standing
        : 0
      : seat === winner
        ? state.seats - 1
        : state.out.indexOf(seat),
  )
  state.step = 'scored'
  if (!state.options.match) return finish(state, winner)
  state.scores = state.scores.map((score, seat) => score + state.gained[seat]!)
  const best = Math.max(...state.scores)
  const leaders = state.scores.flatMap((score, seat) => (score === best ? [seat] : []))
  const done = state.seats === 2 ? best >= TARGET : state.round >= state.seats
  if (done && leaders.length === 1) finish(state, leaders[0]!)
}
function finish(state: CollapsiState, winner: number) {
  state.phase = 'over'
  state.winner = winner
}
function pass(state: CollapsiState) {
  do state.turn = (state.turn + 1) % state.seats
  while (state.out.includes(state.turn))
}

/** Around one device a single tap is enough: what one has seen, all have seen. */
export function readyForAll(state: CollapsiState): CollapsiState {
  if (state.step !== 'scored' || !state.ready.some(Boolean)) return state
  const result = play(state, state.ready.indexOf(false), { type: 'next' })
  return result.ok ? readyForAll(result.state) : state
}

/** Has a pawn walked between these two views? They are read anew each time, so no part is the same object. */
export const hasWalked = (before: CollapsiView, after: CollapsiView) =>
  after.path !== null && JSON.stringify(after.path) !== JSON.stringify(before.path)

/** The result of a round waits until everyone has seen it. */
const turnOf = (state: CollapsiState): number | null =>
  state.phase === 'over' ? null : state.step === 'scored' ? state.ready.indexOf(false) : state.turn

function movesOf(state: CollapsiState): CollapsiAction[] {
  if (state.phase === 'over') return []
  if (state.step === 'scored') return [{ type: 'next' }]
  if (state.step === 'start')
    return state.tiles.flatMap((tile, i): CollapsiAction[] =>
      tile.down || state.pawns.includes(i) ? [] : [{ type: 'start', tile: i }],
    )
  const shifts = state.options.shift ? DIRECTIONS : [null]
  return [...reach(state, state.turn).keys()].flatMap((tile) =>
    shifts.map((shift): CollapsiAction => ({ type: 'move', tile, shift })),
  )
}

function play(
  current: CollapsiState,
  seat: number,
  action: CollapsiAction,
): MoveResult<CollapsiState> {
  if (current.phase === 'over') return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  const state = copyOf(current)
  if (action.type === 'next') {
    if (state.step !== 'scored' || state.ready[seat] !== false)
      return refuse(
        t(
          'Wait until everyone has seen the result.',
          'Warte, bis alle das Ergebnis gesehen haben.',
        ),
      )
    state.ready[seat] = true
    if (state.ready.every(Boolean)) {
      state.round += 1
      state.first = (state.first + 1) % state.seats
      deal(state)
    }
    return { ok: true, state }
  }
  if (state.turn !== seat || state.step === 'scored')
    return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))

  if (action.type === 'start') {
    const tile = state.tiles[action.tile]
    if (state.step !== 'start')
      return refuse(
        t('Everyone has already chosen a stone.', 'Alle haben schon einen Stein gewählt.'),
      )
    if (!tile || tile.down || state.pawns.includes(action.tile))
      return refuse(t('Choose a stone that is free.', 'Wähle einen freien Stein.'))
    state.pawns[seat] = action.tile
    pass(state)
    if (state.pawns.every((pawn) => pawn !== null)) {
      state.step = 'move'
      settle(state)
    }
    return { ok: true, state }
  }

  if (state.step !== 'move')
    return refuse(t('Choose a stone to start on first.', 'Wähle zuerst einen Stein zum Starten.'))
  const path = reach(state, seat).get(action.tile)
  if (!path)
    return refuse(
      t(
        'You cannot end there with exactly this number of steps.',
        'Mit genau so vielen Schritten kommst du dort nicht an.',
      ),
    )
  if (state.options.shift !== (action.shift !== null))
    return refuse(
      t('Choose where the row or column slides.', 'Wähle, wohin die Reihe oder Spalte rutscht.'),
    )
  state.tiles[path[0]!]!.down = true
  state.pawns[seat] = action.tile
  state.path = { seat, tiles: path }
  if (action.shift) slide(state.tiles, action.tile, action.shift)
  pass(state)
  settle(state)
  return { ok: true, state }
}

/** Slides the whole row or column of a tile by one place. Its pawns ride along. */
function slide(tiles: Tile[], at: number, direction: Direction) {
  const { row, col } = tiles[at]!
  const [dr, dc] = STEP[direction]
  for (const tile of tiles) {
    if (dr === 0 ? tile.row !== row : tile.col !== col) continue
    tile.row += dr
    tile.col += dc
  }
}

export const collapsi: DuelRules<CollapsiState, CollapsiAction, CollapsiView, CollapsiOptions> = {
  stateSchema: collapsiSchema,
  actionSchema: collapsiActionSchema,
  viewSchema: collapsiViewSchema,
  optionsSchema: collapsiOptionsSchema,
  seats: [2, 3, 4],
  create,
  turnOf,
  outcomeFor: (state, seat) => outcome(state.phase === 'over', state.winner, seat),
  play,
  viewFor: ({ rng: _rng, ...open }, me) => ({ ...open, me }),
  movesOf,
}
