import { expect, test } from 'vitest'

import {
  arrange,
  finalScore,
  gin,
  PLAIN_GIN,
  totalOf,
  type GinOptions,
  type GinState,
} from '#/games/gin'

import { eager, hand } from './gin-hands'
import { expectComplete, expectSecret, ids, mustPlay, playOut } from './playout'

test('random games end, keep every card and every secret', { timeout: 40_000 }, () => {
  for (const seats of [2, 3])
    for (const mode of ['classic', 'oklahoma'] as const)
      for (let seed = 1; seed <= 2; seed++)
        playOut(eager, { seed, seats, options: { ...PLAIN_GIN, mode } }, (s) => {
          if (s.step === 'scored') return
          expectComplete(ids([...s.stock, ...s.pile, ...s.cards.flat()]), 52)
          // Everyone has seen a card that was taken from the open pile.
          const hands = s.cards.slice(1).flat()
          expectSecret(
            gin.viewFor(s, 0),
            [...s.stock, ...hands].filter((c) => c.id !== s.taken),
          )
        })
})

test('a card belongs to one meld only, and the best arrangement counts', () => {
  const best = arrange(hand('7c 7s 7h 8h 9h'))
  expect(totalOf(best.deadwood)).toBe(14)
  // Taking the seven for the run frees nothing, taking it for the set leaves 17.
  expect(best.melds).toEqual([hand('7h 8h 9h')])
  expect(arrange(hand('1c 2c 3c 4c 4d 4h 4s 5s 6s')).deadwood).toEqual([])
  expect(totalOf(arrange(hand('12s 13s 1s')).deadwood)).toBe(21)
})

const start = (mine: string, theirs: string, more: Partial<GinState> = {}): GinState => ({
  ...gin.create(1, 2, PLAIN_GIN),
  dealer: 1,
  turn: 0,
  step: 'discard',
  cards: [hand(mine), hand(theirs)],
  ...more,
})

test('a knock scores the difference, after the other player has laid off', () => {
  const s = start('1c 2c 3c 5d 5h 5s 9c 9d 9h 2d 13s', '4c 5c 13c 12d 11h 10s 8d 7d 6d 2h')
  const done = mustPlay(gin, s, { type: 'knock', cardId: 'spades-13' })
  // The 4 of Clubs, then the 5 of Clubs, extend the run.
  expect(ids(done.result?.rival?.laidOff ?? [])).toEqual(['clubs-4', 'clubs-5'])
  expect(done.result).toMatchObject({ kind: 'knock', winner: 0, points: 42 - 2 })
})

test('an equal count undercuts, gin never does and allows no laying off', () => {
  const s = start('1c 2c 3c 5d 5h 5s 9c 9d 9h 10d 13s', '4d 4h 4s 6c 7c 8c 11c 12c 13c 10h')
  const cut = mustPlay(gin, s, { type: 'knock', cardId: 'spades-13' })
  expect(cut.result).toMatchObject({ kind: 'undercut', winner: 1, points: 10 })
  const full = start('1c 2c 3c 4c 5d 5h 5s 9c 9d 9h 13s', '5c 4d 4h 4s 6s 7s 8s 11c 12d 13h')
  const clean = mustPlay(gin, full, { type: 'knock', cardId: 'spades-13' })
  expect(clean.result).toMatchObject({ kind: 'gin', winner: 0, points: 20 + 35 })
})

test('the card you took cannot go straight back, and 11 deadwood is too much', () => {
  const s = start('1c 2c 3c 5d 5h 5s 9c 9d 9h 11d 13s', '4c 5c 13c 12d 11h 10s 8d 7d 6d 2h', {
    taken: 'spades-13',
  })
  expect(gin.play(s, 0, { type: 'discard', cardId: 'spades-13' }).ok).toBe(false)
  const heavy = start('1c 2c 3c 5d 5h 5s 9c 9d 10h 2d 13s', '4c 5c 13c 12d 11h 10s 8d 7d 6d 2h')
  expect(gin.play(heavy, 0, { type: 'knock', cardId: 'spades-13' }).ok).toBe(false)
})

test('the first card is offered to both, then the stock opens', () => {
  const s = gin.create(5, 2, PLAIN_GIN)
  expect(s.turn).not.toBe(s.dealer)
  const refused = mustPlay(gin, s, { type: 'refuse' }, { type: 'refuse' })
  expect(refused.turn).toBe(s.turn)
  expect(gin.movesOf(refused)).toEqual([{ type: 'draw' }])
})

test('Oklahoma: the first card sets the limit and a spade doubles', () => {
  const s = start('1c 2c 3c 5d 5h 5s 9c 9d 9h 2d 13s', '4c 5c 13c 12d 11h 10s 8d 7d 6d 2h', {
    options: { ...PLAIN_GIN, mode: 'oklahoma' },
    limit: 1,
    double: true,
  })
  expect(gin.play(s, 0, { type: 'knock', cardId: 'spades-13' }).ok).toBe(false)
  const ok = mustPlay(gin, { ...s, limit: 2 }, { type: 'knock', cardId: 'spades-13' })
  expect(ok.result?.points).toBe(80)
})

const pad = (loser: number, more: Partial<GinOptions> = {}) => ({
  scores: [104, loser],
  boxes: [3, 1],
  winner: 0,
  options: { ...PLAIN_GIN, ...more },
})

test('the pad adds the game and the boxes, and twice the game when the other has nothing', () => {
  expect(finalScore(pad(30), 0).total).toBe(264)
  expect(finalScore(pad(30), 1).total).toBe(50)
  expect(finalScore(pad(0), 0)).toMatchObject({ game: 200, total: 364 })
  // The variations: boxes of 25, and everything twice against nothing.
  expect(finalScore(pad(30, { bonus: 'equal' }), 0).total).toBe(279)
  expect(finalScore(pad(0, { shutout: true }), 0)).toMatchObject({ double: true, total: 528 })
  expect(finalScore(pad(30, { shutout: true }), 0)).toMatchObject({ double: false, total: 264 })
})

test('laying off fills a run before a set, so the next card can follow', () => {
  const s = start('7c 7d 7s 4h 5h 6h 1c 1d 1s 2s 13s', '7h 8h 11c 11d 11h 12c 12d 12h 9s 9d')
  const done = mustPlay(gin, s, { type: 'knock', cardId: 'spades-13' })
  expect(ids(done.result?.rival?.laidOff ?? [])).toEqual(['hearts-7', 'hearts-8'])
})

test('of two equal arrangements the knocker lays down the one that helps the other side least', () => {
  const s = start('5c 5d 5s 5h 6h 7h 8h 2c 3d 4s 13s', '10c 10d 10h 9c 9d 9s 4h 1c 2d 3s')
  const done = mustPlay(gin, s, { type: 'knock', cardId: 'spades-13' })
  // With four 5s the 4 of Hearts finds no run.
  expect(done.result).toMatchObject({ kind: 'knock', winner: 0, points: 1 })
})

const EVEN = '4d 4h 4s 6c 7c 8c 11c 12c 13c 10h'
const WELL = '1c 2c 3c 5d 5h 5s 9c 9d 9h 2d 13s'
const BADLY = '4c 5c 13c 12d 11h 10s 8d 7d 6d 2h'
const KNOCK = { type: 'knock', cardId: 'spades-13' } as const
const using = (options: Partial<GinOptions>, more: Partial<GinState> = {}) =>
  start(WELL, BADLY, { options: { ...PLAIN_GIN, ...options }, ...more })

const points = (bonus: GinOptions['bonus'], mine: string, theirs: string) =>
  mustPlay(gin, { ...using({ bonus }), cards: [hand(mine), hand(theirs)] }, KNOCK).result?.points

test('variation: other bonuses for gin and undercut', () => {
  const even = '1c 2c 3c 5d 5h 5s 9c 9d 9h 10d 13s'
  expect([points('high', even, EVEN), points('equal', even, EVEN)]).toEqual([20, 25])
  const clean = '1c 2c 3c 4c 5d 5h 5s 9c 9d 9h 13s'
  expect(points('high', clean, '5c 4d 4h 4s 6s 7s 8s 11c 12d 13h')).toBe(25 + 35)
})

const next = (dealer: GinOptions['dealer']) =>
  mustPlay(gin, using({ dealer }), KNOCK, { type: 'next' }, { type: 'next' }).dealer

test('variation: who deals the next hand', () => {
  // Seat 0 wins and seat 1 has dealt.
  expect([next('winner'), next('loser'), next('turns')]).toEqual([0, 1, 0])
})

test('variation: eleven cards for the one who begins, and no open card', () => {
  const s = gin.create(5, 2, { ...PLAIN_GIN, eleven: true })
  expect([s.pile.length, s.step, s.cards[s.turn]?.length]).toEqual([0, 'discard', 11])
  expect(gin.movesOf(s).every(({ type }) => type === 'discard')).toBe(true)
  const on = mustPlay(gin, s, gin.movesOf(s)[0]!)
  expect([on.turn, on.step]).toEqual([s.dealer, 'draw'])
  expect(gin.movesOf(on)).toEqual([{ type: 'draw' }, { type: 'take' }])
})

test('variation: a card that is thrown back may only be taken to knock', () => {
  const before = { taken: 'spades-13', pile: hand('7c'), stock: hand('1d 1h 1s 3h 3s') }
  const back = { type: 'discard', cardId: 'spades-13' } as const
  expect(gin.play(using({}, before), 0, back).ok).toBe(false)
  const far = mustPlay(gin, using({ putBack: true }, before), back)
  expect([far.onlyKnock, gin.movesOf(far)]).toEqual(['back', [{ type: 'draw' }]])
  // After drawing, the turn goes on as usual.
  const drawn = mustPlay(gin, far, { type: 'draw' })
  expect(gin.movesOf(drawn).some(({ type }) => type === 'discard')).toBe(true)
  const near = using(
    { putBack: true },
    { ...before, cards: [hand(WELL), hand('1c 2c 3c 5d 5h 5s 9c 9d 9h 2d')] },
  )
  const taken = mustPlay(gin, near, back, { type: 'take' })
  expect(gin.movesOf(taken).every(({ type }) => type === 'knock')).toBe(true)
})

test('variation: the last discard may still be taken to knock', () => {
  const last = { stock: hand('1d 1h'), pile: hand('7c') }
  const drop = { type: 'discard', cardId: 'spades-13' } as const
  expect(mustPlay(gin, using({}, last), drop).result?.kind).toBe('void')
  expect(mustPlay(gin, using({ lastChance: true }, last), drop).result?.kind).toBe('void')
  const near = { ...last, cards: [hand(WELL), hand('1c 2c 3c 5d 5h 5s 11s 12s 9h 2d')] }
  const open = mustPlay(gin, using({ lastChance: true }, near), drop)
  expect(gin.movesOf(open)).toEqual([{ type: 'refuse' }, { type: 'take' }])
  expect(mustPlay(gin, open, { type: 'refuse' }).result?.kind).toBe('void')
  const taken = mustPlay(gin, open, { type: 'take' })
  expect(gin.movesOf(taken).every(({ type }) => type === 'knock')).toBe(true)
})

const boxes = (double: boolean) =>
  mustPlay(
    gin,
    using(
      { mode: 'oklahoma', moreBoxes: true },
      { double, cards: [hand('1c 2c 3c 4c 5d 5h 5s 9c 9d 9h 13s'), hand(BADLY)] },
    ),
    KNOCK,
  ).boxes

test('variation: in Oklahoma an ace asks for gin, and more boxes count', () => {
  const aces = Array.from({ length: 60 }, (_, seed) =>
    gin.create(seed, 2, { ...PLAIN_GIN, mode: 'oklahoma', aceGin: true }),
  ).filter(({ pile }) => pile[0]?.rank === 1)
  expect(aces.length).toBeGreaterThan(0)
  expect(aces.every(({ limit }) => limit === 0)).toBe(true)
  expect([boxes(false), boxes(true)]).toEqual([
    [3, 0],
    [5, 0],
  ])
})

test('variation: more boxes for an undercut', () => {
  const cards = [hand('1c 2c 3c 5d 5h 5s 9c 9d 9h 10d 13s'), hand(EVEN)]
  const done = mustPlay(gin, using({ mode: 'oklahoma', moreBoxes: true }, { cards }), KNOCK)
  expect([done.result?.kind, done.boxes]).toEqual(['undercut', [0, 2]])
})

test('variation: only a card that somebody threw away comes back with a limit', () => {
  const back = { type: 'discard', cardId: 'clubs-7' } as const
  const first = { cards: [hand(BADLY), hand(EVEN)], pile: hand('7c'), stock: hand('1d 1h 1s 3h') }
  const taken = (step: GinState['step']) =>
    mustPlay(gin, using({ putBack: true }, { ...first, step }), { type: 'take' })
  // Both times the pile held this one card only. The first one came from nobody.
  expect(mustPlay(gin, taken('offer'), back).onlyKnock).toBe(null)
  expect(mustPlay(gin, taken('draw'), back).onlyKnock).toBe('back')
  expect('fresh' in gin.viewFor(taken('offer'), 1)).toBe(false)
})

const same = (seats: number, plain: Partial<GinOptions>, more: Partial<GinOptions>) => {
  const made = [plain, { ...plain, ...more }].map((options) =>
    gin.create(11, seats, { ...PLAIN_GIN, ...options }),
  )
  expect({ ...made[1], options: null }).toEqual({ ...made[0], options: null })
}

test('a variation without its game changes nothing', () => {
  same(2, { mode: 'oklahoma' }, { eleven: true })
  same(2, {}, { aceGin: true, moreBoxes: true })
  const cards = [hand('1c 2c 3c 4c 5d 5h 5s 9c 9d 9h 13s'), hand(BADLY)]
  expect(mustPlay(gin, using({ moreBoxes: true }, { cards }), KNOCK).boxes).toEqual([1, 0])
  // With three, whoever has lost deals.
  const round = (dealer: GinOptions['dealer']) => {
    const s = { ...gin.create(3, 3, { ...PLAIN_GIN, dealer }), rng: 1 }
    const [seat, other] = s.pair
    const hands = s.cards.map((own, i) =>
      i === seat ? hand(WELL) : i === other ? hand(BADLY) : own,
    )
    const done = mustPlay(gin, { ...s, cards: hands, turn: seat, step: 'discard' as const }, KNOCK)
    return [mustPlay(gin, done, ...done.ready.map(() => ({ type: 'next' }) as const)).dealer, other]
  }
  for (const dealer of ['winner', 'loser', 'turns'] as const) {
    const [deals, lost] = round(dealer)
    expect(deals).toBe(lost)
  }
})
