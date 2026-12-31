import type { TableGame } from '#/games/catalog'
import { collapsiSchema } from '#/games/collapsi'
import { crownSchema } from '#/games/crown'
import { cuttleSchema } from '#/games/cuttle'
import { duel52ForAll, duelOf } from '#/games/duel52-cup'
import { duelsSchema } from '#/games/duels'
import { ginForAll, handOf } from '#/games/gin-teams'
import { regicideSchema } from '#/games/regicide'

import { duelsMove } from './duels'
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
    seat,
    until = Infinity,
    random = Math.random,
    most = MOST[level],
  }: {
    /** Who decides, where more than one can. */
    seat?: number
    until?: number
    random?: Random
    most?: number
  } = {},
): object | null {
  const goOn = (rounds: number, options: number) =>
    rounds < Math.min(most, options * ROUNDS[level]) &&
    (rounds < 2 * options || performance.now() < until)
  switch (game) {
    case 'gin': {
      const all = ginForAll.stateSchema.parse(state)
      if (!('teams' in all)) return ginMove(all, level === 'strong', random)
      const who = seat ?? ginForAll.turnOf(all)
      if (who === null) return null
      // Before the next deal there is nothing to think about.
      if (all.gain) return { type: 'next' }
      return ginMove(handOf(all, who).hand, level === 'strong', random)
    }
    case 'cuttle':
      return search(cuttleMind, cuttleSchema.parse(state), goOn, random)
    case 'crown':
      return search(crownMind, crownSchema.parse(state), goOn, random)
    case 'duels':
      return duelsMove(duelsSchema.parse(state), level === 'strong', random)
    case 'collapsi':
      return search(collapsiMind, collapsiSchema.parse(state), goOn, random)
    case 'duel52': {
      const all = duel52ForAll.stateSchema.parse(state)
      if (!('cup' in all)) return search(duel52Mind, all, goOn, random)
      const who = seat ?? duel52ForAll.turnOf(all)
      if (who === null) return null
      const own = duelOf(all, who)
      // Between two duels there is nothing to think about.
      return own && own.duel.phase !== 'over'
        ? search(duel52Mind, own.duel, goOn, random)
        : { type: 'onward' }
    }
    case 'regicide':
      return search(regicideMind, regicideSchema.parse(state), goOn, random)
  }
}
