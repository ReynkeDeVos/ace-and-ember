import { z } from 'zod'

import { LEVELS } from '#/bots/levels'
import type { OpenGame, TableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'

import { keyOf, type PhoneWay } from './phone-runs'

/** How a table was set up, and the running game. */
const tableSchema = z.object({
  players: z.int().min(2).max(4),
  options: z.record(z.string(), z.unknown()),
  state: z.unknown(),
})
const computerSchema = tableSchema.extend({
  level: z.enum(LEVELS),
  /** The seat of the player. */
  me: z.int().min(0).max(3),
})
/** Two can sit across from each other, with the phone between them. */
export const SEATINGS = ['across', 'beside'] as const
export type Seating = (typeof SEATINGS)[number]
const deviceSchema = tableSchema.extend({
  seating: z.enum(SEATINGS),
  /** Who begins the next game. Everybody does so in turn. */
  first: z.int().min(0).max(3),
})

type Running = { state: object | null }
export type ComputerSave = z.infer<typeof computerSchema> & Running
export type DeviceSave = z.infer<typeof deviceSchema> & Running

/**
 * These games stay on the phone. The vault on the server only keeps the games for one. A game that
 * nobody can read any more is cleared, so it does not wait forever on the home page.
 */
function load<Save extends z.infer<typeof tableSchema>>(
  way: PhoneWay,
  game: TableGame,
  schema: z.ZodType<Save>,
  seatOf: (save: Save) => number,
): (Save & Running) | null {
  try {
    const save = schema.safeParse(JSON.parse(localStorage.getItem(keyOf(way, game)) ?? 'null')).data
    const rules = TABLES[game]
    if (!save || !rules.seats.includes(save.players) || seatOf(save) >= save.players) {
      localStorage.removeItem(keyOf(way, game))
      return null
    }
    const state = rules.read(save.state)
    const table = { ...save, options: { ...rules.options(save.options) }, state }
    if (save.state && !state) store(way, game, table)
    return table
  } catch {
    return null
  }
}

function store(way: PhoneWay, game: TableGame, save: object) {
  try {
    localStorage.setItem(keyOf(way, game), JSON.stringify(save))
  } catch {
    // Private windows can refuse storage. The game still runs from memory.
  }
}

/** A table with computer players. */
export const loadComputer = (game: TableGame): ComputerSave | null =>
  load('computer', game, computerSchema, ({ me }) => me)
export const saveComputer = (game: TableGame, save: ComputerSave) => store('computer', game, save)

/** A table for everybody around this phone. */
export const loadDevice = (game: OpenGame): DeviceSave | null =>
  load('device', game, deviceSchema, ({ first }) => first)
export const saveDevice = (game: OpenGame, save: DeviceSave) => store('device', game, save)
