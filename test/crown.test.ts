import { expect, test } from 'vitest'

import { card } from '#/games/cards'
import { crownTalk } from '#/games/chatter'
import {
  crown,
  growStack,
  PLAIN_CROWN,
  zoneValue,
  type CrownAction,
  type CrownState,
  type Zone,
  stepsSince,
} from '#/games/crown'
import { crownCues } from '#/games/cues'
import { newsOf } from '#/games/ui/crown-board'

import { expectComplete, expectSecret, ids, mustPlay, playOut } from './playout'

function place(start: CrownState, cardId: string, zone: Zone) {
  const action: CrownAction = { type: 'place', cardId, zone }
  return mustPlay(crown, start, action)
}
test('random duels end, keep every card and every secret', () => {
  for (let seed = 1; seed <= 40; seed++)
    playOut(crown, { seed, seats: 2, options: { standAside: seed % 2 === 0 } }, (s) => {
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
  const s = crown.create(1, 2, PLAIN_CROWN)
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
  const state = place(start, 'diamonds-7', 'attack')
  expect(state.report?.[1]).toMatchObject({ lost: 3, drew: 2, fallen: 0 })
  const { players } = state
  expect(players[1]).toMatchObject({ royal: 1, damage: 0, armor: [] })
  // Two from the diamond and four for the Queen.
  expect(players[1].hand).toHaveLength(6)
  expect(state.turn).toBe(1)
})

test('spells', () => {
  const start = duel(
    {
      hand: [card(3, 'hearts'), card(1, 'diamonds')],
      placed: { attack: [], defense: [], spell: [card(5, 'diamonds')] },
    },
    { weapons: [card(5, 'clubs')], armor: [card(3, 'spades'), card(4, 'spades')] },
  )
  const state = place(start, 'hearts-3', 'spell')
  expect(state.report?.[0].siphoned).toBe(2)
  expect(ids(state.report?.[1].shattered ?? [])).toEqual(['clubs-5', 'spades-3'])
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
  const state = place(start, 'spades-3', 'spell')
  expect(state.report?.[0]).toMatchObject({ strength: 0, block: 0, lost: 1 })
})

test('enough corruption fills the hand and costs two cards', () => {
  const corruption = [2, 3].map((rank) => ({ card: card(rank, 'clubs'), secret: false }))
  const start = duel({ hand: [card(4, 'clubs'), card(1, 'diamonds')], corruption }, {})
  const state = place(start, 'clubs-4', 'corruption')
  const me = state.players[0]
  expect(me).toMatchObject({ corrupt: true, corruption: [] })
  expect(me.hand).toHaveLength(6)
  expect(
    crown.play(state, 0, { type: 'place', cardId: me.hand[0]!.id, zone: 'corruption' }).ok,
  ).toBe(false)
})

test('the Jester comes first, and every heart is cast before any diamond', () => {
  const start = duel(
    {
      hand: [card(2, 'hearts'), card(1, 'diamonds')],
      placed: { attack: [], defense: [], spell: [card(5, 'diamonds')] },
    },
    {
      weapons: [card(5, 'clubs')],
      placed: { attack: [], defense: [], spell: [card(4, 'hearts')] },
    },
  )
  // One card is left, and both want it. The weapon is not broken yet, so nobody can draw it.
  const last = { ...start, jester: 1 as const, deck: [card(9, 'hearts')], discard: [] }
  const { report, players } = place(last, 'hearts-2', 'spell')
  expect(players[1].corruption[0]?.card.id).toBe('hearts-9')
  expect(report?.[1]).toMatchObject({ siphoned: 1, shattered: [{ id: 'clubs-5' }] })
  // The cards of the hands were thrown away before, so they are shuffled for the second one.
  expect(report?.[0].siphoned).toBe(1)
})

test('cards that do nothing are thrown away before the fight, so they can be drawn in it', () => {
  const start = duel(
    {
      hand: [card(4, 'hearts'), card(1, 'diamonds')],
      armor: [card(5, 'spades')],
      placed: {
        attack: [],
        defense: [card(3, 'clubs'), card(5, 'diamonds'), card(6, 'diamonds')],
        spell: [card(2, 'hearts')],
      },
    },
    { hand: [], weapons: [card(10, 'clubs')] },
  )
  const state = place({ ...start, deck: [], discard: [] }, 'hearts-4', 'spell')
  // Three are due. One comes from the hand, the others are the wrong club and both equal spells.
  expect(state.report?.[0].drew).toBe(3)
})

/** Ends the round with a harmless card, so only the question whether to stand aside is left. */
const askAside = (
  a: Partial<CrownState['players'][0]>,
  b: Partial<CrownState['players'][0]>,
  rest: Partial<CrownState> = {},
) => {
  const start = duel({ hand: [card(1, 'spades'), card(1, 'diamonds')], ...a }, b)
  return place({ ...start, standAside: true, ...rest }, 'spades-1', 'attack')
}

test('a lower royal may stand aside for two cards per health, and then the round goes on', () => {
  const asked = askAside(
    { damage: 1, weapons: [card(9, 'clubs')] },
    { royal: 1, armor: [card(10, 'spades')] },
  )
  expect(asked).toMatchObject({ phase: 'aside', turn: 0, round: 2 })
  // Nobody draws before the answer.
  expect(asked.players.map(({ hand }) => hand.length)).toEqual([0, 0])
  expect(crown.play(asked, 1, { type: 'aside', go: true }).ok).toBe(false)
  expect(crown.play(asked, 0, { type: 'place', cardId: 'clubs-9', zone: 'attack' }).ok).toBe(false)

  const gone = mustPlay(crown, asked, { type: 'aside', go: true })
  expect(gone.players[0]).toMatchObject({ royal: 1, damage: 0, weapons: [] })
  // 2 cards for each of 2 health, and 4 for the Queen.
  expect(gone.players[0].hand).toHaveLength(8)
  expect(gone.players[1].hand).toHaveLength(4)
  expect(gone).toMatchObject({
    phase: 'playing',
    turn: 0,
    round: 2,
    stepped: [{ side: 0, royal: 0, drew: 4 }],
  })

  const stayed = mustPlay(crown, asked, { type: 'aside', go: false })
  expect(stayed.players[0]).toMatchObject({ royal: 0, damage: 1 })
  expect(stayed.players[0].hand).toHaveLength(3)
  expect(stayed).toMatchObject({ phase: 'playing', stepped: [] })
})

test('a Jack may stand aside twice against a King, and equal royals never', () => {
  const first = askAside({}, { royal: 2 })
  const second = mustPlay(crown, first, { type: 'aside', go: true })
  expect(second).toMatchObject({ phase: 'aside', turn: 0 })
  const third = mustPlay(crown, second, { type: 'aside', go: true })
  expect(third.phase).toBe('playing')
  expect(third.players[0]).toMatchObject({ royal: 2, damage: 0 })
  // 6 for the Jack, 8 for the Queen and 5 for the King.
  expect(third.players[0].hand).toHaveLength(19)
  expect(askAside({ royal: 1 }, { royal: 1 }).phase).toBe('playing')
  expect(askAside({}, { royal: 1 }, { standAside: false }).phase).toBe('playing')
})

test('a duel from before the rule goes on without it', () => {
  const { standAside: _rule, stepped: _stepped, ...old } = crown.create(1, 2, PLAIN_CROWN)
  expect(crown.stateSchema.parse(old)).toMatchObject({ standAside: false, stepped: [] })
})

const view = (state: CrownState) => crown.viewFor(state, 1)
test('a Queen that stays after her Jack left is not told as another step', () => {
  const asked = askAside({}, { royal: 2 })
  const queen = mustPlay(crown, asked, { type: 'aside', go: true })
  const stayed = mustPlay(crown, queen, { type: 'aside', go: false })
  expect(stepsSince(view(asked), view(queen))).toMatchObject([{ royal: 0, drew: 6 }])
  expect(stepsSince(view(queen), view(stayed))).toEqual([])
  // No fight is heard again, only the cards that are drawn.
  expect(crownCues(view(queen), view(stayed))).toEqual([['slide', 0]])
  // The other side can still read about the Jack.
  expect(view(stayed).stepped).toHaveLength(1)
})

test('corruption that waited for the answer is told after it', () => {
  const corruption = [2, 3, 4, 5, 6].map((rank) => ({ card: card(rank, 'hearts'), secret: false }))
  const asked = askAside(
    { corrupt: true, hand: [1, 2, 3].map((rank) => card(rank, rank > 1 ? 'diamonds' : 'spades')) },
    { royal: 2, corruption },
  )
  expect(asked.players[0].corrupt).toBe(false)
  const stayed = mustPlay(crown, asked, { type: 'aside', go: false })
  const [before, after] = [crown.viewFor(asked, 0), crown.viewFor(stayed, 0)]
  expect(newsOf(before, after, (seat) => `Player ${seat}`)).toMatch(
    /stays\. Corruption breaks out for Player 1\.$/,
  )
  expect(crownTalk(before, after)).toHaveLength(1)
})
