import { expect, test } from 'vitest'

import { card, joker, type Card } from '#/games/cards'
import {
  canYield,
  createRegicide,
  incomingDamage,
  maxHand,
  playBlocked,
  playRegicide,
  previewAttack,
  previewPiles,
  regicideSchema,
  shieldOf,
  sumOf,
  viewFor,
  type RegicideAction,
  type RegicideState,
} from '#/games/regicide'
import { effects } from '#/games/ui/regicide-board'

import { reload } from './playout'

const table = (over: Partial<RegicideState>, players = 1): RegicideState => ({
  ...createRegicide(1, players),
  enemy: card(11, 'spades'),
  ...over,
})
function play(state: RegicideState, action: RegicideAction) {
  const result = playRegicide(state, action)
  if (!result.ok) throw new Error(result.reason)
  return result.state
}
const attack = (state: RegicideState, ...cards: Card[]) =>
  play(state, { type: 'attack', cardIds: cards.map((c) => c.id) })
const reasonOf = (state: RegicideState, action: RegicideAction) => {
  const result = playRegicide(state, action)
  return result.ok ? null : result.reason
}

test('setup follows the player table', () => {
  for (const [players, size, jesters] of [
    [1, 8, 0],
    [2, 7, 0],
    [3, 6, 1],
    [4, 5, 2],
  ] as const) {
    const state = createRegicide(7, players)
    expect(state.hands.map((h) => h.length)).toEqual(Array(players).fill(size))
    const all = [...state.hands.flat(), ...state.tavern]
    expect(all.filter((c) => c.rank === 0)).toHaveLength(jesters)
    expect(all).toHaveLength(40 + jesters)
    expect([state.enemy, ...state.castle].map((c) => c.rank)).toEqual([
      ...Array(4).fill(11),
      ...Array(4).fill(12),
      ...Array(4).fill(13),
    ])
  }
})

test('clubs double damage and an exact kill goes on top of the tavern', () => {
  const state = attack(
    table({ hands: [[card(10, 'clubs'), card(2, 'hearts')]] }),
    card(10, 'clubs'),
  )
  expect(state.tavern[0]).toEqual(card(11, 'spades'))
  expect(state.discard).toEqual([card(10, 'clubs')])
  expect(state.phase).toBe('play')
  expect(state.damage).toBe(0)
})

test('overkill sends the enemy to the discard pile', () => {
  const state = attack(
    table({ damage: 15, hands: [[card(9, 'hearts'), card(2, 'hearts')]] }),
    card(9, 'hearts'),
  )
  expect(state.discard).toContainEqual(card(11, 'spades'))
})

test('hearts heal before diamonds draw', () => {
  const pair = [card(4, 'hearts'), card(4, 'diamonds')]
  const state = attack(
    table({
      hands: [[...pair, card(10, 'clubs')]],
      tavern: [],
      discard: [card(3, 'clubs'), card(6, 'clubs')],
    }),
    ...pair,
  )
  expect(state.hands[0]).toHaveLength(3)
  expect(state.discard).toHaveLength(0)
  expect(state.events[0]).toMatchObject({ healed: 2, drawn: 2, damage: 8 })
})

test('an enemy is immune to its own suit until a Jester is played', () => {
  const spade = card(5, 'spades')
  const state = table(
    { hands: [[spade, card(10, 'hearts')], [joker()], [card(9, 'clubs')]], turn: 0 },
    3,
  )
  const hit = attack(state, spade)
  expect(shieldOf(hit)).toBe(0)
  expect(incomingDamage(hit)).toBe(10)
  const paid = play(hit, { type: 'suffer', cardIds: ['hearts-10'] })
  const jester = attack(paid, joker())
  expect(jester.phase).toBe('chooseNext')
  // Spades played before the Jester start to count.
  expect(shieldOf(jester)).toBe(5)
  expect(play(jester, { type: 'chooseNext', player: 2 }).turn).toBe(2)
})

test('clubs played before the Jester are not doubled afterwards', () => {
  const club = card(5, 'clubs')
  const state = table(
    { enemy: card(11, 'clubs'), hands: [[club, card(10, 'hearts')], [joker()], []] },
    3,
  )
  const hit = play(attack(state, club), { type: 'suffer', cardIds: ['hearts-10'] })
  expect(attack(hit, joker()).damage).toBe(5)
})

test('combos and companions', () => {
  expect(playBlocked([card(5, 'clubs'), card(5, 'hearts')])).toBeNull()
  expect(playBlocked([card(6, 'clubs'), card(6, 'hearts')])).not.toBeNull()
  expect(playBlocked([card(3, 'clubs'), card(3, 'hearts'), card(3, 'spades')])).toBeNull()
  expect(playBlocked([card(3, 'clubs'), card(4, 'hearts')])).not.toBeNull()
  expect(playBlocked([card(1, 'clubs'), card(1, 'hearts')])).toBeNull()
  expect(playBlocked([card(1, 'clubs'), card(13, 'hearts')])).toBeNull()
  expect(playBlocked([card(1, 'clubs'), card(2, 'hearts'), card(2, 'spades')])).not.toBeNull()
  expect(playBlocked([card(1, 'clubs'), joker()])).not.toBeNull()
})

test('a companion applies both suits to the whole value, a shared suit only once', () => {
  const eight = [card(8, 'diamonds'), card(1, 'clubs')]
  const mixed = attack(
    table({
      enemy: card(13, 'spades'),
      hands: [[...eight, card(10, 'hearts'), card(10, 'spades')]],
    }),
    ...eight,
  )
  expect(mixed.events[0]).toMatchObject({ damage: 18, drawn: 6 })
  const clubs = [card(4, 'clubs'), card(1, 'clubs')]
  const same = attack(
    table({ enemy: card(13, 'spades'), hands: [[...clubs, card(13, 'hearts')]] }),
    ...clubs,
  )
  expect(same.damage).toBe(10)
})

test('diamonds draw clockwise and skip full hands', () => {
  const full = createRegicide(3, 2).hands[1]!
  const tavern = [card(2, 'clubs'), card(3, 'clubs'), card(4, 'clubs'), card(5, 'clubs')]
  const state = attack(
    table({ hands: [[card(3, 'diamonds'), card(13, 'clubs')], full], tavern }, 2),
    card(3, 'diamonds'),
  )
  expect(state.hands[0]?.map((c) => c.id)).toEqual(['clubs-13', 'clubs-2', 'clubs-3', 'clubs-4'])
  expect(state.hands[1]).toHaveLength(maxHand(2))
})

test('royals in hand count 10, 15 and 20', () => {
  expect(sumOf([card(11, 'clubs'), card(12, 'clubs'), card(13, 'clubs')])).toBe(45)
})

test('a player who cannot pay loses the game for everyone', () => {
  const state = attack(
    table({ hands: [[card(3, 'hearts'), card(4, 'hearts')], [card(10, 'clubs')]] }, 2),
    card(3, 'hearts'),
  )
  expect(state.phase).toBe('lost')
})

test('yielding is blocked when everyone else yielded, and always in solo', () => {
  const hand = [card(10, 'hearts'), card(10, 'clubs')]
  let state = table({ hands: [hand, [card(10, 'diamonds')], [card(10, 'spades')]] }, 3)
  state = play(play(state, { type: 'yield' }), { type: 'suffer', cardIds: ['hearts-10'] })
  state = play(play(state, { type: 'yield' }), { type: 'suffer', cardIds: ['diamonds-10'] })
  expect(canYield(state)).toBe(false)
  expect(reasonOf(state, { type: 'yield' })).toMatch(/Everyone else yielded/)
  expect(reasonOf(table({}), { type: 'yield' })).toMatch(/alone/)
})

test('the solo Jester refills the hand twice and rescues an unpayable hit', () => {
  const state = attack(
    table({ hands: [[card(3, 'hearts'), card(4, 'hearts')]] }),
    card(3, 'hearts'),
  )
  expect(state.phase).toBe('suffer')
  const first = play(state, { type: 'refill' })
  expect(first.hands[0]).toHaveLength(8)
  expect(first.phase).toBe('suffer')
  const second = play(first, { type: 'refill' })
  expect(reasonOf(second, { type: 'refill' })).toMatch(/no Jester left/)
})

test('the solo Jester ignores diamond immunity', () => {
  const state = table({ enemy: card(11, 'diamonds'), hands: [[card(2, 'clubs')]] })
  expect(play(state, { type: 'refill' }).hands[0]).toHaveLength(8)
})

test('a full shield skips the damage step', () => {
  const state = attack(
    table({ enemy: card(11, 'hearts'), hands: [[card(10, 'spades'), card(2, 'clubs')]] }),
    card(10, 'spades'),
  )
  expect(state.phase).toBe('play')
  expect(state.events.at(-1)?.type).toBe('blocked')
})

test('defeating the last king wins', () => {
  const state = attack(
    table({ enemy: card(13, 'spades'), castle: [], damage: 30, hands: [[card(10, 'hearts')]] }),
    card(10, 'hearts'),
  )
  expect(state.phase).toBe('won')
})

test('a view never contains hidden cards', () => {
  const view = viewFor(createRegicide(5, 3), 1)
  expect(view).not.toHaveProperty('hands')
  expect(view).not.toHaveProperty('tavern')
  expect(view).not.toHaveProperty('castle')
  expect(view).not.toHaveProperty('rng')
  expect(view.hand).toHaveLength(6)
})

const seen = (castle: Card[]) =>
  viewFor(table({ enemy: card(11, 'clubs'), castle }), 0).royals.map(({ id }) => id)
test('everybody sees which royals can still come, but not in which order', () => {
  const [spades, hearts, clubs] = [card(11, 'spades'), card(11, 'hearts'), card(12, 'clubs')]
  expect(seen([spades, hearts, clubs])).toEqual(['hearts-11', 'spades-11', 'clubs-12'])
  expect(seen([hearts, spades, clubs])).toEqual(seen([spades, hearts, clubs]))
})

test('random games always end and never lose a card', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const players = (seed % 4) + 1
    let state = createRegicide(seed, players)
    const total = 52 + [0, 0, 1, 2][players - 1]!
    for (let step = 0; state.phase !== 'won' && state.phase !== 'lost'; step++) {
      expect(step).toBeLessThan(2000)
      if (step % 7 === 0) expect(regicideSchema.parse(reload(state))).toEqual(state)
      const hand = state.hands[state.turn] ?? []
      const pick = hand[(seed * 31 + step * 7) % Math.max(1, hand.length)]
      const paying: string[] = []
      if (state.phase === 'suffer') {
        let sum = 0
        for (const c of hand) {
          if (sum >= incomingDamage(state)) break
          paying.push(c.id)
          sum += sumOf([c])
        }
        if (sum < incomingDamage(state)) paying.length = 0
      }
      const action: RegicideAction =
        state.phase === 'chooseNext'
          ? { type: 'chooseNext', player: step % players }
          : state.phase === 'suffer'
            ? paying.length
              ? { type: 'suffer', cardIds: paying }
              : { type: 'refill' }
            : pick
              ? { type: 'attack', cardIds: [pick.id] }
              : canYield(state)
                ? { type: 'yield' }
                : { type: 'refill' }
      state = play(state, action)
      const all = [
        ...state.hands.flat(),
        ...state.tavern,
        ...state.discard,
        ...state.castle,
        ...(state.phase === 'won' ? [] : [state.enemy, ...state.played.flatMap((p) => p.cards)]),
      ]
      expect(new Set(all.map((c) => c.id)).size).toBe(total)
      expect(all).toHaveLength(total)
    }
    expect(regicideSchema.parse(reload(state))).toEqual(state)
  }
})

test('the preview of the piles is what an attack leaves behind', () => {
  const pair = [card(2, 'hearts'), card(2, 'diamonds')]
  const start = createRegicide(4, 3)
  const rest = [...start.hands.flat(), ...start.tavern].filter(
    ({ id }) => !pair.some((own) => own.id === id),
  )
  for (const [thrown, others] of [
    [0, 6],
    [2, 3],
    [20, 1],
  ] as const)
    // The king stays, is hit exactly, or falls.
    for (const damage of [0, 36, 38]) {
      const state = table(
        {
          enemy: card(13, 'clubs'),
          damage,
          played: [{ player: 1, cards: [card(9, 'spades')] }],
          hands: [pair, rest.slice(0, others), rest.slice(6, 6 + others)],
          discard: rest.slice(12, 12 + thrown),
          tavern: rest.slice(33),
        },
        3,
      )
      const view = viewFor(state, 0)
      const after = attack(state, ...pair)
      expect(previewPiles(view, pair, previewAttack(view, pair))).toEqual({
        tavern: after.tavern.length,
        discard: after.discard.length,
      })
    }
})

test('the hint says how many cards hearts can recover when fewer lie there', () => {
  const thrown = [2, 3, 4, 5, 6, 7].map((rank) => card(rank, 'clubs'))
  const board = { enemy: card(11, 'diamonds'), played: [], immunityCancelled: false }
  const hint = (count: number) =>
    effects(previewAttack(board, [card(6, 'hearts')]), { discard: thrown.slice(0, count) })
  expect(hint(6)).toBe('Recover up to 6 cards.')
  expect(hint(1)).toBe('Recover up to 6 cards (only 1 there).')
  expect(hint(0)).toBe('Recover up to 6 cards (none there).')
})
