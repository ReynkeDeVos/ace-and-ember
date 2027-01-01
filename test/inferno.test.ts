import { expect, test } from 'vitest'

import { infernoMind } from '#/bots/inferno'
import { FIVE_SUITS, joker, range } from '#/games/cards'
import {
  canJoin,
  card,
  createInferno,
  deckOf,
  defeatedCount,
  ENEMIES,
  fullStrength,
  healthOf,
  helperSuits,
  immunitiesOf,
  incomingDamage,
  infernoSchema,
  JESTER_SUITS,
  maxHand,
  playBlocked,
  playInferno,
  previewAttack,
  ROYALS,
  shieldOf,
  sumOf,
  turnsOf,
  viewFor,
  type InfernoAction,
  type InfernoCard,
  type InfernoState,
} from '#/games/inferno'
import { effects, previewPiles } from '#/games/ui/inferno-board'
import { withSuit } from '#/games/ui/inferno-choices'

const suitOf = (name: string) =>
  FIVE_SUITS.find((suit) => suit.startsWith({ M: 'st', S: 'sp' }[name] ?? name.toLowerCase()))!
/** "M7 S11 J" */
const cards = (text: string): InfernoCard[] =>
  text
    .split(' ')
    .filter(Boolean)
    .map((name) => (name === 'J' ? joker(1) : card(Number(name.slice(1)), suitOf(name.charAt(0)))))
const one = (text: string) => cards(text)[0]!
const ids = (text: string) => cards(text).map(({ id }) => id)
const names = (list: readonly InfernoCard[]) => list.map(({ id }) => id)

/** A table in which the given cards lie where the test needs them, and no others. */
const table = (over: Partial<InfernoState>, players = over.hands?.length ?? 1): InfernoState => ({
  ...createInferno(1, players),
  enemy: one('H11'),
  helpers: [],
  tavern: [],
  ...over,
})
function play(state: InfernoState, action: InfernoAction, player = turnsOf(state)[0]!) {
  const result = playInferno(state, player, action)
  if (!result.ok) throw new Error(result.reason)
  return result.state
}
const attack = (state: InfernoState, text: string) =>
  play(state, { type: 'attack', cardIds: ids(text) })
const reasonOf = (state: InfernoState, action: InfernoAction, player = turnsOf(state)[0]!) => {
  const result = playInferno(state, player, action)
  return result.ok ? null : result.reason
}
const allCards = (state: InfernoState) => [
  ...state.hands.flat(),
  ...state.tavern,
  ...state.castle,
  ...state.discard,
  ...state.banished,
  ...state.zone,
  ...state.seen,
  ...state.helpers,
  ...(state.phase === 'won' ? [] : [state.enemy]),
  ...(state.jester ? [state.jester] : []),
  ...(state.forming?.cards ?? []),
  ...state.played.flatMap((done) => (done.as ? [] : done.cards)),
]

test.each([
  [1, 8, 37],
  [2, 7, 37],
  [3, 6, 33],
  [4, 5, 31],
])('the table for %i players', (players, hand, tavern) => {
  const state = createInferno(7, players)
  expect(state.hands.map(({ length }) => length)).toEqual(Array(players).fill(hand))
  expect(state.tavern).toHaveLength(tavern)
  const order = [state.enemy, ...state.castle]
  expect(order.map(({ rank }) => rank)).toEqual([11, 12, 13].flatMap((rank) => Array(5).fill(rank)))
  expect([4, 9, 14].map((place) => order[place]?.suit)).toEqual(['stars', 'stars', 'stars'])
  const jesters = allCards(state).filter(({ rank }) => rank === 0)
  expect(jesters).toHaveLength(players === 1 ? 0 : 1)
})

test('alone five helpers of five suits lie beside the table', () => {
  for (const seed of range(1, 20)) {
    const { helpers } = createInferno(seed)
    expect(helpers.map(({ rank }) => rank)).toEqual([2, 3, 4, 5, 6])
    expect(new Set(helpers.map(({ suit }) => suit)).size).toBe(5)
  }
})

test('royals of stars have ten more health', () => {
  expect(['H11', 'H12', 'H13', 'M11', 'M12', 'M13'].map((name) => healthOf(one(name)))).toEqual([
    20, 30, 40, 30, 40, 50,
  ])
})

test('which cards can be played together', () => {
  for (const fine of [
    'C9',
    'C1',
    'C1 H1',
    'C1 H10',
    'C1 M13',
    'C6 H6',
    'C4 H4 S4',
    'C3 H3 S3 D3',
    'C2 H2 S2 D2 M2',
  ])
    expect(playBlocked(cards(fine)), fine).toBeNull()
  for (const bad of ['', 'C7 H7', 'C5 H5 S5', 'C4 H4 S4 D4', 'C2 H3', 'C1 H2 D2', 'J C2', 'J C1'])
    expect(playBlocked(cards(bad)), bad).not.toBeNull()
})

test('a hit grows with the cards in the zone, and one more comes every turn', () => {
  let state = table({ hands: [cards('C3 D10 H2 H9'), cards('S4')], discard: cards('H10') })
  state = attack(state, 'C3')
  expect(state).toMatchObject({ phase: 'suffer', damage: 6 })
  state = play(state, { type: 'suffer', cardIds: ids('H9 H2') })
  // The last card discarded lies on top, and the enemy takes it.
  expect(names(state.zone)).toEqual(ids('H2'))
  expect(names(state.discard)).toEqual(ids('H10 H9'))
  expect(fullStrength(state)).toBe(12)
  expect(state).toMatchObject({ phase: 'play', turn: 1 })
})

test('nobody discards more than they need, and the order counts', () => {
  const state = table({ hands: [cards('C10 C2 C3')], phase: 'suffer' })
  expect(reasonOf(state, { type: 'suffer', cardIds: ids('C10 C2') })).toMatch(/more than you need/)
  expect(reasonOf(state, { type: 'suffer', cardIds: ids('C2 C3') })).toMatch(/worth 10/)
  expect(names(play(state, { type: 'suffer', cardIds: ids('C2 C10') }).zone)).toEqual(ids('C10'))
})

test('a full hand satisfies any hit, and a smaller one does not', () => {
  const hands = [cards('C2 H2 D2 S2 M2 C1 H1'), cards('C9')]
  const enemy = one('H13')
  const start = table({ enemy, hands, yielded: [false, false] })
  const hit = play(start, { type: 'yield' })
  expect(hit.phase).toBe('suffer')
  const after = play(hit, { type: 'suffer', cardIds: ids('C2 H2 D2 S2 M2 C1 H1') })
  expect(after.events[0]).toMatchObject({ type: 'suffered', feigned: true })
  expect(after).toMatchObject({ phase: 'play', turn: 1 })
  // It may also be worth more than the hit takes, so the enemy only gets an animal.
  const rich = table({ hands: [cards('C10 C9 H8 D7 S6 H5 C1'), cards('C9')], phase: 'suffer' })
  const dead = play(rich, { type: 'suffer', cardIds: ids('C10 C9 H8 D7 S6 H5 C1') })
  expect(dead.events[0]).toMatchObject({ type: 'suffered', feigned: true })
  expect(names(dead.zone)).toEqual(ids('C1'))
  const few = table({ enemy, hands: [hands[0]!.slice(1), hands[1]!] })
  expect(play(few, { type: 'yield' }).phase).toBe('lost')
})

test('a fully blocked hit still feeds the enemy', () => {
  const state = attack(table({ hands: [cards('S10 C2')], discard: cards('D4 D3') }), 'S10')
  expect(names(state.zone)).toEqual(ids('D3'))
  expect(state.events.map(({ type }) => type)).toEqual(['formed', 'attack', 'blocked', 'fed'])
  expect(incomingDamage(state)).toBe(3)
})

test('a fallen enemy gives its zone back and nobody feeds the next one', () => {
  const state = attack(
    table({
      hands: [cards('C10 C2')],
      zone: cards('D4'),
      damage: 5,
      discard: cards('D9'),
      played: [{ player: 0, cards: cards('S5') }],
    }),
    'C10',
  )
  expect(names(state.discard)).toEqual(ids('D9 H11 D4 S5 C10'))
  expect(state).toMatchObject({ zone: [], played: [], damage: 0, turn: 0, phase: 'play' })
})

test('an exact hit brings the royal onto the tavern', () => {
  const state = attack(table({ hands: [cards('C10 C2')] }), 'C10')
  expect(names(state.tavern)).toEqual(ids('H11'))
})

test('a mage looks at as many cards as the attack is worth and adds one of them', () => {
  const tavern = cards('H9 J C5 D2')
  const start = table({ enemy: one('S11'), hands: [cards('M3 C2 D10')], tavern })
  const looks = attack(start, 'M3')
  expect(looks).toMatchObject({ phase: 'choose', turn: 0 })
  expect(names(looks.seen)).toEqual(ids('H9 J C5'))
  expect(reasonOf(looks, { type: 'choose', cardId: joker(1).id })).not.toBeNull()
  const after = play(looks, { type: 'choose', cardId: 'clubs-5' })
  // 3 and 5 make 8, and the club doubles all of it.
  expect(after.damage).toBe(16)
  expect(names(after.discard)).toEqual(ids('H9 J'))
  expect(names(after.tavern)).toEqual(ids('D2'))
  expect(names(after.played[0]!.cards)).toEqual(ids('M3 C5'))
})

test('the player decides which of the other cards lies on top, and the enemy gets it', () => {
  const start = table({
    enemy: one('H12'),
    hands: [cards('M6 C2')],
    played: [{ player: 0, cards: cards('S10 S9') }],
    tavern: cards('D4 C2 S5 H9'),
  })
  const looks = attack(start, 'M6')
  const choice = { type: 'choose', cardId: 'hearts-9' } as const
  expect(names(play(looks, choice).zone), 'the weakest by itself').toEqual(ids('C2'))
  const after = play(looks, { ...choice, topId: 'spades-5' })
  expect(names(after.zone)).toEqual(ids('S5'))
  expect(names(after.discard)).toEqual(ids('D4 C2'))
  for (const topId of ['hearts-9', 'clubs-10'])
    expect(reasonOf(looks, { ...choice, topId })).not.toBeNull()
})

test('alone you can choose the helpers, and they are not in the tavern', () => {
  const suits = ['clubs', 'stars', 'spades', 'hearts', 'diamonds'] as const
  const state = createInferno(3, 1, [...suits])
  expect(names(state.helpers)).toEqual(ids('C2 M3 S4 H5 D6'))
  expect(new Set(names(allCards(state))).size).toBe(allCards(state).length)
  // A suit that is taken changes places, so the choice always follows the rule.
  expect(withSuit([...suits], 0, 'hearts')).toEqual([
    'hearts',
    'stars',
    'spades',
    'clubs',
    'diamonds',
  ])
  expect(helperSuits.safeParse(['clubs', 'clubs', 'spades', 'hearts', 'stars']).success).toBe(false)
})

test('a second mage looks again with its own strength only', () => {
  const tavern = cards('M2 H9 C5 D2 D3 D4')
  let state = attack(table({ enemy: one('S12'), hands: [cards('M3 C2 D10 H10')], tavern }), 'M3')
  state = play(state, { type: 'choose', cardId: 'stars-2' })
  expect(state.phase).toBe('choose')
  expect(names(state.seen)).toEqual(ids('D2 D3'))
  state = play(state, { type: 'choose', cardId: 'diamonds-3' })
  expect(state.damage).toBe(8)
})

test('the attack of a mage is banished with everything in it, also when it had no power', () => {
  const start = table({
    enemy: one('M11'),
    hands: [cards('M10 C2')],
    damage: 20,
    tavern: cards('C9'),
  })
  const state = attack(start, 'M10')
  expect(names(state.banished)).toEqual(ids('M10'))
  expect(names(state.discard)).toEqual([])
  expect(names(state.tavern)).toEqual(ids('M11 C9'))
})

test('a mage without anything to choose from just attacks', () => {
  const state = attack(table({ hands: [cards('M3 C10')], tavern: [joker(1)] }), 'M3')
  expect(state).toMatchObject({ phase: 'suffer', damage: 3, forming: null })
  expect(names(state.discard)).toEqual([joker(1).id])
})

test('enemies are immune to their own suit, those of stars also to the suits in their zone', () => {
  expect(immunitiesOf({ enemy: one('H11'), zone: cards('C2 S3') })).toEqual(['hearts'])
  const board = table({ enemy: one('M11'), zone: cards('C2 S3 J') })
  expect(immunitiesOf(board)).toEqual(['stars', 'clubs', 'spades'])
  expect(previewAttack(board, cards('C4'))).toMatchObject({ damage: 4, blocked: ['clubs'] })
})

test('a royal of stars that becomes immune to spades ignores the old ones, except with a Jester', () => {
  const plain = { player: 0, cards: cards('S4') }
  const free = { player: 0, cards: cards('S5 J') }
  const board = table({ enemy: one('M11'), played: [plain, free] })
  expect(shieldOf(board)).toBe(9)
  expect(shieldOf({ ...board, zone: cards('S2') })).toBe(5)
})

test('kinfolk of the others can join an attack before it counts', () => {
  const start = table({
    enemy: one('S12'),
    hands: [cards('C4 C10 H10'), cards('D4 H9'), cards('H4 M4')],
    tavern: cards('S2 S3'),
  })
  const formed = attack(start, 'C4')
  expect(formed).toMatchObject({ phase: 'join', waiting: [1, 2], damage: 0 })
  // Only whoever is asked knows about it.
  expect(viewFor(formed, 0).waiting).toEqual([])
  expect(viewFor(formed, 2).waiting).toEqual([2])
  expect(reasonOf(formed, { type: 'join', cardIds: ids('H9') }, 1)).not.toBeNull()
  const joined = play(formed, { type: 'join', cardIds: ids('D4') }, 1)
  expect(joined).toMatchObject({ phase: 'join', waiting: [2] })
  const done = play(joined, { type: 'pass' }, 2)
  expect(done).toMatchObject({ damage: 16, phase: 'suffer', turn: 0 })
  expect(done.events.map(({ type }) => type)).toEqual(['joined', 'attack'])
  // With two cards more there is no room for another.
  expect(play(formed, { type: 'join', cardIds: ids('H4 M4') }, 2).phase).not.toBe('join')
})

test('nobody is asked who has nothing to add', () => {
  const hands = [cards('C7 C1 C10'), cards('D7 D1')]
  expect(attack(table({ hands }), 'C7').phase).toBe('suffer')
  expect(attack(table({ hands }), 'C1').phase).toBe('suffer')
  expect(canJoin({ cards: cards('J C3') }, cards('D3'))).toBe(true)
})

test('anybody may take the Jester, and the attack with it ignores immunity', () => {
  const start = table({
    enemy: one('S11'),
    hands: [cards('J C10'), cards('S6 H10'), cards('D2')],
  })
  const asked = attack(start, 'J')
  expect(asked).toMatchObject({ phase: 'claim', waiting: [1, 2, 0], turn: 0 })
  const passed = play(asked, { type: 'pass' }, 2)
  const taken = play(passed, { type: 'claim' }, 1)
  expect(taken).toMatchObject({ phase: 'play', turn: 1, waiting: [] })
  expect(reasonOf(taken, { type: 'yield' })).toMatch(/has to attack/)
  const after = attack(taken, 'S6')
  expect(shieldOf(after)).toBe(6)
  expect(incomingDamage(after)).toBe(4)
  // Spades without the Jester still do nothing.
  expect(shieldOf({ ...after, played: [...after.played, { player: 2, cards: cards('S9') }] })).toBe(
    6,
  )
  expect(after.jester).toBeNull()
})

test('a Jester that nobody wants stays with whoever played it', () => {
  let state = attack(table({ hands: [cards('J C10'), cards('S6')] }), 'J')
  state = play(play(state, { type: 'pass' }, 1), { type: 'pass' }, 0)
  expect(state).toMatchObject({ phase: 'play', turn: 0 })
  state = attack(table({ hands: [cards('J'), cards('S6')] }), 'J')
  expect(state.waiting).toEqual([1])
  expect(play(state, { type: 'pass' }, 1)).toMatchObject({ phase: 'play', turn: 1 })
  expect(attack(table({ hands: [cards('J'), []] }), 'J').phase).toBe('lost')
})

test('alone a helper joins an attack with its own number', () => {
  const start = table({ hands: [cards('C4 C5 D10')], helpers: cards('H4 S5') })
  expect(reasonOf(start, { type: 'attack', cardIds: ids('H4') })).not.toBeNull()
  expect(reasonOf(start, { type: 'attack', cardIds: ids('C4 S5') })).not.toBeNull()
  const state = attack(start, 'C4 H4')
  expect(state.damage).toBe(16)
  expect(names(state.helpers)).toEqual(ids('S5'))
})

test('alone a Jester attacks with 8 as any suit but stars, twice', () => {
  const start = table({ enemy: one('S11'), hands: [cards('C2 D2')] })
  const state = play(start, { type: 'jester', as: 'spades' })
  expect(state).toMatchObject({ damage: 8, jestersUsed: 1, phase: 'suffer' })
  expect(incomingDamage(state)).toBe(2)
  expect(reasonOf({ ...start, jestersUsed: 2 }, { type: 'jester', as: 'clubs' })).not.toBeNull()
  const won = play({ ...start, damage: 4 }, { type: 'jester', as: 'clubs' })
  expect(names(won.discard)).toEqual([])
  expect(names(won.tavern)).toEqual(ids('S11'))
})

test('an empty hand loses alone once both Jesters are used', () => {
  const hands = [cards('C10')]
  expect(attack(table({ hands }), 'C10').phase).toBe('play')
  expect(attack(table({ hands, jestersUsed: 2 }), 'C10').phase).toBe('lost')
})

test('the view hides what others hold, and what a mage sees', () => {
  const state = attack(
    table({
      enemy: one('S11'),
      hands: [cards('M3 C2'), cards('H9')],
      tavern: cards('D5 D6 D7 D8'),
    }),
    'M3',
  )
  const other = JSON.stringify(viewFor(state, 1))
  expect(other).not.toMatch(/diamonds-[5-8]|clubs-2/)
  expect(viewFor(state, 1).seenCount).toBe(3)
  expect(viewFor(state, 0).seen).toHaveLength(3)
})

test('the last royal of stars ends the game', () => {
  const start = table({ enemy: one('M13'), castle: [], damage: 40, hands: [cards('C5')] })
  const state = attack(start, 'C5')
  expect(state.phase).toBe('won')
  expect(defeatedCount({ phase: 'won', castleCount: 0 })).toBe(ENEMIES)
  expect(turnsOf(state)).toEqual([])
})

/** Anything legal, so strange situations come up as well. */
function anyMove(state: InfernoState, player: number, random: () => number): InfernoAction {
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!
  const hand = state.hands[player]!
  const shuffled = hand.toSorted(() => random() - 0.5)
  switch (state.phase) {
    case 'join': {
      const fits = hand.filter((own) => canJoin(state.forming, [own]))
      return random() < 0.5 ? { type: 'join', cardIds: [pick(fits).id] } : { type: 'pass' }
    }
    case 'claim':
      return { type: random() < 0.4 ? 'claim' : 'pass' }
    case 'choose':
      return { type: 'choose', cardId: pick(state.seen.filter(({ rank }) => rank > 0)).id }
    case 'suffer': {
      const need = incomingDamage(state)
      const paid: InfernoCard[] = []
      for (const own of shuffled) if (sumOf(paid) < need) paid.push(own)
      return { type: 'suffer', cardIds: names(paid) }
    }
    default: {
      if (hand.length === 0)
        return state.hands.length === 1
          ? { type: 'jester', as: pick(JESTER_SUITS) }
          : { type: 'yield' }
      const group = [pick(hand)]
      for (const own of [...shuffled, ...state.helpers])
        if (!group.includes(own) && playBlocked([...group, own]) === null && random() < 0.7) {
          if (state.helpers.includes(own) && !canJoin({ cards: group }, [own])) continue
          group.push(own)
          if (state.helpers.includes(own)) break
        }
      return { type: 'attack', cardIds: names(group) }
    }
  }
}

test.each([1, 2, 3, 4])('no card is ever lost or doubled with %i players', (players) => {
  const deck = names([...deckOf(range(1, 10)), ...ROYALS, ...(players > 1 ? [joker(1)] : [])])
  for (const seed of range(1, 150)) {
    let n = seed * 7919
    const random = () => ((n = (n * 48271) % 2147483647) % 10000) / 10000
    let state = createInferno(seed, players)
    for (let step = 0; turnsOf(state).length > 0 && step < 800; step++) {
      const player = turnsOf(state)[Math.floor(random() * turnsOf(state).length)]!
      state = play(state, anyMove(state, player, random), player)
      if (state.phase !== 'won') expect(names(allCards(state)).toSorted()).toEqual(deck.toSorted())
      expect(Math.max(...state.hands.map(({ length }) => length))).toBeLessThanOrEqual(
        maxHand(players),
      )
      if (step % 9 === 0)
        expect(infernoSchema.parse(JSON.parse(JSON.stringify(state)))).toEqual(state)
    }
    expect(['won', 'lost']).toContain(state.phase)
  }
})

test('the piles end up as the preview of an attack says', () => {
  const checked = { stands: 0, falls: 0 }
  for (const players of [2, 3, 4]) {
    for (let seed = 1; seed <= 30; seed++) {
      let state = createInferno(seed, players)
      for (let i = 0; i < 120; i++) {
        const [seat] = turnsOf(state)
        if (seat === undefined) break
        const action = infernoMind.movesOf(state)[0]!
        const next = play(state, action, seat)
        if (state.phase === 'play' && action.type === 'attack') {
          const view = viewFor(state, seat)
          const chosen = [...view.hand, ...view.helpers].filter(({ id }) =>
            action.cardIds.includes(id),
          )
          const preview = previewAttack(view, chosen)
          const piles = previewPiles(view, { question: 'play', chosen, preview })
          const types = new Set(next.events.map(({ type }) => type))
          if (piles?.discard != null && types.has('attack') && !types.has('fed')) {
            expect(
              { tavern: next.tavern.length, discard: next.discard.length },
              JSON.stringify([view, action]),
            ).toEqual(piles)
            checked[types.has('defeated') ? 'falls' : 'stands'] += 1
          }
        }
        state = next
      }
    }
  }
  expect(Math.min(checked.stands, checked.falls)).toBeGreaterThan(20)
})

test('the hint counts the cards that a mage leaves among those hearts can recover', () => {
  const start = table({
    enemy: one('S13'),
    hands: [cards('M3 C9')],
    tavern: cards('H9 C4 C5 C6'),
    discard: cards('D2'),
  })
  // What the mage finds decides the rest, so nothing is counted yet.
  const before = viewFor(start, 0)
  expect(effects(previewAttack(before, cards('M3')), before)).not.toMatch(/there/)
  const looks = attack(start, 'M3')
  const view = viewFor(looks, 0)
  const preview = { ...previewAttack(view, cards('M3 H9')), look: 0 }
  expect(effects(preview, view)).toMatch(/^Recover up to 12 cards \(only 3 there\)/)
  const after = play(looks, { type: 'choose', cardId: 'hearts-9' })
  expect(after.events).toContainEqual(expect.objectContaining({ type: 'attack', healed: 3 }))
})
