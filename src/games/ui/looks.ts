import type { TableGame } from '#/games/catalog'

import { look as collapsi } from './collapsi-look'
import { look as crown } from './crown-look'
import { look as cuttle } from './cuttle-look'
import { look as duel52 } from './duel52-look'
import { look as duels } from './duels-look'
import { look as gin } from './gin-look'
import { look as inferno } from './inferno-look'
import type { TableLook } from './look-parts'
import { look as regicide } from './regicide-look'

/**
 * What each game for a table looks like. It stands apart from `TABLES`, because the server needs the
 * rules and must not load a board.
 */
export const LOOKS: Record<TableGame, TableLook> = {
  regicide,
  inferno,
  gin,
  cuttle,
  duel52,
  crown,
  duels,
  collapsi,
}
