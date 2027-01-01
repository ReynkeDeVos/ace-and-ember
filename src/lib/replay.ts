import { createContext, useContext, useState } from 'react'

import type { GameId } from '#/games/catalog'

/** More moves than anybody goes back, and few enough to keep in memory. */
const MOST = 60

export interface Replay<T> {
  /** What the table shows: how it stands, or how it stood some moves ago. */
  shown: T
  /** How many moves before the end that was. */
  back: number
  /** How many moves can be taken back. */
  most: number
  /** What led to the table that is shown. */
  note: string | null
  /** What led to the table as it stands. */
  last: string | null
  /** The table one move before the one that is shown. */
  before: T | null
  goBack: (moves: number) => void
  scene: Scene
  setScene: (scene: Scene) => void
}
/**
 * The last scene: not there yet, open, put away to look at the table, or open again. It is kept
 * here, because a board can change all of its parts while somebody looks back.
 */
export type Scene = 'none' | 'open' | 'away' | 'again'

/**
 * Remembers how a table stood after each move, so the last moves can be looked at once it is over.
 * It only lives as long as the page.
 */
export function useReplay<T>(
  now: T,
  /** Tells what led from one table to the next. */
  tell: (before: T | null, after: T) => string | null,
  isSame: (a: T, b: T) => boolean = Object.is,
): Replay<T> {
  const [seen, setSeen] = useState(() => [{ now, note: tell(null, now) }])
  const [back, goBack] = useState(0)
  const [scene, setScene] = useState<Scene>('none')
  const last = seen.at(-1)!
  let all = seen
  if (last.now !== now && !isSame(last.now, now)) {
    all = [...seen, { now, note: tell(last.now, now) }].slice(-MOST)
    setSeen(all)
    if (back > 0) goBack(0)
  }
  const at = all.at(-1 - back) ?? last
  return {
    shown: back === 0 ? now : at.now,
    back,
    most: all.length - 1,
    note: at.note,
    last: all.at(-1)!.note,
    before: all.at(-2 - back)?.now ?? null,
    goBack,
    scene,
    setScene,
  }
}

/** The last scene of a game finds here how to show its moves again. */
export const ReplayContext = createContext<
  | (Omit<Replay<unknown>, 'shown'> & {
      game: GameId
      /** Counts for the record. */ counts: boolean
    })
  | null
>(null)
export const useReplayed = () => useContext(ReplayContext)
