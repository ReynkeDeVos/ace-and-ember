import { expect, test } from 'vitest'

import { setLanguageSource } from '#/lib/language'

test('no file chooses its texts while it is loaded, so the language can change at any time', async () => {
  setLanguageSource(() => {
    throw new Error('Wrap this text in `spoken`.')
  })
  const files = import.meta.glob([
    '/src/{bots,components,games,lessons,lib,routes}/**/*.{ts,tsx}',
    '!**/worker.ts',
  ])
  expect(Object.keys(files).length).toBeGreaterThan(80)
  await Promise.all(Object.values(files).map((load) => load()))
})
