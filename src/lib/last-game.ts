import { createIsomorphicFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

import { isGameId } from './profile'

/** The game that was played last. The server knows it too, so the home page never jumps. */
const readCookie = createIsomorphicFn()
  .server(() => getCookie('last-game'))
  .client(() => /(?:^|; )last-game=([^;]+)/.exec(document.cookie)?.[1])

export function lastGame() {
  const value = readCookie()
  return isGameId(value) ? value : 'regicide'
}
