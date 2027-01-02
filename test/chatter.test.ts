import { afterEach, expect, test } from 'vitest'

import { heedSignals, signalFor, withSignals } from '#/bots/signals'
import { think } from '#/bots/think'
import { card } from '#/games/cards'
import { isTeam, type TableGame } from '#/games/catalog'
import { createRegicide, type RegicideState } from '#/games/regicide'
import { TABLES } from '#/games/tables'
import { setLanguageSource } from '#/lib/language'

import { dice } from './bot-games'

const TABLE: [TableGame, number, object][] = [
  ['regicide', 2, {}],
  ['regicide', 4, {}],
  ['inferno', 3, {}],
  ['gin', 3, {}],
  ['gin', 4, {}],
  ['cuttle', 2, {}],
  ['cuttle', 4, {}],
  ['cuttle', 2, { match: true }],
  ['crown', 2, { standAside: true }],
  ['duel52', 2, {}],
  ['duel52', 4, { cup: 'single' }],
  ['duels', 2, { rival: 'hero', start: 0 }],
  ['collapsi', 2, {}],
  ['collapsi', 4, { board: 'big' }],
]

test.each(TABLE)(
  'the others at a table of %s for %i have something to say',
  (game, players, options) => {
    const rules = TABLES[game]
    const lines = new Set<string>()
    const random = dice(7)
    for (let seed = 1; seed <= 8; seed++) {
      let state = rules.create(seed, players, options)
      for (let i = 0; i < 150; i++) {
        const seat = rules.turnsOf(state)[0]
        if (seat === undefined) break
        const action = think(game, state, 'easy', { seat, random, most: 6 })
        const result = rules.play(state, seat, action)
        if (!result.ok) throw new Error(result.reason)
        const remarks = rules.talk(rules.viewFor(state, 0), rules.viewFor(result.state, 0))
        for (const remark of remarks) {
          expect(remark.seat, 'never puts words into your mouth').toBeGreaterThan(0)
          expect(remark.seat).toBeLessThan(players)
          for (const line of remark.lines) lines.add(line)
        }
        state = result.state
      }
    }
    expect(lines.size).toBeGreaterThan(1)
    // Both games against the royals forbid every word about what a hand holds or needs.
    if (isTeam(game))
      expect([...lines].join(' ')).not.toMatch(
        /heart|diamond|club|spade|\bstars?\b|mage|need|please|leave|wish|hope/i,
      )
  },
)

const table = (hand: RegicideState['hands'][number]): RegicideState => ({
  ...createRegicide(1, 3),
  phase: 'chooseNext',
  immunityCancelled: true,
  enemy: card(11, 'clubs'),
  damage: 0,
  played: [],
  hands: [[card(2, 'hearts')], hand, [card(2, 'spades')]],
})

const isComputer = (seat: number) => seat > 0

test('after a Jester the computers say whether they would like to go', () => {
  // An attack of 10 with enough left to pay for the hit.
  expect(signalFor(table([card(10, 'hearts'), card(10, 'diamonds')]), 1)).toBe('ready')
  // Whatever it plays, it could not pay.
  expect(signalFor(table([card(2, 'hearts'), card(3, 'diamonds')]), 1)).toBe('pass')
  const mine = { ...table([card(10, 'hearts'), card(10, 'diamonds')]), turn: 0 }
  expect(withSignals('regicide', mine, isComputer)).toMatchObject({
    signals: [null, 'ready', 'pass'],
  })
  // When a computer chooses, the others tell it, but nobody speaks for you.
  expect(withSignals('regicide', { ...mine, turn: 1 }, isComputer)).toMatchObject({
    signals: [null, null, 'pass'],
  })
})

test('a computer that may choose never sends itself to its death', () => {
  const strong = [card(10, 'hearts'), card(10, 'diamonds')]
  const asked = (hand: typeof strong, signal: 'ready' | 'pass') =>
    withSignals(
      'regicide',
      {
        ...table(hand),
        // Seat 2 has played its last card and chooses.
        hands: [[card(2, 'hearts')], hand, []],
        turn: 2,
        signals: [signal, null, null],
      },
      isComputer,
    )
  const me = { type: 'chooseNext', player: 0 }
  expect(heedSignals('regicide', asked(strong, 'pass'), me, isComputer)).toMatchObject({
    player: 1,
  })
  expect(heedSignals('regicide', asked([], 'pass'), me, isComputer)).toBe(me)
  expect(
    heedSignals('regicide', asked(strong, 'ready'), { type: 'chooseNext', player: 1 }, isComputer),
  ).toEqual(me)
})

afterEach(() => setLanguageSource(() => 'en'))
test.each([
  [11, 'Der kämpft jetzt für uns.'],
  [12, 'Die kämpft jetzt für uns.'],
])('in German a royal of rank %i is spoken of as he or she', (rank, line) => {
  setLanguageSource(() => 'de')
  const before = createRegicide(1, 2)
  before.enemy = card(rank, 'hearts')
  before.damage = rank === 11 ? 15 : 25
  before.hands[0] = [card(5, 'spades'), card(9, 'clubs')]
  const result = TABLES.regicide.play(before, 0, { type: 'attack', cardIds: ['spades-5'] })
  if (!result.ok) throw new Error(result.reason)
  const views = [before, result.state].map((state) => TABLES.regicide.viewFor(state, 1))
  expect(TABLES.regicide.talk(views[0], views[1]).flatMap(({ lines }) => lines)).toContain(line)
})
