import { useEffect, useState } from 'react'

import { TABLE_GAMES, type TableGame } from '#/games/catalog'

import type { TableLook } from './look-parts'

/**
 * What each game for a table looks like. It stands apart from `TABLES`, because the server needs the
 * rules and must not load a board. Each board comes by itself, so nobody waits for those of the other
 * games.
 */
const LOOKS: Record<TableGame, () => Promise<{ look: TableLook }>> = {
  regicide: () => import('./regicide-look'),
  inferno: () => import('./inferno-look'),
  gin: () => import('./gin-look'),
  cuttle: () => import('./cuttle-look'),
  duel52: () => import('./duel52-look'),
  crown: () => import('./crown-look'),
  duels: () => import('./duels-look'),
  collapsi: () => import('./collapsi-look'),
}
const loaded: Partial<Record<TableGame, TableLook>> = {}

/** A page that opens with a table waits for this, so the table is there at once. */
export const loadLook = async (game: TableGame) => (loaded[game] ??= (await LOOKS[game]()).look)

/**
 * Waits for one board. The others come quietly after it, so another game opens just as fast. Without a
 * connection the game asks for its board again.
 */
export async function loadLooks(first: TableGame) {
  await Promise.allSettled([loadLook(first)])
  void Promise.allSettled(TABLE_GAMES.map(loadLook))
}

/** Null until the board is there. A table keeps its game for as long as it is drawn. */
export function useLook(game: TableGame): TableLook | null {
  const [look, setLook] = useState(() => loaded[game] ?? null)
  useEffect(() => {
    if (look) return
    loadLook(game).then(
      (found) => setLook(found),
      (error: unknown) =>
        // The page for problems says what to do.
        setLook(() => {
          throw error
        }),
    )
  }, [game, look])
  return look
}
