import { afterEach, expect, test, vi } from 'vitest'

import { GAMES } from '#/games/catalog'
import { createLoop } from '#/games/loop'
import { createScoundrel } from '#/games/scoundrel'
import { topicsOf } from '#/lessons/topics'
import {
  createProfile,
  finishLesson,
  getProfile,
  merge,
  recordResult,
  type Profile,
} from '#/lib/profile'

const profile = (change: Partial<Profile>): Profile => ({
  ...createProfile(),
  vaultSeen: true,
  ...change,
})
const { saves, records } = createProfile()

test('a new, empty profile takes everything from the vault', () => {
  const stored = profile({
    name: 'Mara',
    saves: { ...saves, scoundrel: createScoundrel(1) },
    records: { ...records, scoundrel: { played: 3, won: 1, best: -4 } },
  })
  expect(merge(stored, profile({ vaultSeen: false }))).toEqual(stored)
})

test('what was played before the vault answered is kept', () => {
  const stored = profile({
    name: 'Mara',
    saves: { ...saves, scoundrel: createScoundrel(1), loop: createLoop(1) },
    records: { ...records, scoundrel: { played: 3, won: 1, best: -4 } },
  })
  const loop = createLoop(2)
  const merged = merge(
    stored,
    profile({
      saves: { ...saves, loop },
      records: { ...records, scoundrel: { played: 1, won: 1, best: 12 } },
    }),
  )
  expect(merged.token).toBe(stored.token)
  expect(merged.saves).toEqual({ ...stored.saves, loop })
  expect(merged.records.scoundrel).toEqual({ played: 4, won: 2, best: 12 })
})

test('a seat taken before the vault answered stays with this phone', () => {
  const local = profile({ name: 'Mara', vaultSeen: false })
  expect(merge(profile({ name: 'Old name' }), local)).toMatchObject({
    name: 'Mara',
    token: local.token,
  })
})

test('a finished lesson stays finished, also after the vault has answered', () => {
  const stored = profile({ lessons: ['gin/base', 'collapsi/base'] })
  const local = profile({ vaultSeen: false, lessons: ['collapsi/base', 'collapsi/group'] })
  expect(merge(stored, local).lessons).toEqual(['gin/base', 'collapsi/base', 'collapsi/group'])
})

test('a profile with every lesson and many games still fits into the cookie', () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} })
  vi.stubGlobal('setTimeout', () => 1)
  for (const game of GAMES)
    for (const { id } of [...topicsOf(game), ...topicsOf(game)]) finishLesson(game, id)
  const { lessons } = getProfile()
  expect(lessons).toHaveLength(GAMES.flatMap((game) => topicsOf(game)).length)
  const many = { played: 9999, won: 9999, best: -999 }
  const full = profile({
    updatedAt: Date.now(),
    name: 'ÄÖÜäöüßÄÖÜäöüßÄÖ',
    lessons,
    records: { ...records, ...Object.fromEntries(GAMES.map((game) => [game, many])) },
  })
  // The limit of `/api/vault`.
  expect(encodeURIComponent(JSON.stringify({ ...full, saves: {} })).length).toBeLessThan(3800)
})

afterEach(() => vi.unstubAllGlobals())

test('what a full storage refuses is kept in memory and written later', () => {
  let text: string | null = JSON.stringify(profile({ name: 'Mara' }))
  let full = false
  vi.stubGlobal('localStorage', {
    getItem: () => text,
    setItem(_: string, next: string) {
      if (full) throw new Error('QuotaExceededError')
      text = next
    },
  })
  vi.stubGlobal('setTimeout', () => 1)
  recordResult('gin', true, null)
  full = true
  recordResult('gin', true, null)
  recordResult('gin', false, null)
  expect(getProfile().records.gin).toMatchObject({ played: 3, won: 2 })
  full = false
  recordResult('gin', true, null)
  expect(JSON.parse(text)).toMatchObject({ name: 'Mara', records: { gin: { played: 4, won: 3 } } })
  // Another tab may find room first. Then its progress counts, or this one would write over it.
  full = true
  recordResult('gin', true, null)
  const { gin } = getProfile().records
  text = JSON.stringify(profile({ records: { ...records, gin: { ...gin, played: 9 } } }))
  full = false
  recordResult('gin', false, null)
  expect(JSON.parse(text)).toMatchObject({ records: { gin: { played: 10 } } })
})
