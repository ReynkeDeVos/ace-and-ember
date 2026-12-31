import type { TableGame } from '#/games/catalog'
import { collapsiSchema } from '#/games/collapsi'
import { crownSchema } from '#/games/crown'
import { cuttleSchema } from '#/games/cuttle'
import { duel52Schema } from '#/games/duel52'
import { ginSchema } from '#/games/gin'
import { regicideSchema } from '#/games/regicide'

import { ginMove } from './gin'
import { collapsiMind, crownMind, cuttleMind, duel52Mind, regicideMind } from './minds'
import { search, type Random } from './search'

export const LEVELS = ['easy', 'strong'] as const
export type Level = (typeof LEVELS)[number]

/** Tables it plays through in the head for each possible move. The time may be up earlier. */
const ROUNDS: Record<Level, number> = { easy: 8, strong: 400 }
const MOST: Record<Level, number> = { easy: 200, strong: 4000 }

/** The move of a computer player for whoever has to decide. Null when there is nothing to do. */
export function think(
  game: TableGame,
  state: unknown,
  level: Level,
  {
    until = Infinity,
    random = Math.random,
    most = MOST[level],
  }: { until?: number; random?: Random; most?: number } = {},
): object | null {
  const goOn = (rounds: number, options: number) =>
    rounds < Math.min(most, options * ROUNDS[level]) &&
    (rounds < 2 * options || performance.now() < until)
  switch (game) {
    case 'gin':
      return ginMove(ginSchema.parse(state), level === 'strong', random)
    case 'cuttle':
      return search(cuttleMind, cuttleSchema.parse(state), goOn, random)
    case 'crown':
      return search(crownMind, crownSchema.parse(state), goOn, random)
    case 'collapsi':
      return search(collapsiMind, collapsiSchema.parse(state), goOn, random)
    case 'duel52':
      return search(duel52Mind, duel52Schema.parse(state), goOn, random)
    case 'regicide':
      return search(regicideMind, regicideSchema.parse(state), goOn, random)
  }
}
