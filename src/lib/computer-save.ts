import { z } from 'zod'

import { LEVELS } from '#/bots/levels'
import type { TableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'

import { keyOf } from './computer-runs'

/** A table with computer players: how it was set up, and the running game. */
const schema = z.object({
  level: z.enum(LEVELS),
  players: z.int().min(2).max(4),
  options: z.record(z.string(), z.unknown()),
  /** The seat of the player. */
  me: z.int().min(0).max(3),
  state: z.unknown(),
})
export type ComputerSave = z.infer<typeof schema> & { state: object | null }

/**
 * These games stay on the phone. The vault on the server only keeps the games for one. A game that
 * nobody can read any more is cleared, so it does not wait forever on the home page.
 */
export function loadComputer(game: TableGame): ComputerSave | null {
  try {
    const save = schema.safeParse(JSON.parse(localStorage.getItem(keyOf(game)) ?? 'null')).data
    const rules = TABLES[game]
    if (!save || !rules.seats.includes(save.players) || save.me >= save.players) {
      localStorage.removeItem(keyOf(game))
      return null
    }
    const state = rules.read(save.state)
    const table = { ...save, options: { ...rules.options(save.options) }, state }
    if (save.state && !state) saveComputer(game, table)
    return table
  } catch {
    return null
  }
}

export function saveComputer(game: TableGame, save: ComputerSave) {
  try {
    localStorage.setItem(keyOf(game), JSON.stringify(save))
  } catch {
    // Private windows can refuse storage. The game still runs from memory.
  }
}
