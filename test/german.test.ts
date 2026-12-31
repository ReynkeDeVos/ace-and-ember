import { beforeEach, expect, test, vi } from 'vitest'

import { GAMES } from '#/games/catalog'
import { languageOf } from '#/lib/language'

// Texts are chosen when a file is loaded, so every test loads the files again.
beforeEach(async () => {
  vi.resetModules()
  const { setLanguageSource } = await import('#/lib/language')
  setLanguageSource(() => 'de')
})

test.each(GAMES)('%s: the German lesson is translated and fits beside the table', async (game) => {
  const { LESSONS } = await import('#/lessons')
  const { chapters } = await LESSONS[game]()
  for (const { kit, steps } of chapters)
    for (const { say } of [...(kit?.steps ?? []), ...steps]) {
      expect(say.length, say).toBeLessThanOrEqual(175)
      expect(say).not.toMatch(/\b(?:the|you|your|and|card)\b/i)
    }
})

test('cards have German names', async () => {
  const { card, cardName, rankLabel } = await import('#/games/cards')
  expect(cardName(card(12, 'hearts'))).toBe('Herz-Dame')
  expect(rankLabel(card(11, 'clubs'))).toBe('B')
})

const ask = (headers: Record<string, string>) => languageOf(new Headers(headers))
test('the language is what somebody chose, or what the browser asks for', () => {
  expect(ask({})).toBe('en')
  expect(ask({ 'accept-language': 'de-AT,de;q=0.9,en;q=0.8' })).toBe('de')
  expect(ask({ 'accept-language': 'fr,de;q=0.5' })).toBe('en')
  expect(ask({ 'accept-language': 'de', cookie: 'a=1; language=en' })).toBe('en')
  expect(ask({ cookie: 'language=xx' })).toBe('en')
})
