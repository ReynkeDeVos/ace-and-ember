import { useSyncExternalStore } from 'react'

import { isLocked, type GameId } from '#/games/catalog'

/**
 * Only remembers that the password was right, so the page need not ask the server each time. The
 * server has a cookie of its own and looks at that.
 */
const KEY = 'ace-and-ember:unlocked'
const listeners = new Set<() => void>()
/** Private windows can refuse storage. Then it is open until the page is closed. */
let here = false

function isOpen() {
  try {
    return here || localStorage.getItem(KEY) !== null
  } catch {
    return here
  }
}
function setOpen(open: boolean) {
  here = open
  try {
    if (open) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch {
    // It still holds for this page.
  }
  for (const listener of listeners) listener()
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

/** Whether the password was right on this device. */
export const useUnlocked = () => useSyncExternalStore(subscribe, isOpen, () => false)

/** Whether somebody has to enter the password before they play this game. */
export function useLock(game: GameId): boolean {
  const open = useUnlocked()
  return isLocked(game) && !open
}

/** The server no longer takes the password of before. */
export const lock = () => setOpen(false)

export async function unlock(password: string): Promise<'open' | 'wrong' | 'often' | 'offline'> {
  try {
    const { status, headers } = await fetch('/api/unlock', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (status === 403) return 'wrong'
    if (headers.has('retry-after')) return 'often'
    if (status !== 204) return 'offline'
    setOpen(true)
    return 'open'
  } catch {
    return 'offline'
  }
}
