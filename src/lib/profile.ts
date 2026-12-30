import { useEffect, useState, useSyncExternalStore } from 'react'
import { z } from 'zod'

import { GAMES, type GameId } from '#/games/catalog'
import { loopSchema } from '#/games/loop'
import { regicideSchema } from '#/games/regicide'
import { scoundrelSchema } from '#/games/scoundrel'

/**
 * Everything a player owns: unfinished games, records and settings.
 * The phone is the source of truth. A copy goes to the player's vault on the server,
 * because Safari deletes local data of a site that was not opened for a week.
 */
const recordSchema = z.object({ played: z.int(), won: z.int(), best: z.int().nullable() })
export type GameRecord = z.infer<typeof recordSchema>
const noRecord: GameRecord = { played: 0, won: 0, best: null }

// Each part falls back on its own, so one damaged save never takes the records with it.
const profileSchema = z.object({
  v: z.literal(1),
  updatedAt: z.number().catch(0),
  /** False until the vault has answered. Before that, a new profile must not replace the copy there. */
  vaultSeen: z.boolean().catch(true),
  /** Proves to a Regicide table which seat belongs to this phone. */
  token: z.uuid(),
  name: z.string().max(16).catch(''),
  music: z.boolean().catch(false),
  sounds: z.boolean().catch(true),
  saves: z.object({
    regicide: regicideSchema.nullable().catch(null),
    scoundrel: scoundrelSchema.nullable().catch(null),
    loop: loopSchema.nullable().catch(null),
  }),
  records: z.object({
    regicide: recordSchema.catch(noRecord),
    scoundrel: recordSchema.catch(noRecord),
    loop: recordSchema.catch(noRecord),
  }),
})
export type Profile = z.infer<typeof profileSchema>
export type Saves = Profile['saves']

const KEY = 'ace-and-ember'
const listeners = new Set<() => void>()
let profile: Profile | null = null
let pushTimer: ReturnType<typeof setTimeout> | undefined

function parse(text: string | null): Profile | null {
  if (!text) return null
  try {
    return profileSchema.safeParse(JSON.parse(text)).data ?? null
  } catch {
    return null
  }
}

function readLocal() {
  try {
    return parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

const createProfile = (): Profile => ({
  v: 1,
  updatedAt: 0,
  vaultSeen: false,
  token: crypto.randomUUID(),
  name: '',
  music: false,
  sounds: true,
  saves: { regicide: null, scoundrel: null, loop: null },
  records: { regicide: noRecord, scoundrel: noRecord, loop: noRecord },
})

export function getProfile(): Profile {
  profile ??= readLocal() ?? createProfile()
  return profile
}

/** The base of every change. Another tab may have written since this one last looked. */
function freshProfile(): Profile {
  profile = readLocal() ?? getProfile()
  return profile
}

function commit(next: Profile) {
  profile = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Private windows can refuse storage. The game still runs from memory.
  }
  for (const listener of listeners) listener()
}

async function pushToVault() {
  clearTimeout(pushTimer)
  pushTimer = undefined
  await profileReady()
  if (!getProfile().vaultSeen) return
  // A missed copy is replaced by the next one, so a failure needs no handling.
  fetch('/api/vault', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(getProfile()),
    keepalive: true,
  }).catch(() => undefined)
}

export function updateProfile(
  change: Partial<Omit<Profile, 'v' | 'token' | 'updatedAt' | 'vaultSeen'>>,
) {
  commit({ ...freshProfile(), ...change, updatedAt: Date.now() })
  pushTimer ??= setTimeout(pushToVault, 4000)
}

export function saveGame<G extends GameId>(game: G, state: Saves[G]) {
  updateProfile({ saves: { ...freshProfile().saves, [game]: state } })
  // The server reads this to put the running game on the front stage.
  document.cookie = `last-game=${game}; path=/; max-age=31536000; samesite=lax`
}

/**
 * The saved game, or a new one. A new one is saved at once, so a reload never deals other cards.
 * Before the vault has answered it waits for the first move, or it would win over the lost game there.
 */
export function useSavedGame<G extends GameId>(game: G, create: () => NonNullable<Saves[G]>) {
  const [state, setState] = useState<NonNullable<Saves[G]>>(
    () => getProfile().saves[game] ?? create(),
  )
  const [first] = useState(state)
  const seen = useProfile()?.vaultSeen
  useEffect(() => {
    if (seen && state === first && !getProfile().saves[game]) saveGame(game, first)
  }, [game, first, state, seen])
  return [state, setState] as const
}

export function recordResult(game: GameId, won: boolean, score: number | null) {
  const { records } = freshProfile()
  const old = records[game]
  const best = score === null ? old.best : Math.max(score, old.best ?? score)
  updateProfile({
    records: { ...records, [game]: { played: old.played + 1, won: old.won + (won ? 1 : 0), best } },
  })
}

const add = (a: GameRecord, b: GameRecord): GameRecord => ({
  played: a.played + b.played,
  won: a.won + b.won,
  best: a.best === null || b.best === null ? (a.best ?? b.best) : Math.max(a.best, b.best),
})

/** Adds what was played before the vault answered to the copy from the vault. */
export function merge(stored: Profile, local: Profile): Profile {
  return {
    ...stored,
    // Without the vault, a player who gave a name may already sit at a table with the new token.
    token: local.name ? local.token : stored.token,
    name: local.name || stored.name,
    music: local.music || stored.music,
    sounds: local.sounds && stored.sounds,
    saves: {
      regicide: local.saves.regicide ?? stored.saves.regicide,
      scoundrel: local.saves.scoundrel ?? stored.saves.scoundrel,
      loop: local.saves.loop ?? stored.saves.loop,
    },
    records: {
      regicide: add(stored.records.regicide, local.records.regicide),
      scoundrel: add(stored.records.scoundrel, local.records.scoundrel),
      loop: add(stored.records.loop, local.records.loop),
    },
  }
}

async function restoreFromVault() {
  try {
    const response = await fetch('/api/vault', { signal: AbortSignal.timeout(5000) })
    if (!response.ok) return
    const stored = parse(await response.text())
    const local = freshProfile()
    // Another tab may have been faster.
    if (local.vaultSeen) return
    commit({ ...(stored ? merge(stored, local) : local), vaultSeen: true })
    if (local.updatedAt > 0) pushTimer ??= setTimeout(pushToVault, 4000)
  } catch {
    // Offline. The game starts with an empty profile, and the next push asks again.
  }
}

let restoring: Promise<void> | undefined
/**
 * Resolves once lost data is back. Every table waits for it, or it would deal over a saved game.
 * A failed try is repeated on the next call, because the phone may be online again.
 */
export function profileReady(): Promise<void> {
  if (getProfile().vaultSeen) return Promise.resolve()
  restoring ??= restoreFromVault().finally(() => {
    restoring = undefined
  })
  return restoring
}

function onHide() {
  if (document.visibilityState === 'hidden' && pushTimer) void pushToVault()
}

function onStorage(event: StorageEvent) {
  if (event.key !== KEY) return
  freshProfile()
  for (const listener of listeners) listener()
}

/** Runs once in the browser: brings back lost data and keeps the vault up to date. */
export function startProfileSync() {
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('storage', onStorage)
  void profileReady()
  return () => {
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('storage', onStorage)
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
/** Null while the server renders and during hydration. */
export const useProfile = (): Profile | null =>
  useSyncExternalStore(subscribe, getProfile, () => null)

export const isGameId = (value: unknown): value is GameId => GAMES.some((game) => game === value)
