import { expect, test } from 'vitest'

import { card } from '#/games/cards'
import {
  duels,
  effectAt,
  fits,
  PLAIN_DUEL,
  stoppedBy,
  type DuelsAction,
  type DuelsOptions,
  type DuelsState,
  type Fighter,
  type Placed,
} from '#/games/duels'
import { HERO_IDS, HEROES, type HeroId } from '#/games/duels-heroes'

import { hand as cards } from './gin-hands'
import { expectComplete, expectSecret, ids, mustPlay, playOut } from './playout'

const lying = (text: string, wild = 0): Placed[] => [
  ...cards(text).map((c) => ({ card: c, wild: false })),
  ...Array.from({ length: wild }, () => ({ card: card(1, 'clubs'), wild: true })),
]
const every = ({ deck, hand, wounds, discard, slots, spent, saved }: Fighter) =>
  ids([
    ...deck,
    ...hand,
    ...wounds,
    ...discard,
    ...slots.flat().map((c) => c.card),
    ...spent,
    ...saved,
  ])

const must = (state: DuelsState, action: DuelsAction) => mustPlay(duels, state, action)
/** A running duel in which seat 0 acts, with these cards in hand. Decks only hold what is given. */
function start(
  [mine, theirs]: [HeroId, HeroId],
  me: Partial<Fighter>,
  them: Partial<Fighter> = {},
  options: DuelsOptions = PLAIN_DUEL,
): DuelsState {
  let state = duels.create(3, 2, options)
  if (options.rival === 'hero') state.turn = 1
  state = must(state, { type: 'pick', hero: options.rival === 'hero' ? theirs : mine })
  state = must(state, { type: 'pick', hero: options.rival === 'hero' ? mine : theirs })
  state.turn = 0
  state.step = 'act'
  state.actions = 2
  Object.assign(state.players[0], me)
  Object.assign(state.players[1], them)
  return state
}

/** Uses an ability when it can. With moves at random, some duels would heal for ever. */
const eager: typeof duels = {
  ...duels,
  movesOf(state) {
    const moves = duels.movesOf(state)
    const uses = moves.filter((move) => 'fire' in move && move.fire)
    return uses.length > 0 && state.players[0].deck.length % 3 > 0 ? uses : moves
  },
}

test('random duels end, keep every card and every secret', { timeout: 40_000 }, () => {
  for (const rival of ['hero', 'nemesis'] as const)
    for (let seed = 1; seed <= 8; seed++)
      playOut(
        eager,
        { seed, seats: 2, options: { rival, start: ([0, 2, 5, 8] as const)[seed % 4]! } },
        (s) => {
          for (const fighter of s.players) expectComplete(every(fighter), 52)
          const view = duels.viewFor(s, 0)
          const { mine, theirs, ...open } = view
          const [me, them] = s.players
          const seen = new Set(
            ids([
              ...s.events.flatMap((event) => event.cards),
              ...them.saved,
              ...them.wounds.slice(-1),
              ...them.slots.flat().flatMap((c) => (c.wild ? [] : [c.card])),
            ]),
          )
          const secret = [
            ...me.deck,
            ...them.deck,
            ...(them.open ? [] : them.hand),
            ...them.slots.flat().flatMap((c) => (c.wild ? [c.card] : [])),
          ]
          expectSecret(
            view,
            secret.filter(({ id }) => !seen.has(id)),
          )
          expect(theirs.slots.flat().every((c) => !c.wild || c.card === null)).toBe(true)
          expect(mine.handCount).toBe(open.hand.length)
        },
      )
})

test('what fits together at an ability', () => {
  expect(fits('suit', lying('2h 9h 13h'))).toBe(true)
  expect(fits('suit', lying('2h 9s'))).toBe(false)
  expect(fits('rank', lying('4h 4s', 1))).toBe(true)
  expect(fits('run', lying('6h 7s 8c'))).toBe(true)
  expect(fits('run', lying('6h 8c'))).toBe(false)
  expect(fits('run', lying('6h 8c', 1))).toBe(true)
  expect(fits('run', lying('1h 13c 12d'))).toBe(true)
  expect(fits('run', lying('1h 2c'))).toBe(true)
  // An ace joins a King or a 2, never both.
  expect(fits('run', lying('13h 1h 2c'))).toBe(false)
  expect(fits('house', lying('5h 5s 9c 9d 9h'))).toBe(true)
  expect(fits('house', lying('5h 5s 9c 9d', 1))).toBe(true)
  expect(fits('house', lying('5h 5s 5c 5d'))).toBe(false)
  expect(fits('house', lying('5h 9s 2c'))).toBe(false)
})

const add = (cardIds: string[], fire: boolean): DuelsAction => ({
  type: 'add',
  slot: 1,
  cardIds,
  fire,
})

test('an ability works with the right number of cards, and a full one has to', () => {
  const s = start(['warden', 'smith'], { hand: cards('4h 4s 4c 9d 2d') })
  const kept = must(s, add(['hearts-4', 'spades-4'], false))
  expect(kept.players[0].slots[1]).toHaveLength(2)
  expect(duels.play(kept, 0, add(['clubs-4'], false)).ok).toBe(false)
  expect(duels.play(s, 0, add(['hearts-4'], true)).ok).toBe(false)
  const { deck, wounds } = kept.players[1]
  let hit = must(kept, add(['clubs-4'], true))
  if (hit.step === 'defend') hit = must(hit, { type: 'defend', cardIds: [] })
  const damage = effectAt(s.players[0], 1, 3)?.damage ?? 0
  expect(hit.players[1].wounds.length - wounds.length).toBe(damage)
  expect(hit.players[1].deck).toHaveLength(deck.length - damage)
  // Both actions are used, so five cards are drawn and the other one plays.
  expect(hit.players[0].hand).toHaveLength(5)
  expect(hit.turn).toBe(1)
})

test('defending once per hit takes away what the cards stop', () => {
  const s = start(
    ['smith', 'warden'],
    { hand: cards('4h 4s 4c 9d 2d') },
    { hand: cards('2h 5h 9c 7s 8s') },
  )
  const threat = must(s, { type: 'add', slot: 0, cardIds: ids(cards('4h 4s 4c')), fire: true })
  expect(threat).toMatchObject({ step: 'defend', threat: { damage: 10 } })
  expect(duels.turnOf(threat)).toBe(1)
  expect(duels.play(threat, 1, { type: 'defend', cardIds: ['hearts-2', 'clubs-9'] }).ok).toBe(false)
  const done = must(threat, { type: 'defend', cardIds: ['hearts-2', 'hearts-5'] })
  expect(done.players[1].wounds).toHaveLength(10 - 2)
  expect(done.players[1].hand).toHaveLength(3)
  expect(done).toMatchObject({ step: 'act', turn: 0, actions: 1 })
})

test('the list of moves has a defence that stops more than it has to', () => {
  // A Witch needs two of one number, and even those stop 6.
  const s = start(['witch', 'warden'], { hand: cards('5h 5c 9d 2s') })
  const hit: DuelsState = { ...s, turn: 1, step: 'defend', threat: { damage: 2, slot: 0 } }
  expect(duels.movesOf(hit)).toEqual([
    { type: 'defend', cardIds: [] },
    { type: 'defend', cardIds: ['hearts-5', 'clubs-5'] },
  ])
})

test('cards at the shield wall soften every hit', () => {
  const s = start(
    ['smith', 'warden'],
    { hand: cards('4h 4s 9c 9d 2d') },
    { hand: [], slots: [lying('3h'), [], [], []] },
  )
  const hit = must(s, { type: 'add', slot: 0, cardIds: ['hearts-4', 'spades-4'], fire: true })
  expect(hit.players[1].wounds).toHaveLength(5 - 1)
})

test('the four items', () => {
  const s = start(
    ['blade', 'smith'],
    { hand: cards('7c 7s 7h 7d 2c'), wounds: cards('9s 11c'), discard: [] },
    { hand: cards('3c 4c'), slots: [[], [], [], lying('5h 6s 7c')] },
  )
  const [me, them] = [0, 1] as const
  // A bomb must not break a run.
  expect(duels.play(s, 0, { type: 'bomb', cardId: 'clubs-7', slot: 3, place: 1 }).ok).toBe(false)
  const end = must(s, { type: 'bomb', cardId: 'clubs-7', slot: 3, place: 2 })
  expect(end.players[them].slots[3]).toHaveLength(2)
  const blind = must(s, { type: 'bomb', cardId: 'clubs-7', slot: null, place: 0 })
  expect(blind.players[them].hand).toHaveLength(1)

  const hidden = must(s, {
    type: 'cloak',
    cardId: 'spades-7',
    wildId: 'clubs-2',
    slot: 1,
    fire: false,
  })
  expect(hidden.players[me].slots[1]).toEqual([{ card: card(2, 'clubs'), wild: true }])
  expect(duels.viewFor(hidden, 1).theirs.slots[1]).toEqual([{ card: null, wild: true }])

  const healed = must(s, { type: 'potion', cardId: 'hearts-7', slot: null, fire: false })
  expect(ids(healed.players[me].hand)).toContain('clubs-11')
  expect(ids(healed.players[me].wounds)).toEqual(['spades-9'])

  const fresh = must(s, { type: 'crystal', cardId: 'diamonds-7', cardIds: ['clubs-7', 'clubs-2'] })
  expect(fresh.players[me].hand).toHaveLength(5)
  expect(ids(fresh.players[me].hand)).toEqual(expect.arrayContaining(['spades-7', 'hearts-7']))
})

test('levels are bought with numbers, one after the other', () => {
  const s = start(['warden', 'smith'], { hand: cards('5h 9s 6c 1d 13d') })
  expect(duels.play(s, 0, { type: 'level', cardIds: [] }).ok).toBe(false)
  // Fourteen of fifteen wait there for more.
  const waits = must(s, { type: 'level', cardIds: ['hearts-5', 'spades-9'] })
  expect(waits.players[0]).toMatchObject({ level: 0, spent: [] })
  expect(ids(duels.viewFor(waits, 1).theirs.saved)).toEqual(['hearts-5', 'spades-9'])
  const later = must(waits, { type: 'level', cardIds: ['diamonds-1'] })
  expect(later.players[0]).toMatchObject({ level: 1, saved: [] })
  expect(later.players[0].spent).toHaveLength(3)
  const up = must(s, { type: 'level', cardIds: ['spades-9', 'clubs-6'] })
  expect(up.players[0].level).toBe(1)
  expect(ids(up.players[0].spent)).toEqual(['spades-9', 'clubs-6'])
  expect(stoppedBy(HEROES().warden.ward, 1, cards('3h 4h'))).toBe(3)
})

test('a crystal draws up to the size of the hand, and never itself', () => {
  const s = start(['gambler', 'smith'], {
    hand: cards('7d 2c'),
    deck: cards('3h 4h'),
    discard: cards('5h 6h 8h 9h'),
    level: 2,
  })
  const { hand, deck, discard } = must(s, {
    type: 'crystal',
    cardId: 'diamonds-7',
    cardIds: ['clubs-2'],
  }).players[0]
  // The Gambler holds six from level 2 on. The deck was made again on the way.
  expect(hand).toHaveLength(6)
  expect(deck).toHaveLength(1)
  expect(ids(discard)).toEqual(['diamonds-7'])
  const full = start(['warden', 'smith'], { hand: cards('7d 2c 3c 4c 5c 6c') })
  const { events } = must(full, { type: 'crystal', cardId: 'diamonds-7', cardIds: [] })
  expect(events.map(({ type }) => type)).toEqual(['item'])
})

test('the list of moves stays short with many cards in hand', () => {
  const s = start(['warden', 'smith'], { hand: cards('1d 3d 5d 7d 9d 11d 2c 6s 13h') })
  expect(duels.movesOf(s).filter(({ type }) => type === 'crystal')).toHaveLength(6)
})

test('used cards become the deck again, and an empty one loses', () => {
  const again = start(
    ['smith', 'warden'],
    { hand: cards('4h 4s 9c 9d 2d') },
    { hand: [], deck: cards('2h'), discard: cards('5s 6s 8s 9s 10s'), slots: [[], [], [], []] },
  )
  const pair: DuelsAction = {
    type: 'add',
    slot: 0,
    cardIds: ['hearts-4', 'spades-4'],
    fire: true,
  }
  const { phase, players } = must(again, pair)
  expect(phase).toBe('playing')
  expect([players[1].wounds.length, players[1].deck.length, players[1].discard.length]).toEqual([
    5, 1, 0,
  ])
  const last = structuredClone(again)
  last.players[1].discard = []
  expect(must(last, pair)).toMatchObject({ phase: 'over', winner: 0 })
})

const HARD: DuelsOptions = { rival: 'nemesis', start: 0 }
test('the Nemesis lays its hand down, then its abilities work from left to right', () => {
  let s = start(
    ['warden', 'blade'],
    {
      hand: [],
      deck: cards('2h 3h 4h 5h 6h 8h 9h 10h 11h 12h 13h 1h 2c 3c 4c 5c 6c 8c'),
      discard: [],
    },
    { hand: cards('11c 12c 5c 6c 7d'), slots: [[], [], [], []], level: 0, saved: [] },
    HARD,
  )
  s.players[0].hand = cards('9s 9c')
  s = must(s, { type: 'end' })
  expect(s).toMatchObject({ step: 'nemesis', turn: 1 })
  s = must(s, { type: 'onward' })
  expect(s.players[1]).toMatchObject({ level: 1, saved: [], hand: [] })
  expect(s.players[1].slots.map((slot) => slot.length)).toEqual([2, 1, 0, 0])
  const before = s.players[0].wounds.length
  s = must(s, { type: 'onward' })
  if (s.step === 'defend') s = must(s, { type: 'defend', cardIds: [] })
  expect(s.players[0].wounds.length - before).toBe(4)
  s = must(s, { type: 'onward' })
  if (s.step === 'defend') s = must(s, { type: 'defend', cardIds: [] })
  // Its second ability is stronger by one on the first level.
  expect(s.players[0].wounds.length - before).toBe(4 + 3)
  expect(s).toMatchObject({ step: 'act', turn: 0, actions: 2 })
  expect(s.players[1].hand).toHaveLength(5)
  expect(duels.viewFor(s, 0).shown).toEqual([])
})

test('the Nemesis defends with its lowest cards and never wastes one', () => {
  const s = start(
    ['smith', 'warden'],
    { hand: cards('4h 4s 9c 9d 2d') },
    { hand: cards('11s 2s 6s 12s 3d') },
    HARD,
  )
  const hit = must(s, { type: 'add', slot: 0, cardIds: ['hearts-4', 'spades-4'], fire: true })
  expect(ids(hit.players[1].hand)).toEqual(['spades-12', 'diamonds-3'])
  expect(hit.players[1].wounds).toHaveLength(0)
  expect(duels.viewFor(hit, 0).shown).toHaveLength(2)
})

test('a harder Nemesis begins with court cards and levels', () => {
  for (const [begin, level] of [
    [0, 0],
    [2, 1],
    [5, 2],
    [8, 3],
  ] as const) {
    const s = duels.create(9, 2, { rival: 'nemesis', start: begin })
    expect(s.players[1].level).toBe(level)
    expectComplete(every(s.players[1]), 52)
  }
  let s = duels.create(9, 2, { rival: 'nemesis', start: 2 })
  for (const hero of ['warden', 'gambler'] as const) s = must(s, { type: 'pick', hero })
  expect(s.players[1].hand).toHaveLength(6)
})

test('every hero has sound numbers', () => {
  for (const id of HERO_IDS) {
    const fighter = { ...duels.create(1, 2, PLAIN_DUEL).players[0], hero: id }
    for (const [slot, { steps }] of HEROES()[id].abilities.entries()) {
      const damage = steps.map(({ at }) => effectAt(fighter, slot, at)?.damage ?? 0)
      expect(damage).toEqual(damage.toSorted((a, b) => a - b))
    }
  }
})

test('nobody learns from the game that the other side has nothing to defend with', () => {
  const hit = { type: 'add', slot: 0, cardIds: ids(cards('4h 4s 4c')), fire: true } as const
  const mine = { hand: cards('4h 4s 4c 9d 2d') }
  const bare = must(start(['smith', 'warden'], mine, { hand: cards('7s 8c') }), hit)
  expect(bare.step).toBe('defend')
  expect(duels.viewFor(bare, 0)).toMatchObject({ step: 'defend' })
  const empty = must(start(['smith', 'warden'], mine, { hand: [] }), hit)
  expect(empty.step).toBe('act')
})
