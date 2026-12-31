import type { TableGame } from '#/games/catalog'

import type { Level } from './think'

export interface Question {
  id: number
  game: TableGame
  state: object
  level: Level
}
export interface Answer {
  id: number
  action: object | null
}

/** A strong player thinks this long, in milliseconds. */
export const PATIENCE = 700
