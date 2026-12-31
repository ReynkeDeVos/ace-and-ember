import { existsSync } from 'node:fs'

import { expect, test } from 'vitest'

import { collapsi, SIMPLE } from '#/games/collapsi'
import { collapsiCues, duelsCues, loopCues, regicideCues, scoundrelCues } from '#/games/cues'
import { duels, PLAIN_DUEL } from '#/games/duels'
import { canExplore, createLoop, landingOf, playLoop } from '#/games/loop'
import { createScoundrel, playScoundrel } from '#/games/scoundrel'
import { FILES } from '#/lib/sound'

const royal = { id: 'clubs-11', suit: 'clubs', rank: 11 } as const

const defeated = (exact: boolean) =>
  regicideCues({ phase: 'play', events: [{ type: 'defeated', player: 0, enemy: royal, exact }] })

test('a beaten royal falls, an exact kill brings it into the tavern', () => {
  expect(defeated(false)).toEqual([['fall', 1.2]])
  expect(defeated(true)).toEqual([['coins', 1.2]])
})

test('a monster that hurts is heard, an avoided room is heard through the new cards', () => {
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
  expect(scoundrelCues(before, { type: 'avoid' }, before)).toEqual([])
})

test('opening a room sounds different from walking', () => {
  const before = createLoop(1)
  const result = playLoop(before, { type: 'look' })
  if (!result.ok) throw new Error(result.reason)
  expect(loopCues(before, { type: 'look' }, result.state).leaving).toEqual([['turn', 0]])
})

test('a walk through the temple has one footstep for each room', () => {
  const look = playLoop(createLoop(1), { type: 'look' })
  if (!look.ok) throw new Error(look.reason)
  const from = canExplore(look.state, 0) ? 0 : 1
  const walk = playLoop(look.state, { type: 'explore', from })
  if (!walk.ok) throw new Error(walk.reason)
  const { leaving } = loopCues(look.state, { type: 'explore', from }, walk.state)
  expect(leaving).toHaveLength(landingOf(look.state, from))
  expect(leaving.every(([sound]) => sound === 'foot')).toBe(true)
})

test('every sound has its recording', () => {
  for (const file of Object.values(FILES).flat())
    expect(existsSync(`public${file}`), file).toBe(true)
})

test('a pawn climbs with every step, and the stone it leaves sinks', () => {
  const before = collapsi.create(5, 2, SIMPLE)
  const move = collapsi.movesOf(before, before.turn).find((action) => action.type === 'move')!
  const result = collapsi.play(before, before.turn, move)
  if (!result.ok) throw new Error(result.reason)
  const cues = collapsiCues(collapsi.viewFor(before, 0), collapsi.viewFor(result.state, 0))
  const steps = result.state.path!.tiles.length - 1
  const notes = cues.filter(([sound]) => sound === 'step').map(([, , pitch]) => pitch)
  expect(notes).toEqual([0, 2, 4, 7].slice(0, steps))
  expect(cues.filter(([sound]) => sound === 'sink')).toHaveLength(1)
  // Somebody is ready for the next round. The views come from the network, so nothing is the same object.
  const after = collapsi.viewFor(result.state, 0)
  expect(collapsiCues(after, structuredClone(after))).toEqual([])
})

test('new stones and new hands are shuffled once', () => {
  const stones = collapsi.viewFor(collapsi.create(5, 2, SIMPLE), 0)
  expect(collapsiCues({ ...stones, step: 'scored' }, stones)).toEqual([['shuffle', 0]])
  expect(collapsiCues(stones, stones)).toEqual([])

  const heroes = duels.viewFor(duels.create(5, 2, PLAIN_DUEL), 0)
  expect(heroes.step).toBe('pick')
  expect(duelsCues(heroes, { ...heroes, step: 'act' })).toEqual([['shuffle', 0]])
  expect(duelsCues(heroes, heroes)).toEqual([])
})
