import { useEffect, useState, useSyncExternalStore } from 'react'
import { z } from 'zod'

import { captureSchema } from '#/games/capture'
import { GAMES, type GameId } from '#/games/catalog'
import { collapsiSchema } from '#/games/collapsi'
import { crownSchema } from '#/games/crown'
import { cuttleSchema } from '#/games/cuttle'
import { deadSchema } from '#/games/dead'
import { duel52Schema } from '#/games/duel52'
import { duelsSchema } from '#/games/duels'
import { emissarySchema } from '#/games/emissary'
import { ginSchema } from '#/games/gin'
import { helperSuits, infernoSchema } from '#/games/inferno'
import { loopSchema } from '#/games/loop'
import { regicideSchema } from '#/games/regicide'
import { scoundrelSchema } from '#/games/scoundrel'
import { treasureSchema } from '#/games/treasure'
import { topicsOf, type TopicId } from '#/lessons/topics'

import { useCoach } from './coach'

/**
 * Everything a player owns: unfinished games, records and settings.
 * The phone is the source of truth. Safari deletes local data of a site that was not opened for a
 * week, but not the cookies of a server. So the server hands back a copy of all but the unfinished
 * games as a cookie, the vault, and keeps nothing itself.
 */
const recordSchema = z.object({ played: z.int(), won: z.int(), best: z.int().nullable() })
export type GameRecord = z.infer<typeof recordSchema>
const noRecord: GameRecord = { played: 0, won: 0, best: null }
/** Something for every game. */
const forAll = <T>(of: (game: GameId) => T): Record<GameId, T> => ({
  regicide: of('regicide'),
  inferno: of('inferno'),
  scoundrel: of('scoundrel'),
  loop: of('loop'),
  gin: of('gin'),
  cuttle: of('cuttle'),
  duel52: of('duel52'),
  crown: of('crown'),
  duels: of('duels'),
  treasure: of('treasure'),
  capture: of('capture'),
  emissary: of('emissary'),
  dead: of('dead'),
  collapsi: of('collapsi'),
})

// Each part falls back on its own, so one damaged save never takes the records with it.
const savesSchema = z.object({
  regicide: regicideSchema.nullable().catch(null),
  inferno: infernoSchema.nullable().catch(null),
  scoundrel: scoundrelSchema.nullable().catch(null),
  loop: loopSchema.nullable().catch(null),
  gin: ginSchema.nullable().catch(null),
  cuttle: cuttleSchema.nullable().catch(null),
  duel52: duel52Schema.nullable().catch(null),
  crown: crownSchema.nullable().catch(null),
  duels: duelsSchema.nullable().catch(null),
  treasure: treasureSchema.nullable().catch(null),
  capture: captureSchema.nullable().catch(null),
  emissary: emissarySchema.nullable().catch(null),
  dead: deadSchema.nullable().catch(null),
  collapsi: collapsiSchema.nullable().catch(null),
})
/** The table of a lesson in place of a saved game. */
export const savesOf = (game: GameId, state: object): Partial<Saves> =>
  savesSchema.partial().parse({ [game]: state })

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
  saves: savesSchema,
  records: z.object(forAll(() => recordSchema.catch(noRecord))),
  /** The lessons that were played to their end, each as `lessonKey`. */
  lessons: z.array(z.string()).catch([]),
  /** Treasure, in Spades: dig for the Captain's Skull as well. */
  skull: z.boolean().catch(false),
  /** Dead Center: fewer Jokers make a harder game. */
  jokers: z.int().min(0).max(2).catch(2),
  /** Inferno alone: the suits of the helpers 2 to 6, or null to leave them to chance. */
  helpers: helperSuits.nullable().catch(null),
})
export type Profile = z.infer<typeof profileSchema>
export type Saves = Profile['saves']

const KEY = 'ace-and-ember'
const listeners = new Set<() => void>()
let profile: Profile | null = null
/** What the storage held when it refused a change. As long as it holds that, memory is newer. */
let outdated: string | null | undefined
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
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const createProfile = (): Profile => ({
  v: 1,
  updatedAt: 0,
  vaultSeen: false,
  token: crypto.randomUUID(),
  name: '',
  music: false,
  sounds: true,
  saves: forAll(() => null),
  records: forAll(() => noRecord),
  lessons: [],
  skull: false,
  jokers: 2,
  helpers: null,
})

export function getProfile(): Profile {
  profile ??= parse(readLocal()) ?? createProfile()
  return profile
}

/** The base of every change. Another tab may have written since this one last looked. */
function freshProfile(): Profile {
  const text = readLocal()
  if (text !== outdated) profile = parse(text) ?? getProfile()
  return getProfile()
}

function commit(next: Profile) {
  profile = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
    outdated = undefined
  } catch {
    // Private windows and full phones can refuse storage. The game still runs from memory.
    outdated = readLocal()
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
    // An unfinished game would be too large for a cookie, and every move would ask the server.
    body: JSON.stringify({ ...getProfile(), saves: {} }),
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
  const now = freshProfile()
  commit({ ...now, saves: { ...now.saves, [game]: state }, updatedAt: Date.now() })
  // The start page puts this game on the front stage.
  document.cookie = `last-game=${game}; path=/; max-age=31536000; samesite=lax`
}

/**
 * The saved game, or a new one. A new one is saved at once, so a reload never deals other cards.
 * Before the vault has answered it waits for the first move, or it would win over the lost game there.
 */
export function useSavedGame<G extends GameId>(game: G, create: () => NonNullable<Saves[G]>) {
  const coach = useCoach()
  const [state, setState] = useState<NonNullable<Saves[G]>>(
    () => (coach?.saves ?? getProfile().saves)[game] ?? create(),
  )
  const [first] = useState(state)
  const seen = useProfile()?.vaultSeen
  useEffect(() => {
    if (seen && !coach && state === first && !getProfile().saves[game]) saveGame(game, first)
  }, [game, first, state, seen, coach])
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

const lessonKey = (game: GameId, topic: TopicId) => `${game}/${topic}`

export function finishLesson(game: GameId, topic: TopicId) {
  const { lessons } = freshProfile()
  const key = lessonKey(game, topic)
  if (!lessons.includes(key)) updateProfile({ lessons: [...lessons, key] })
}

/** The lessons of a game that were played to their end. */
export function useFinishedLessons(game: GameId): TopicId[] {
  const lessons = useProfile()?.lessons ?? []
  return topicsOf(game)
    .map(({ id }) => id)
    .filter((id) => lessons.includes(lessonKey(game, id)))
}

const add = (a: GameRecord, b: GameRecord): GameRecord => ({
  played: a.played + b.played,
  won: a.won + b.won,
  best: a.best === null || b.best === null ? (a.best ?? b.best) : Math.max(a.best, b.best),
})

const started = (saves: Saves): Partial<Saves> =>
  Object.fromEntries(Object.entries(saves).filter(([, save]) => save !== null))

/** Adds what was played before the vault answered to the copy from the vault. */
export function merge(stored: Profile, local: Profile): Profile {
  return {
    ...stored,
    // Without the vault, a player who gave a name may already sit at a table with the new token.
    token: local.name ? local.token : stored.token,
    name: local.name || stored.name,
    music: local.music || stored.music,
    sounds: local.sounds && stored.sounds,
    skull: local.skull || stored.skull,
    jokers: Math.min(local.jokers, stored.jokers),
    helpers: local.helpers ?? stored.helpers,
    // A game that was started here is newer than the one in the vault.
    saves: { ...stored.saves, ...started(local.saves) },
    records: forAll((game) => add(stored.records[game], local.records[game])),
    lessons: [...new Set([...stored.lessons, ...local.lessons])],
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
