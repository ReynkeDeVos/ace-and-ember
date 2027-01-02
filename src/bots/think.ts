import type { TableGame } from '#/games/catalog'
import { collapsiSchema } from '#/games/collapsi'
import { crownSchema } from '#/games/crown'
import { duelOf, type CupState, type DuelState, type Onward } from '#/games/cup'
import { cuttleForAll } from '#/games/cuttle-cup'
import type { DuelRules } from '#/games/duel'
import { duel52ForAll } from '#/games/duel52-cup'
import { duelsSchema } from '#/games/duels'
import { ginForAll, handOf } from '#/games/gin-teams'
import { infernoSchema } from '#/games/inferno'
import { regicideSchema } from '#/games/regicide'

import { duelsMove } from './duels'
import { ginMove } from './gin'
import { answerOf, infernoMind } from './inferno'
import type { Level } from './levels'
import { collapsiMind, crownAside, crownMind, cuttleMind, duel52Mind, regicideMind } from './minds'
import { pick, search, type Random } from './search'

/** Tables it plays through in the head for each possible move. The time may be up earlier. */
const ROUNDS: Record<Level, number> = { beginner: 1, easy: 8, strong: 400 }
const MOST: Record<Level, number> = { beginner: 200, easy: 200, strong: 4000 }

/** How often a beginner in Collapsi does not look at all. */
const CARELESS = 0.75

/** The duel that a seat has to think about, alone or in a cup. */
function duelIn<Duel extends DuelState, Action, View, Options>(
  rules: DuelRules<Duel | CupState<Duel>, Action, View, Options>,
  state: unknown,
  seat?: number,
): { duel: Duel; move?: undefined } | { duel?: undefined; move: Onward | null } {
  const isCup = (all: Duel | CupState<Duel>): all is CupState<Duel> => 'cup' in all
  const all = rules.stateSchema.parse(state)
  if (!isCup(all)) return { duel: all }
  const who = seat ?? rules.turnOf(all)
  if (who === null || all.phase === 'over') return { move: null }
  const own = duelOf(all, who)
  // Between two duels there is nothing to think about.
  return own && own.duel.phase !== 'over' ? { duel: own.duel } : { move: { type: 'onward' } }
}

/** The move of a computer player for whoever has to decide. Null when there is nothing to do. */
export function think(
  game: TableGame,
  state: unknown,
  level: Level,
  {
    seat,
    until = Infinity,
    // oxlint-disable-next-line no-restricted-properties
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
      if (!('teams' in all)) return ginMove(all, level, random)
      const who = seat ?? ginForAll.turnOf(all)
      if (who === null) return null
      // Before the next deal there is nothing to think about.
      if (all.gain) return { type: 'next' }
      return ginMove(handOf(all, who).hand, level, random)
    }
    case 'cuttle': {
      const now = duelIn(cuttleForAll, state, seat)
      return now.duel ? search(cuttleMind, now.duel, goOn, random) : now.move
    }
    case 'crown': {
      const duel = crownSchema.parse(state)
      return duel.phase === 'aside' ? crownAside(duel) : search(crownMind, duel, goOn, random)
    }
    case 'duels':
      return duelsMove(duelsSchema.parse(state), level, random)
    case 'collapsi': {
      const board = collapsiSchema.parse(state)
      // On a board this small even one glance tells a lot.
      if (level === 'beginner' && random() < CARELESS)
        return pick(collapsiMind.movesOf(board), random)
      return search(collapsiMind, board, goOn, random)
    }
    case 'duel52': {
      const now = duelIn(duel52ForAll, state, seat)
      return now.duel ? search(duel52Mind, now.duel, goOn, random) : now.move
    }
    case 'inferno': {
      const table = infernoSchema.parse(state)
      const asked = table.phase === 'join' || table.phase === 'claim'
      const who = seat ?? infernoMind.turnOf(table)
      return asked && who !== null ? answerOf(table, who) : search(infernoMind, table, goOn, random)
    }
    case 'regicide':
      return search(regicideMind, regicideSchema.parse(state), goOn, random)
  }
}
