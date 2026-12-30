import { expect, test } from 'vitest'

import { loopCues, regicideCues, scoundrelCues } from '#/games/cues'
import { createLoop, playLoop } from '#/games/loop'
import { createScoundrel, playScoundrel } from '#/games/scoundrel'

const royal = { id: 'clubs-11', suit: 'clubs', rank: 11 } as const

const defeated = (exact: boolean) =>
  regicideCues({ phase: 'play', events: [{ type: 'defeated', player: 0, enemy: royal, exact }] })

test('a beaten royal falls, an exact kill brings it into the tavern', () => {
  expect(defeated(false)).toEqual([['fall', 1.2]])
  expect(defeated(true)).toEqual([['coins', 1.2]])
})

test('a monster that hurts is heard, a fresh room is dealt when it is avoided', () => {
  const before = createScoundrel(5)
  const monster = before.room.find((card) => card?.suit === 'clubs' || card?.suit === 'spades')
  if (!monster) throw new Error('This seed needs a monster in the first room.')
  const action = { type: 'take', cardId: monster.id, barehanded: true } as const
  const result = playScoundrel(before, action)
  if (!result.ok) throw new Error(result.reason)
  expect(scoundrelCues(before, action, result.state).map(([sound]) => sound)).toEqual([
    'strike',
    'hit',
  ])
  expect(scoundrelCues(before, { type: 'avoid' }, before)).toEqual([['deal', 0]])
})

test('opening a room sounds different from walking', () => {
  const before = createLoop(1)
  const result = playLoop(before, { type: 'look' })
  if (!result.ok) throw new Error(result.reason)
  expect(loopCues(before, { type: 'look' }, result.state)[0]).toEqual(['turn', 0])
})
