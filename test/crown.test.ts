import { expect, test } from 'vitest'

import { card } from '#/games/cards'
import { crown, growStack, zoneValue, type CrownState } from '#/games/crown'

import { expectComplete, expectSecret, ids, playOut } from './playout'

test('random duels end, keep every card and every secret', () => {
  for (let seed = 1; seed <= 40; seed++)
    playOut(crown, { seed, seats: 2, options: {} }, (s) => {
      const [me, foe] = s.players
      const cards = s.players.flatMap((p) => [
        ...p.hand,
        ...p.weapons,
        ...p.armor,
        ...Object.values(p.placed).flat(),
        ...p.corruption.map((c) => c.card),
      ])
      expectComplete(ids([...s.deck, ...s.discard, ...cards]), 40)
      const reported = JSON.stringify(s.report)
      const secret = [
        ...s.deck,
        ...foe.hand,
        ...foe.placed.attack,
        ...foe.placed.spell,
        ...foe.corruption.map((c) => c.card),
        ...me.corruption.filter((c) => c.secret).map((c) => c.card),
      ]
      expectSecret(
        crown.viewFor(s, 0),
        secret.filter(({ id }) => !reported.includes(`"${id}"`)),
      )
    })
})

const duel = (a: Partial<CrownState['players'][0]>, b: Partial<CrownState['players'][0]>) => {
  const s = crown.create(1, 2, {})
  Object.assign(s.players[0], { hand: [] }, a)
  Object.assign(s.players[1], { hand: [card(1, 'hearts')] }, b)
  return { ...s, turn: 0 as const, deck: s.deck.filter((c) => c.rank > 1) }
}

test('stacks grow upwards and break above a lower card', () => {
  expect(ids(growStack([card(4, 'clubs'), card(9, 'clubs')], [card(8, 'clubs')]))).toEqual([
    'clubs-4',
    'clubs-8',
  ])
  // The example of the publisher: 10 from the stack and a heart that counts twice.
  expect(zoneValue([card(6, 'clubs'), card(9, 'clubs')], [card(9, 'hearts')])).toBe(28)
})

test('a hit with a matching diamond takes two more health', () => {
  const start = duel(
    {
      hand: [card(7, 'diamonds'), card(1, 'diamonds')],
      weapons: [card(7, 'clubs')],
    },
    {
      armor: [card(5, 'spades')],
      placed: { attack: [], defense: [card(5, 'diamonds')], spell: [] },
    },
  )
  const result = crown.play(start, 0, { type: 'place', cardId: 'diamonds-7', zone: 'attack' })
  if (!result.ok) throw new Error(result.reason)
  expect(result.state.report?.[1]).toMatchObject({ lost: 3, drew: 2, fallen: 0 })
  const { players } = result.state
  expect(players[1]).toMatchObject({ royal: 1, damage: 0, armor: [] })
  // Two from the diamond and four for the Queen.
  expect(players[1].hand).toHaveLength(6)
  expect(result.state.turn).toBe(1)
})

test('spells', () => {
  const start = duel(
    {
      hand: [card(3, 'hearts'), card(1, 'diamonds')],
      placed: { attack: [], defense: [], spell: [card(5, 'diamonds')] },
    },
    { weapons: [card(5, 'clubs')], armor: [card(3, 'spades'), card(4, 'spades')] },
  )
  const result = crown.play(start, 0, { type: 'place', cardId: 'hearts-3', zone: 'spell' })
  if (!result.ok) throw new Error(result.reason)
  expect(result.state.report?.[0].siphoned).toBe(2)
  expect(ids(result.state.report?.[1].shattered ?? [])).toEqual(['clubs-5', 'spades-3'])
  const twice = duel(
    {
      hand: [card(3, 'hearts'), card(1, 'diamonds')],
      placed: { attack: [], defense: [], spell: [card(4, 'hearts')] },
    },
    {},
  )
  const none = crown.play(twice, 0, { type: 'place', cardId: 'hearts-3', zone: 'spell' })
  expect(none.ok && none.state.report?.[0].siphoned).toBe(0)
})

test('clubs and spades cast together leave neither attack nor defence', () => {
  const start = duel(
    {
      hand: [card(3, 'spades'), card(1, 'diamonds')],
      weapons: [card(9, 'clubs')],
      armor: [card(9, 'spades')],
      placed: { attack: [], defense: [], spell: [card(4, 'clubs')] },
    },
    { weapons: [card(2, 'clubs')] },
  )
  const result = crown.play(start, 0, { type: 'place', cardId: 'spades-3', zone: 'spell' })
  if (!result.ok) throw new Error(result.reason)
  expect(result.state.report?.[0]).toMatchObject({ strength: 0, block: 0, lost: 1 })
})

test('enough corruption fills the hand and costs two cards', () => {
  const corruption = [2, 3].map((rank) => ({ card: card(rank, 'clubs'), secret: false }))
  const start = duel({ hand: [card(4, 'clubs'), card(1, 'diamonds')], corruption }, {})
  const result = crown.play(start, 0, { type: 'place', cardId: 'clubs-4', zone: 'corruption' })
  if (!result.ok) throw new Error(result.reason)
  const me = result.state.players[0]
  expect(me).toMatchObject({ corrupt: true, corruption: [] })
  expect(me.hand).toHaveLength(6)
  expect(
    crown.play(result.state, 0, { type: 'place', cardId: me.hand[0]!.id, zone: 'corruption' }).ok,
  ).toBe(false)
})
