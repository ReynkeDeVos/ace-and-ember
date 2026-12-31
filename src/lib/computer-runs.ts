import { useSyncExternalStore } from 'react'

import { isTableGame, type GameId } from '#/games/catalog'

export const keyOf = (game: GameId) => `ace-and-ember:computer:${game}`

/** Whether a game with computer players waits on this phone. Without the rules, so it stays small. */
export function computerRuns(game: GameId): boolean {
  try {
    const save: unknown = JSON.parse(localStorage.getItem(keyOf(game)) ?? 'null')
    return (
      typeof save === 'object' &&
      save !== null &&
      'state' in save &&
      typeof save.state === 'object' &&
      save.state !== null
    )
  } catch {
    return false
  }
}

/** Gives up the running game. How its table was set up stays for the next one. */
export function endComputerRun(game: GameId) {
  try {
    const save: unknown = JSON.parse(localStorage.getItem(keyOf(game)) ?? 'null')
    if (typeof save === 'object')
      localStorage.setItem(keyOf(game), JSON.stringify({ ...save, state: null }))
  } catch {
    // Without storage no game waits.
  }
}

/** Another tab can end the game, and the browser can bring back an old page. */
function watch(listener: () => void) {
  window.addEventListener('storage', listener)
  window.addEventListener('pageshow', listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener('pageshow', listener)
  }
}
export const useComputerRuns = (game: GameId) =>
  useSyncExternalStore(
    watch,
    () => isTableGame(game) && computerRuns(game),
    () => false,
  )
