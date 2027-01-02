import { beforeEach, expect, test } from 'vitest'

import { cardName, card, rankLabel } from '#/games/cards'
import { GAMES } from '#/games/catalog'
import { recovers } from '#/games/ui/royal-parts'
import { openLesson } from '#/lessons'
import { wordsOf } from '#/lessons/lesson'
import { topicsOf } from '#/lessons/topics'
import { languageOf, setLanguageSource, spoken, t } from '#/lib/language'

beforeEach(() => setLanguageSource(() => 'de'))

test('a text outside a function follows the language', () => {
  const word = spoken(() => t('card', 'Karte'))
  expect(word()).toBe('Karte')
  setLanguageSource(() => 'en')
  expect(word()).toBe('card')
})

test.each(GAMES.flatMap((game) => topicsOf(game).map(({ id }) => [game, id] as const)))(
  '%s, %s: the German lesson is translated and fits beside the table',
  async (game, topic) => {
    const { chapters } = await openLesson(game, topic)
    for (const { kit, scene, steps } of chapters)
      for (const words of [
        ...(scene ? [scene] : []),
        ...[...(kit?.steps ?? []), ...steps].map((step) => wordsOf(step)),
      ]) {
        expect(words.length, words).toBeLessThanOrEqual(175)
        expect(words).not.toMatch(/\b(?:the|you|your|and|card)\b/i)
      }
  },
)

test('cards have German names', () => {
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

test('the hint for hearts stays short in German', () => {
  expect(recovers(6, 8)).toBe('bis zu 6 Karten zurückholen')
  expect(recovers(6, 1)).toBe('bis zu 6 Karten zurückholen (nur 1 da)')
  expect(recovers(1, 0)).toBe('eine Karte zurückholen (keine da)')
})
