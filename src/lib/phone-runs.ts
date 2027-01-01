import { useSyncExternalStore } from 'react'

import { isOpenGame, isTableGame, type GameId } from '#/games/catalog'

/** Tables that live on this phone: against the computer, or for everybody who sits around it. */
export type PhoneWay = 'computer' | 'device'

export const keyOf = (way: PhoneWay, game: GameId) => `ace-and-ember:${way}:${game}`

/** Whether such a game waits on this phone. Without the rules, so it stays small. */
export function hasRun(way: PhoneWay, game: GameId): boolean {
  try {
    const save: unknown = JSON.parse(localStorage.getItem(keyOf(way, game)) ?? 'null')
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
export function endRun(way: PhoneWay, game: GameId) {
  try {
    const save: unknown = JSON.parse(localStorage.getItem(keyOf(way, game)) ?? 'null')
    if (typeof save === 'object')
      localStorage.setItem(keyOf(way, game), JSON.stringify({ ...save, state: null }))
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
export const useRun = (way: PhoneWay, game: GameId) =>
  useSyncExternalStore(
    watch,
    () => (way === 'device' ? isOpenGame(game) : isTableGame(game)) && hasRun(way, game),
    () => false,
  )
