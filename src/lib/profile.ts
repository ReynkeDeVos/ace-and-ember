import { useSyncExternalStore } from 'react'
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
  /** Proves to a Regicide table which seat belongs to this phone. */
  token: z.uuid(),
  name: z.string().max(16).catch(''),
  music: z.boolean().catch(false),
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
  token: crypto.randomUUID(),
  name: '',
  music: false,
  saves: { regicide: null, scoundrel: null, loop: null },
  records: { regicide: noRecord, scoundrel: noRecord, loop: noRecord },
})

export function getProfile(): Profile {
  profile ??= readLocal() ?? createProfile()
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

function pushToVault() {
  clearTimeout(pushTimer)
  pushTimer = undefined
  // A missed copy is replaced by the next one, so a failure needs no handling.
  fetch('/api/vault', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(getProfile()),
    keepalive: true,
  }).catch(() => undefined)
}

export function updateProfile(change: Partial<Omit<Profile, 'v' | 'token' | 'updatedAt'>>) {
  commit({ ...getProfile(), ...change, updatedAt: Date.now() })
  pushTimer ??= setTimeout(pushToVault, 4000)
}

export function saveGame<G extends GameId>(game: G, state: Saves[G]) {
  updateProfile({ saves: { ...getProfile().saves, [game]: state } })
  // The server reads this to put the running game on the front stage.
  document.cookie = `last-game=${game}; path=/; max-age=31536000; samesite=lax`
}

export function recordResult(game: GameId, won: boolean, score: number | null) {
  const { records } = getProfile()
  const old = records[game]
  const best = score === null ? old.best : Math.max(score, old.best ?? score)
  updateProfile({
    records: { ...records, [game]: { played: old.played + 1, won: old.won + (won ? 1 : 0), best } },
  })
}

async function restoreFromVault() {
  const response = await fetch('/api/vault')
  const stored = parse(response.ok ? await response.text() : null)
  // Anything played in the meantime is newer than the copy.
  if (stored && getProfile().updatedAt === 0) commit(stored)
}

function onHide() {
  if (document.visibilityState === 'hidden' && pushTimer) pushToVault()
}

/** Runs once in the browser: brings back lost data and keeps the vault up to date. */
export function startProfileSync() {
  const hadLocal = readLocal() !== null
  document.addEventListener('visibilitychange', onHide)
  if (!hadLocal) restoreFromVault().catch(() => undefined)
  return () => document.removeEventListener('visibilitychange', onHide)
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
