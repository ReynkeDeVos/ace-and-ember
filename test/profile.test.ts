import { expect, test } from 'vitest'

import { createLoop } from '#/games/loop'
import { createScoundrel } from '#/games/scoundrel'
import { createProfile, merge, type Profile } from '#/lib/profile'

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
