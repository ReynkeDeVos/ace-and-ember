import { expect, test } from 'vitest'

import { card, joker, type Card } from '#/games/cards'
import {
  cuttle,
  type CuttleAction,
  type CuttlePlace,
  type CuttlePlayer,
  type CuttleState,
} from '#/games/cuttle'
import { helps, newsOf } from '#/games/ui/cuttle-board'

import { expectComplete, expectSecret, ids, mustPlay, playOut } from './playout'

const place = (c: Card, owner: number, ...thieves: [Card, number][]): CuttlePlace => ({
  card: c,
  owner,
  thieves: thieves.map(([thief, seat]) => ({ card: thief, seat })),
})
const player = (hand: Card[], more: Partial<CuttlePlayer> = {}): CuttlePlayer => ({
  hand,
  points: [],
  royals: [],
  ...more,
})
const table = (players: CuttlePlayer[], more: Partial<CuttleState> = {}): CuttleState => ({
  ...cuttle.create(1, players.length, { jokers: false }),
  deck: [card(10, 'clubs'), card(9, 'clubs'), card(8, 'clubs')],
  players,
  ...more,
})
const act = (state: CuttleState, ...actions: CuttleAction[]) => mustPlay(cuttle, state, ...actions)
const pass: CuttleAction = { type: 'counter', cardId: null }

test(
  'random games of two, three and four end, keep every card and every secret',
  { timeout: 40_000 },
  () => {
    for (const [seats, jokers] of [
      [2, false],
      [2, true],
      [3, false],
      [4, false],
    ] as const)
      for (let seed = 1; seed <= 25; seed++)
        playOut(cuttle, { seed, seats, options: { jokers } }, (s) => {
          const field = s.players.flatMap((p) => [
            ...p.hand,
            ...[...p.points, ...p.royals].flatMap((x) =>
              [x, ...x.thieves].map((held) => held.card),
            ),
          ])
          // The hand shows what a Four turns up, and the pile already holds the card that did it.
          const shown = s.step === 'seven' ? s.shown : []
          const flying = s.step === 'counter' || s.step === 'nine' || s.step === 'three'
          const pending = s.pending && flying ? [s.pending.card, ...s.pending.twos] : []
          const all = [...s.deck, ...shown, ...field, ...s.scrap, ...pending]
          expectComplete(ids(all), seats === 2 && !jokers ? 52 : 54)
          const told = JSON.stringify([s.events, s.shown])
          const glasses = s.players[0]!.royals.some((x) => x.card.rank === 8)
          const open = glasses || (seats === 2 && s.deck.length === 0)
          const hands = open ? [] : s.players.slice(1).flatMap((p) => p.hand)
          const secret = [...s.deck, ...hands].filter(({ id }) => !told.includes(`"${id}"`))
          expectSecret(cuttle.viewFor(s, 0), secret)
        })
  },
)

const scuttle = (cardId: string): CuttleAction => ({
  type: 'scuttle',
  cardId,
  targetId: 'hearts-7',
})

test('scuttling needs a higher card, the suit decides between equals', () => {
  const start = table([
    player([card(7, 'clubs'), card(7, 'spades')]),
    player([], { points: [place(card(7, 'hearts'), 1)] }),
  ])
  expect(cuttle.play(start, 0, scuttle('clubs-7')).ok).toBe(false)
  const done = act(start, scuttle('spades-7'))
  expect(done.players[1]!.points).toEqual([])
  expect(ids(done.scrap).toSorted()).toEqual(['hearts-7', 'spades-7'])
})

test('Kings lower the goal and win at once', () => {
  const points = [place(card(10, 'hearts'), 0), place(card(4, 'hearts'), 0)]
  const start = table([player([card(13, 'clubs')], { points }), player([])])
  expect(act(start, { type: 'royal', cardId: 'clubs-13' })).toMatchObject({
    phase: 'over',
    winner: 0,
  })
})

test('a Two stops an effect, a second Two saves it, a Queen forbids it', () => {
  const rival = player([card(2, 'spades'), card(3, 'spades')], {
    points: [place(card(10, 'hearts'), 1)],
  })
  const start = table([player([card(1, 'clubs'), card(2, 'clubs')]), rival])
  const asked = act(start, { type: 'oneOff', cardId: 'clubs-1' })
  expect(cuttle.turnOf(asked)).toBe(1)
  const stopped = act(asked, { type: 'counter', cardId: 'spades-2' })
  expect(cuttle.turnOf(stopped)).toBe(0)
  expect(act(stopped, pass).players[1]!.points).toHaveLength(1)
  const saved = act(stopped, { type: 'counter', cardId: 'clubs-2' }, pass)
  expect(saved.players[1]!.points).toEqual([])
  const guarded = table([
    player([card(1, 'clubs')], { royals: [place(card(12, 'clubs'), 0)] }),
    rival,
  ])
  expect(act(guarded, { type: 'oneOff', cardId: 'clubs-1' }).players[1]!.points).toEqual([])
})

test('a Queen guards against Jacks, two Queens guard each other', () => {
  const rival = (...queens: Card[]) =>
    player([], {
      points: [place(card(9, 'hearts'), 1)],
      royals: queens.map((queen) => place(queen, 1)),
    })
  const hand = player([card(11, 'clubs'), card(2, 'clubs')])
  const one = table([hand, rival(card(12, 'hearts'))])
  const steal = { type: 'steal', cardId: 'clubs-11', targetId: 'hearts-9', seat: 0 } as const
  expect(cuttle.play(one, 0, steal).ok).toBe(false)
  const scrap = { type: 'oneOff', cardId: 'clubs-2', targetId: 'hearts-12' } as const
  expect(cuttle.play(one, 0, scrap).ok).toBe(true)
  const two = table([hand, rival(card(12, 'hearts'), card(12, 'spades'))])
  expect(cuttle.play(two, 0, scrap).ok).toBe(false)
})

test('stolen cards go home when the thieves leave', () => {
  const stolen = place(card(9, 'hearts'), 0, [card(11, 'hearts'), 1])
  const start = table([player([card(6, 'clubs')]), player([], { points: [stolen] })])
  const done = act(start, { type: 'oneOff', cardId: 'clubs-6' })
  expect(done.players[0]!.points).toEqual([place(card(9, 'hearts'), 0)])
  expect(done.players[1]!.points).toEqual([])
})

test('Four, Five, Seven and Nine', () => {
  const hearts = [1, 3, 5, 6].map((rank) => card(rank, 'hearts'))
  let s = act(
    table([player([card(4, 'clubs')]), player(hearts)]),
    { type: 'oneOff', cardId: 'clubs-4', seat: 1 },
    pass,
    { type: 'choose', cardIds: ['hearts-1', 'hearts-3', 'hearts-5'] },
    { type: 'choose', cardIds: ['hearts-3', 'hearts-5'] },
  )
  expect(ids(s.players[1]!.hand)).toEqual(['hearts-1', 'hearts-6'])
  expect(s.events).toMatchObject([
    { type: 'discard', seat: 1, card: { id: 'hearts-3' } },
    { type: 'discard', seat: 1, card: { id: 'hearts-5' } },
  ])

  s = act(
    table([player([card(5, 'clubs'), card(13, 'clubs')]), player([])]),
    { type: 'oneOff', cardId: 'clubs-5' },
    { type: 'choose', cardIds: ['clubs-13'] },
  )
  expect(s.players[0]!.hand).toHaveLength(3)

  s = act(table([player([card(7, 'clubs')]), player([])]), { type: 'oneOff', cardId: 'clubs-7' })
  expect(ids(s.shown)).toEqual(['clubs-10', 'clubs-9'])
  s = act(s, { type: 'points', cardId: 'clubs-10' })
  expect(s.deck[0]?.id).toBe('clubs-9')

  const rival = player([], { points: [place(card(10, 'hearts'), 1)] })
  s = act(table([player([card(9, 'spades')]), rival]), {
    type: 'oneOff',
    cardId: 'spades-9',
    targetId: 'hearts-10',
  })
  expect(s.deck[0]?.id).toBe('hearts-10')
})

const steal = (cardId: string, targetId: string) =>
  ({ type: 'steal', cardId, targetId, seat: 0 }) as const

test.each([2, 3, 4])('with %i players the third pass in a row is the last one', (seats) => {
  let state = table(
    Array.from({ length: seats }, () => player([card(2, 'clubs')])),
    { deck: [] },
  )
  state = act(state, { type: 'draw' }, { type: 'draw' })
  expect(state.phase).toBe('playing')
  state = act(state, { type: 'draw' })
  expect(state).toMatchObject({ phase: 'over', winner: null })
  expect(cuttle.outcomeFor(state, 1)).toBe('draw')
})

const jokersIn = ({ deck, players }: CuttleState) =>
  [...deck, ...players.flatMap(({ hand }) => hand)].filter(({ rank }) => rank === 0)

test('two players can play with Jokers, and everything else stays as it is for two', () => {
  expect(jokersIn(cuttle.create(1, 2, { jokers: false }))).toHaveLength(0)
  const start = cuttle.create(1, 2, { jokers: true })
  expect(jokersIn(start)).toHaveLength(2)
  expect(start.players.map(({ hand }) => hand.length)).toEqual([5, 6])
  const thief = table([player([joker(1)]), player([], { royals: [place(card(13, 'hearts'), 1)] })])
  const stolen = act(thief, { type: 'steal', cardId: joker(1).id, targetId: 'hearts-13', seat: 0 })
  expect(stolen.players[0]!.royals.map((x) => x.card.id)).toEqual(['hearts-13'])
})

test('Cutthroat: a Joker steals a royal, and points through the Jack on top of them', () => {
  const kings = player([], { royals: [place(card(13, 'hearts'), 1)] })
  const thief = player([], { points: [place(card(9, 'hearts'), 0, [card(11, 'hearts'), 2])] })
  const start = table([player([joker(1), joker(2)]), kings, thief])
  const crowned = act(start, steal('joker-1', 'hearts-13'))
  expect(crowned.players[0]!.royals[0]?.card.id).toBe('hearts-13')
  // Nine points and one King are enough for three players.
  const won = act({ ...crowned, turn: 0 }, steal('joker-2', 'hearts-11'))
  expect(won).toMatchObject({ phase: 'over', winner: 0 })
})

test('Teams: a Jack gives points to the partner, a Nine sends a royal back', () => {
  const rival = player([card(9, 'clubs')], { points: [place(card(10, 'hearts'), 1)] })
  const partner = player([], {
    points: [place(card(10, 'spades'), 2), place(card(1, 'spades'), 2)],
  })
  const start = table([player([card(11, 'clubs')]), rival, partner, player([card(3, 'clubs')])])
  const gift = { type: 'steal', cardId: 'clubs-11', targetId: 'hearts-10', seat: 2 } as const
  const asked = act(start, gift)
  expect(asked.step).toBe('nine')
  expect(cuttle.turnOf(asked)).toBe(1)
  const back = act(asked, { type: 'counter', cardId: 'clubs-9' })
  expect(ids(back.players[0]!.hand)).toEqual(['clubs-11'])
  const won = act(asked, pass, pass)
  expect(won.winner).toBe(2)
  expect(cuttle.outcomeFor(won, 0)).toBe('won')
  expect(cuttle.outcomeFor(won, 1)).toBe('lost')
})

test('a Three never brings back another Three', () => {
  const s = table([player([card(3, 'clubs')]), player([])], { scrap: [card(3, 'hearts')] })
  const three: CuttleAction = { type: 'oneOff', cardId: 'clubs-3' }
  expect(cuttle.play(s, 0, three).ok).toBe(false)
  const more = act({ ...s, scrap: [...s.scrap, card(4, 'hearts')] }, three)
  expect(cuttle.movesOf(more)).toEqual([{ type: 'choose', cardIds: ['hearts-4'] }])
  const back = act(more, { type: 'choose', cardIds: ['hearts-4'] })
  expect(back.events).toMatchObject([{ type: 'recover', seat: 0, card: { id: 'hearts-4' } }])
})

test('a full hand may still draw, and throws away what is too much at the end of the turn', () => {
  const full = [2, 3, 4, 6, 7, 8, 9].map((rank) => card(rank, 'hearts'))
  const drawn = act(table([player([...full, card(13, 'hearts')]), player([])]), { type: 'draw' })
  expect(drawn).toMatchObject({ step: 'limit', turn: 0 })
  const after = act(drawn, { type: 'choose', cardIds: ['hearts-2'] })
  expect(after).toMatchObject({ step: 'main', turn: 1 })
  expect(after.players[0]!.hand).toHaveLength(8)
  expect(ids(after.scrap)).toEqual(['hearts-2'])
  expect(after.events).toEqual([
    { type: 'discard', seat: 0, card: card(2, 'hearts'), target: null },
  ])
  expect(newsOf(cuttle.viewFor(after, 1), () => 'Mia')).toBe('Mia discards the 2 of Hearts.')
  // A Five draws its three cards first.
  const five = act(
    table([player([...full, card(5, 'hearts')]), player([])]),
    { type: 'oneOff', cardId: 'hearts-5' },
    { type: 'choose', cardIds: ['hearts-2'] },
  )
  expect(five.step).toBe('limit')
  expect(five.players[0]!.hand).toHaveLength(9)
})

/** Everything that this card may aim at. */
const aimsOf = (state: CuttleState, cardId: string) =>
  cuttle
    .movesOf(state)
    .flatMap((move) =>
      move.type === 'oneOff' && move.cardId === cardId && move.targetId ? [move.targetId] : [],
    )

test('a Two or a Nine takes the thief alone, or the stolen card with the thief on it', () => {
  const points = player([], { points: [place(card(10, 'spades'), 0, [card(11, 'clubs'), 1])] })
  const start = table([player([card(9, 'diamonds'), card(2, 'clubs')]), points])
  expect(aimsOf(start, 'diamonds-9')).toEqual(['clubs-11', 'spades-10'])
  // Points themselves are safe from a Two.
  expect(aimsOf(start, 'clubs-2')).toEqual(['clubs-11'])
  const nine = { type: 'oneOff', cardId: 'diamonds-9' } as const
  const whole = act(start, { ...nine, targetId: 'spades-10' })
  expect(whole.deck[0]?.id).toBe('spades-10')
  expect(ids(whole.scrap)).toEqual(['diamonds-9', 'clubs-11'])
  const alone = act(start, { ...nine, targetId: 'clubs-11' })
  expect(alone.deck[0]?.id).toBe('clubs-11')
  expect(ids(alone.players[0]!.points.map((p) => p.card))).toEqual(['spades-10'])
})

test('a stolen Queen guards the Joker on top of her, but not herself', () => {
  const queen = player([], { royals: [place(card(12, 'hearts'), 0, [joker(1), 1])] })
  const start = table([player([card(2, 'clubs')]), queen, player([])])
  expect(aimsOf(start, 'clubs-2')).toEqual(['hearts-12'])
  const done = act(start, { type: 'oneOff', cardId: 'clubs-2', targetId: 'hearts-12' })
  expect(ids(done.scrap)).toEqual(['clubs-2', 'joker-1', 'hearts-12'])
})

test('the news name the stolen card when it is the target, and the thief when only that one is', () => {
  const ten = player([], { points: [place(card(10, 'spades'), 0, [card(11, 'clubs'), 1])] })
  const start = table([player([card(9, 'hearts')]), ten, player([])])
  const aim = (targetId: string) =>
    act(start, { type: 'oneOff', cardId: 'hearts-9', targetId }).events.find(
      ({ type }) => type === 'oneOff',
    )?.target?.id
  expect(aim('spades-10')).toBe('spades-10')
  expect(aim('clubs-11')).toBe('clubs-11')
})

test('a Three from a Seven cannot count on the Seven, a Four may aim at an empty hand', () => {
  const deck = [card(3, 'spades'), card(4, 'hearts'), card(5, 'hearts')]
  const shown = act(table([player([card(7, 'clubs')]), player([])], { deck }), {
    type: 'oneOff',
    cardId: 'clubs-7',
  })
  const casts = cuttle.movesOf(shown).filter((move) => move.type === 'oneOff')
  expect(casts).toEqual([{ type: 'oneOff', cardId: 'hearts-4', seat: 1 }])
})

test('the hint for a card that a Nine may answer says whom it helps', () => {
  for (const rank of [8, 12, 13]) {
    expect(helps(rank, 'Mia')).toContain('Mia')
  }
  expect(helps(13, 'Mia')).toBe('Lowers Mia’s goal.')
})
