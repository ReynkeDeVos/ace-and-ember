import { useSyncExternalStore } from 'react'

import type { GameId } from '#/games/catalog'

/** Games with so much on the table that a tablet and a desktop get a play mat with a place for everything. */
const MATS: ReadonlySet<GameId> = new Set([
  'regicide',
  'inferno',
  'cuttle',
  'duel52',
  'duels',
  'crown',
  'gin',
  'capture',
  'emissary',
])
export const hasMat = (game: GameId) => MATS.has(game)

/** The same as the variants `mat` and `tall` in styles.css. */
const QUERIES = {
  wide: '(min-width: 1000px) and (min-height: 640px) and (min-aspect-ratio: 5 / 4)',
  tall: '(min-width: 740px) and (min-height: 940px) and (aspect-ratio < 5 / 4)',
}
export type Mat = keyof typeof QUERIES

function watch(listener: () => void) {
  const queries = Object.values(QUERIES).map((query) => matchMedia(query))
  for (const query of queries) query.addEventListener('change', listener)
  return () => {
    for (const query of queries) query.removeEventListener('change', listener)
  }
}
export const matNow = (): Mat | null =>
  matchMedia(QUERIES.wide).matches ? 'wide' : matchMedia(QUERIES.tall).matches ? 'tall' : null

/** How the play mat lies: across, upright, or not at all on a phone. */
export const useMat = () => useSyncExternalStore(watch, matNow, () => null)
