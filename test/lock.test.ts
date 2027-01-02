import { expect, test } from 'vitest'

import { GAMES, isLocked } from '#/games/catalog'
import { passOf } from '#/server/pass'

test('only 52 Duels asks for a password', () => {
  expect(GAMES.filter(isLocked)).toEqual(['duels'])
})

test('capitals and spaces do not matter, every other letter does', async () => {
  const pass = await passOf('Open Sesame')
  expect(await passOf(' opensesame ')).toBe(pass)
  expect(await passOf('open sesami')).not.toBe(pass)
  expect(pass).not.toContain('open')
})
