import { expect, test } from 'vitest'

import { card } from '#/games/cards'
import { createRegicide, playRegicide, viewFor, type RegicideState } from '#/games/regicide'
import { lastWords } from '#/games/ui/regicide-board'
import { does } from '#/games/ui/table-parts'

const words = (more: Partial<RegicideState>, action: Parameters<typeof playRegicide>[1]) => {
  const start: RegicideState = {
    ...createRegicide(1, 1),
    enemy: card(11, 'spades'),
    jestersUsed: 2,
    ...more,
  }
  const result = playRegicide(start, action)
  if (!result.ok) throw new Error(result.reason)
  expect(result.state.phase).toBe('lost')
  return lastWords(viewFor(result.state, 0))
}

const attack = (id: string) => ({ type: 'attack' as const, cardIds: [id] })

test('the last words name the hit, or the hand that ran empty', () => {
  const five = card(5, 'clubs')
  const ten = card(10, 'clubs')
  expect(words({ hands: [[five]] }, attack(five.id))).toMatch(/hits for 10/)
  expect(words({ hands: [[ten]], damage: 10 }, attack(ten.id))).toBe('No card is left to play.')
  expect(words({ hands: [[ten]], phase: 'suffer' }, { type: 'suffer', cardIds: [ten.id] })).toBe(
    'No card is left to play.',
  )
})

test('a verb fits whoever does it, whatever their name is', () => {
  expect(does('Argos', 'go')).toBe('Argos goes')
  expect(does('Mia', 'pass')).toBe('Mia passes')
  expect(does('You', 'go')).toBe('You go')
})
