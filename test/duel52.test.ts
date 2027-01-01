import { expect, test } from 'vitest'

import { card } from '#/games/cards'
import {
  duel52,
  PLAIN,
  type Duel52Action,
  type Duel52Options,
  type Duel52State,
  type Unit,
} from '#/games/duel52'

import { expectSecret, ids, mustPlay, playOut } from './playout'

const variants: [seats: number, options: Partial<Duel52Options>][] = [
  [2, {}],
  [2, { length: 'quick' }],
  [2, { length: 'long' }],
  [2, { solo: true }],
  [2, { heroes: true }],
  [2, { banners: true }],
  [2, { forts: true }],
  [2, { heroes: true, banners: true, forts: true }],
  [3, {}],
  [4, {}],
]

test('random games of every variant end and keep every secret', { timeout: 40_000 }, () => {
  for (const [seats, more] of variants)
    for (let seed = 1; seed <= 6; seed++)
      playOut(duel52, { seed, seats, options: { ...PLAIN, ...more } }, (s) => {
        const units = [...s.lanes.flat(2), ...s.forts]
        const all = ids([...s.deck, ...s.hands.flat(), ...units.map((u) => u.card)])
        expect(new Set(all).size).toBe(all.length)
        const justPlayed = s.events.filter((e) => e.type === 'play' && e.seat === 0)
        const mine = (u: Unit) =>
          (seats !== 4 && u.owner === 0 && !u.base) || justPlayed.some((e) => e.uid === u.uid)
        const closed = units.filter((u) => !u.open && !s.seen[0]!.includes(u.uid) && !mine(u))
        // A Four with its banner has shown the other hand.
        const hands = s.glimpse ? [] : s.hands.slice(1).flat()
        if (!more.solo)
          expectSecret({ ...duel52.viewFor(s, 0), banners: [], heroes: [] }, [
            ...s.deck,
            ...hands,
            ...closed.map((u) => u.card),
          ])
      })
})

const deal = (seats: number, more: Partial<Duel52Options> = {}) =>
  duel52.create(3, seats, { ...PLAIN, ...more })

test('every variant deals what its rules say', () => {
  expect(deal(2)).toMatchObject({ actions: 2, turn: 0 })
  expect(deal(2).deck).toHaveLength(25)
  expect(deal(2, { length: 'quick' }).deck).toHaveLength(19)
  expect(deal(2, { length: 'long' }).deck).toHaveLength(35)
  expect(deal(2, { heroes: true }).deck).toHaveLength(25)
  expect(deal(3)).toMatchObject({ actions: 1 })
  expect(deal(3).lanes).toHaveLength(4)
  expect(deal(3).deck).toHaveLength(33)
  expect(deal(4).deck).toHaveLength(21)
  expect(deal(4).hands.map((hand) => hand.length)).toEqual([7, 6, 6, 6])
})

let uid = 100
const unit = (rank: number, more: Partial<Unit> = {}): Unit => ({
  uid: uid++,
  card: card(rank, 'clubs'),
  owner: 0,
  open: true,
  damage: 0,
  base: false,
  pair: null,
  attacks: 1,
  frozen: false,
  rushed: false,
  ...more,
})
const foe = (rank: number, more: Partial<Unit> = {}) =>
  unit(rank, { card: card(rank, 'hearts'), owner: 1, ...more })
const field = (
  mine: Unit[],
  theirs: Unit[],
  more: Partial<Duel52State> = {},
  options: Partial<Duel52Options> = {},
): Duel52State => ({
  ...duel52.create(1, 2, { ...PLAIN, ...options }),
  step: 'play',
  turn: 0,
  turns: 4,
  lanes: [
    [mine, theirs],
    [[unit(8, { card: card(8, 'spades') })], [foe(8, { card: card(8, 'diamonds') })]],
    [[], []],
  ],
  hands: [[card(2, 'spades')], [card(2, 'diamonds')]],
  deck: [card(3, 'spades'), card(3, 'diamonds'), card(4, 'spades'), card(4, 'diamonds')],
  actions: 3,
  ...more,
})
const go = (state: Duel52State, ...actions: Duel52Action[]) => mustPlay(duel52, state, ...actions)
const strike = (by: Unit, ...targets: Unit[]): Duel52Action => ({
  type: 'attack',
  unit: by.uid,
  targets: targets.map((target) => target.uid),
})
const flip = (one: Unit): Duel52Action => ({ type: 'flip', unit: one.uid })
const damages = (units: readonly Unit[] | undefined) => units?.map((u) => u.damage)

test('a closed trap comes back, an open Protector must fall first', () => {
  const [five, four] = [unit(5), unit(4)]
  const trap = foe(3, { open: false })
  const sprung = go(field([five, four], [trap]), strike(five, trap), strike(four, trap))
  expect(sprung.lanes[0]![1]![0]).toMatchObject({ open: true, damage: 0 })
  const [jack, weak] = [foe(11), foe(4)]
  expect(duel52.play(field([five], [jack, weak]), 0, strike(five, weak)).ok).toBe(false)
  const hidden = { ...jack, open: false }
  expect(duel52.play(field([five], [hidden, weak]), 0, strike(five, weak)).ok).toBe(true)
})

test('spikes, Ninja and Brawler', () => {
  const [ten, nine] = [unit(10), unit(9)]
  const [spiked, weak, ninja, jack] = [foe(8), foe(4), foe(9), foe(11)]
  const spikes = go(field([ten], [spiked, weak]), strike(ten, spiked, weak))
  expect(damages(spikes.lanes[0]![0])).toEqual([1])
  expect(damages(spikes.lanes[0]![1])).toEqual([1, 1])
  expect(damages(go(field([nine], [spiked]), strike(nine, spiked)).lanes[0]![0])).toEqual([0])
  expect(damages(go(field([nine], [jack]), strike(nine, jack)).lanes[0]![1])).toEqual([2])
  expect(duel52.play(field([ten], [ninja, weak]), 0, strike(ten, ninja, weak)).ok).toBe(false)
})

test('a pair strikes together', () => {
  const [a, b] = [unit(5), unit(5, { card: card(5, 'spades') })]
  const target = foe(8)
  const paired = go(field([a, b], [target]), { type: 'pair', unit: a.uid, with: b.uid })
  const done = go(paired, strike(a, target))
  expect(done.lanes[0]![1]).toEqual([])
  expect(damages(done.lanes[0]![0])).toEqual([1, 1])
})

const play = (cardId: string): Duel52Action => ({ type: 'play', cardId, lane: 2 })

test('frost spares an open Ninja and lasts until the frozen side has had its turn', () => {
  const mage = unit(6, { open: false })
  const cold = go(field([mage], [foe(5), foe(9), foe(4, { open: false })]), flip(mage))
  expect(cold.lanes[0]![1]!.map((u) => u.frozen)).toEqual([true, false, true])
  const theirs = go({ ...cold, actions: 1 }, play('spades-2'))
  expect(theirs.turn).toBe(1)
  expect(theirs.lanes[0]![1]![0]!.frozen).toBe(true)
  const after = go({ ...theirs, actions: 1 }, play('diamonds-2'))
  expect(after.lanes[0]![1]!.some((u) => u.frozen)).toBe(false)
})

test('the Assassin gives an action and strikes twice', () => {
  const [ace, target] = [unit(1, { open: false }), foe(5)]
  const s = go(field([ace], [target]), flip(ace))
  expect(s.actions).toBe(3)
  expect(go(s, strike(ace, target), strike(ace, target)).lanes[0]![1]).toEqual([])
})

test('Herald and King let the player order the powers', () => {
  const [five, ace, six] = [5, 1, 6].map((rank) => unit(rank, { open: false }))
  const s = go(field([five!, ace!, six!], [foe(4)]), flip(five!))
  expect(s.prompts.at(-1)).toEqual({ type: 'order', uids: [ace!.uid, six!.uid] })
  const done = go(s, { type: 'next', unit: six!.uid })
  expect(done.prompts).toEqual([])
  expect(done.actions).toBe(3)
})

test('bases sleep until the draw pile is empty, two lanes win', () => {
  const [five, sleeper] = [unit(5), foe(4, { base: true, open: false, damage: 1 })]
  expect(duel52.play(field([five], [sleeper]), 0, strike(five, sleeper)).ok).toBe(false)
  const last = field([five], [sleeper], { deck: [], hands: [[], []], won: [null, 0, null] })
  const done = go(last, strike(five, sleeper))
  expect(done).toMatchObject({ phase: 'over', winner: 0 })
  expect(duel52.outcomeFor(done, 1)).toBe('lost')
})

test('alone: a bet comes first, Three and Four live from their kills', () => {
  const start = duel52.create(2, 2, { ...PLAIN, solo: true })
  expect(start.step).toBe('bet')
  expect(duel52.viewFor(start, 0).glimpse).toHaveLength(5)
  const [four, weak] = [unit(4, { damage: 1 }), foe(5, { damage: 1 })]
  const fed = go(field([four], [weak], {}, { solo: true }), strike(four, weak))
  expect(damages(fed.lanes[0]![0])).toEqual([0])
})

test('three players: two held triangles win once the draw pile is empty', () => {
  const start = duel52.create(2, 3, PLAIN)
  const s: Duel52State = { ...start, deck: [], turns: 5, actions: 3 }
  s.lanes = [
    [[unit(8)], [], []],
    [[], [foe(5)], [foe(6, { owner: 2 })]],
    [[], [], []],
    [[], [], []],
  ]
  const done = go(s, { type: 'play', cardId: s.hands[0]![0]!.id, lane: 2 })
  expect(done).toMatchObject({ phase: 'over', winner: 0 })
})

const heroes = (rank: number) => [
  { card: card(rank, 'diamonds'), state: 'ready' as const },
  { card: card(7, 'spades'), state: 'ready' as const },
]

test('heroes: a mage casts once a turn for free, a warrior enters open', () => {
  const target = foe(5)
  const s = go(field([unit(4)], [target], { heroes: heroes(6) }, { heroes: true }), {
    type: 'cast',
    unit: target.uid,
  })
  expect(s.actions).toBe(3)
  expect(s.lanes[0]![1]![0]!.frozen).toBe(true)
  expect(duel52.play(s, 0, { type: 'cast', unit: target.uid }).ok).toBe(false)
  const brave = go(field([], [target], { heroes: heroes(1) }, { heroes: true }), {
    type: 'hero',
    lane: 0,
  })
  expect(brave.actions).toBe(4)
  expect(brave.lanes[0]![0]![0]).toMatchObject({ open: true, attacks: 2 })
  const enraged = field([unit(4)], [target], { heroes: heroes(8), deck: [] }, { heroes: true })
  expect(duel52.play(enraged, 0, { type: 'end' }).ok).toBe(false)
})

test('bannermen: a bomb, a champion and a whirlwind', () => {
  const banners = [[card(10, 'diamonds')], [card(3, 'diamonds'), card(11, 'diamonds')]]
  const board = (mine: Unit[], theirs: Unit[]) =>
    field(mine, theirs, { banners }, { banners: true })
  const [five, bomb] = [unit(5), foe(3, { open: false, damage: 1 })]
  const blown = go(board([five], [bomb]), strike(five, bomb))
  expect(blown.lanes[0]![0]).toEqual([])
  expect(blown.lanes[0]![1]![0]).toMatchObject({ open: true, damage: 0 })
  const [ten, jack, weak, other] = [unit(10), foe(11, { damage: 2 }), foe(4), foe(5)]
  const wind = go(board([ten], [jack, weak, other]), strike(ten, jack, weak, other))
  expect(damages(wind.lanes[0]![1])).toEqual([3, 1, 1])
})

test('forts: three open cards let the other side build one', () => {
  const crowd = [unit(8), unit(9), unit(10)]
  const forts = [unit(2, { open: false, owner: -1 }), unit(7, { open: false, owner: -1 })]
  const s = go(field(crowd, [foe(5)], { forts }, { forts: true }), { type: 'end' })
  expect(s.lanes[0]![1]!.at(-1)).toMatchObject({ base: true, owner: 1 })
  expect(s.forts).toHaveLength(1)
  expect(duel52.viewFor(s, 1).lanes[0]![1]!.at(-1)?.card?.rank).toBe(2)
  expect(duel52.viewFor(s, 0).lanes[0]![1]!.at(-1)?.card).toBe(null)
  const won = [0, null, null]
  const held = field(crowd, [], { forts, won, deck: [] }, { forts: true })
  expect(go(held, { type: 'end' }).lanes[0]![1]).toEqual([])
})

test('a pair waits for its frozen half, frost spares sleepers', () => {
  const [a, b] = [unit(5, { pair: 1 }), unit(5, { uid: 1, card: card(5, 'spades') })]
  const target = foe(8)
  const pair = [a, { ...b, pair: a.uid }]
  expect(duel52.play(field(pair, [target]), 0, strike(a, target)).ok).toBe(true)
  const half = pair.with(1, { ...pair[1]!, frozen: true })
  expect(duel52.play(field(half, [target]), 0, strike(a, target)).ok).toBe(false)
  const mage = unit(6, { open: false })
  const cold = go(field([mage], [foe(4, { open: false, base: true })]), flip(mage))
  expect(cold.lanes[0]![1]![0]!.frozen).toBe(false)
})

test('a lane is not decided while a fort is about to rise in it', () => {
  const crowd = [unit(8), unit(9), unit(10)]
  const forts = [unit(2, { open: false, owner: -1 })]
  const target = foe(5, { damage: 1 })
  const start = field(
    crowd,
    [target],
    { forts, won: [null, 0, null], deck: [], hands: [[], []], actions: 1 },
    { forts: true },
  )
  const s = go(start, strike(crowd[0]!, target))
  expect(s).toMatchObject({ phase: 'playing', turn: 1 })
  expect(s.lanes[0]![1]).toMatchObject([{ base: true, owner: 1 }])
})

test('a known fort is chosen before the first card of the turn is drawn', () => {
  const crowd = [unit(8), unit(9), unit(10)]
  const forts = [unit(2, { open: false, owner: -1 }), unit(7, { open: false, owner: -1 })]
  const start = field(crowd, [foe(5)], { forts, seen: [[], [forts[0]!.uid]] }, { forts: true })
  const asked = go(start, { type: 'end' })
  const held = asked.hands[1]!.length
  expect(asked.prompts).toEqual([{ type: 'fort', lane: 0 }])
  expect(held).toBe(start.hands[1]!.length)
  const done = go(asked, { type: 'fort', unit: forts[0]!.uid })
  expect(done.hands[1]).toHaveLength(held + 1)
})

test('a frozen Nine breaks the ice when it is turned over', () => {
  const nine = unit(9, { open: false, frozen: true })
  const herald = unit(5, { open: false })
  const s = go(field([herald, nine], [foe(8)]), flip(herald))
  expect(s.lanes[0]![0]![1]).toMatchObject({ open: true, frozen: false })
})
