import { expect, test } from 'vitest'

import { createLoop } from '#/games/loop'
import { createScoundrel } from '#/games/scoundrel'
import { merge, type Profile } from '#/lib/profile'

const none = { played: 0, won: 0, best: null }
const profile = (change: Partial<Profile>): Profile => ({
  v: 1,
  updatedAt: 0,
  vaultSeen: true,
  token: crypto.randomUUID(),
  name: '',
  music: false,
  sounds: true,
  saves: { regicide: null, scoundrel: null, loop: null },
  records: { regicide: none, scoundrel: none, loop: none },
  ...change,
})

test('a new, empty profile takes everything from the vault', () => {
  const stored = profile({
    name: 'Mara',
    saves: { regicide: null, scoundrel: createScoundrel(1), loop: null },
    records: { regicide: none, scoundrel: { played: 3, won: 1, best: -4 }, loop: none },
  })
  expect(merge(stored, profile({ vaultSeen: false }))).toEqual(stored)
})

test('what was played before the vault answered is kept', () => {
  const stored = profile({
    name: 'Mara',
    saves: { regicide: null, scoundrel: createScoundrel(1), loop: createLoop(1) },
    records: { regicide: none, scoundrel: { played: 3, won: 1, best: -4 }, loop: none },
  })
  const loop = createLoop(2)
  const merged = merge(
    stored,
    profile({
      saves: { regicide: null, scoundrel: null, loop },
      records: { regicide: none, scoundrel: { played: 1, won: 1, best: 12 }, loop: none },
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
