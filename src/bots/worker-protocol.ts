import type { TableGame } from '#/games/catalog'

import type { Level } from './levels'

export interface Question {
  id: number
  game: TableGame
  state: object
  /** Who decides, where more than one can. */
  seat: number
  level: Level
}
export interface Answer {
  id: number
  action: object | null
}

/** A strong player thinks this long, in milliseconds. */
export const PATIENCE = 700
