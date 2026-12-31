import { z } from 'zod'

import type { MoveResult } from './cards'
import type { TableGame } from './catalog'
import { collapsi, SIMPLE } from './collapsi'
import { crown } from './crown'
import {
  collapsiCues,
  crownCues,
  cuttleCues,
  duel52Cues,
  ginCues,
  regicideCues,
  type Cue,
} from './cues'
import { cuttle } from './cuttle'
import type { DuelRules } from './duel'
import { duel52, duel52OptionsSchema, PLAIN } from './duel52'
import { gin } from './gin'
import {
  createRegicide,
  playRegicide,
  regicideActionSchema,
  regicideSchema,
  regicideViewSchema,
  royalJoins,
  viewFor,
} from './regicide'

/**
 * A game as a table sees it. The table stores and sends the parts without knowing their form, and
 * each game checks what comes back to it.
 */
export interface TableRules {
  seats: readonly number[]
  /** Reads the options, or falls back to the plain game. */
  options: (value: unknown) => object
  create: (seed: number, seats: number, options: unknown) => object
  /** A stored game, or null when it is damaged or from an older version. */
  read: (state: unknown) => object | null
  /** The seat that has to decide. Null when the game is over. */
  turnOf: (state: unknown) => number | null
  play: (state: unknown, seat: number, action: unknown) => MoveResult<object>
  viewFor: (state: unknown, seat: number) => object
  movesOf: (state: unknown) => object[]
  /** Only for a game that is over. */
  hasWon: (state: unknown, seat: number) => boolean
  /** What a move sounds like for everyone at the table. */
  cues: (before: unknown, after: unknown) => Cue[]
}

function table<S extends object, A extends object, V extends object, O extends object>(
  rules: DuelRules<S, A, V, O>,
  plain: O,
  cues: (before: V, after: V) => Cue[],
): TableRules {
  const state = (value: unknown) => rules.stateSchema.parse(value)
  const options = (value: unknown) => rules.optionsSchema.safeParse(value).data ?? plain
  return {
    seats: rules.seats,
    options,
    create: (seed, seats, value) => rules.create(seed, seats, options(value)),
    read: (value) => rules.stateSchema.safeParse(value).data ?? null,
    turnOf: (value) => rules.turnOf(state(value)),
    play(value, seat, action) {
      const move = rules.actionSchema.safeParse(action).data
      return move
        ? rules.play(state(value), seat, move)
        : { ok: false, reason: 'This phone needs the newest version. Load the page again.' }
    },
    viewFor: (value, seat) => rules.viewFor(state(value), seat),
    movesOf: (value) => rules.movesOf(state(value)),
    hasWon: (value, seat) => rules.outcomeFor(state(value), seat) === 'won',
    cues(before, after) {
      const [a, b] = [
        rules.viewSchema.safeParse(before).data,
        rules.viewSchema.safeParse(after).data,
      ]
      return a && b ? cues(a, b) : []
    },
  }
}

/** Regicide is played with each other. Its board knows by itself what is possible. */
const regicide: DuelRules<
  ReturnType<typeof createRegicide>,
  Parameters<typeof playRegicide>[1],
  ReturnType<typeof viewFor>
> = {
  stateSchema: regicideSchema,
  actionSchema: regicideActionSchema,
  viewSchema: regicideViewSchema,
  optionsSchema: z.object({}),
  seats: [2, 3, 4],
  create: (seed, seats) => createRegicide(seed, seats),
  turnOf: ({ phase, turn }) => (phase === 'won' || phase === 'lost' ? null : turn),
  outcomeFor: ({ phase }) => (phase === 'won' || phase === 'lost' ? phase : null),
  play: (state, seat, action) =>
    state.turn === seat
      ? playRegicide(state, action)
      : { ok: false, reason: 'It is not your turn.' },
  viewFor,
  movesOf: () => [],
}

/** The game for one shows both hands, so a table with others never plays it. */
const duel52Together: typeof duel52 = {
  ...duel52,
  optionsSchema: duel52OptionsSchema.transform((options) => ({ ...options, solo: false })),
}

export const TABLES: Record<TableGame, TableRules> = {
  regicide: table(regicide, {}, (_, after) => regicideCues(after)),
  gin: table(gin, { mode: 'classic' as const }, ginCues),
  cuttle: table(cuttle, {}, (_, after) => cuttleCues(after)),
  duel52: table(duel52Together, PLAIN, (_, after) => duel52Cues(after)),
  crown: table(crown, {}, crownCues),
  collapsi: table(collapsi, SIMPLE, collapsiCues),
}

/** An exact kill moves the royal to your side, which looks different from a fall. */
export const isExactKill = (game: TableGame, view: unknown) =>
  game === 'regicide' && royalJoins(regicideViewSchema.safeParse(view).data?.events ?? [])
