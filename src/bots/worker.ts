import type { TableGame } from '#/games/catalog'

import { think, type Level } from './think'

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
const PATIENCE = 700

// The computer thinks beside the page, so animations and touches never wait for it.
addEventListener('message', ({ data }: MessageEvent<Question>) => {
  const { id, game, state, level } = data
  const answer: Answer = {
    id,
    action: think(game, state, level, { until: performance.now() + PATIENCE }),
  }
  postMessage(answer)
})
