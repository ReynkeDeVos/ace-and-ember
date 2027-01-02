import { isGameId } from './profile'

/** The game that was played last. */
export function lastGame() {
  const value = /(?:^|; )last-game=([^;]+)/.exec(document.cookie)?.[1]
  return isGameId(value) ? value : 'regicide'
}
