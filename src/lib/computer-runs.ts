import type { TableGame } from '#/games/catalog'

export const keyOf = (game: TableGame) => `ace-and-ember:computer:${game}`

/** Whether a game with computer players waits on this phone. Without the rules, so it stays small. */
export function computerRuns(game: TableGame): boolean {
  try {
    const save: unknown = JSON.parse(localStorage.getItem(keyOf(game)) ?? 'null')
    return typeof save === 'object' && save !== null && 'state' in save && !!save.state
  } catch {
    return false
  }
}
