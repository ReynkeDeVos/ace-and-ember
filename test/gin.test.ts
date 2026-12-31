import { expect, test } from 'vitest'

import { card, type Card } from '#/games/cards'
import { arrange, finalScore, gin, totalOf, type GinAction, type GinState } from '#/games/gin'

import { expectComplete, expectSecret, ids, mustPlay, playOut } from './playout'

const hand = (text: string): Card[] =>
  text.split(' ').map((name) => {
    const suit = { c: 'clubs', d: 'diamonds', h: 'hearts', s: 'spades' } as const
    const letter = name.slice(-1)
    if (letter !== 'c' && letter !== 'd' && letter !== 'h' && letter !== 's') throw new Error(name)
    return card(Number(name.slice(0, -1)), suit[letter])
  })

/** Keeps what fits and knocks at once, or a random match to one hundred takes far too long. */
const eager: typeof gin = {
  ...gin,
  movesOf: (state) => {
    const moves = gin.movesOf(state)
    const knocks = moves.filter((move) => move.type === 'knock')
    if (knocks.length > 0) return knocks
    if (state.step !== 'discard') return moves
    const cards = state.cards[state.turn] ?? []
    const left = (move: GinAction) =>
      totalOf(arrange(cards.filter((c) => !('cardId' in move) || c.id !== move.cardId)).deadwood)
    const least = Math.min(...moves.map(left))
    return moves.filter((move) => left(move) === least)
  },
}

test('random games end, keep every card and every secret', { timeout: 40_000 }, () => {
  for (const seats of [2, 3])
    for (const mode of ['classic', 'oklahoma'] as const)
      for (let seed = 1; seed <= 2; seed++)
        playOut(eager, { seed, seats, options: { mode } }, (s) => {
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
  ...gin.create(1, 2, { mode: 'classic' }),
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
  const s = gin.create(5, 2, { mode: 'classic' })
  expect(s.turn).not.toBe(s.dealer)
  const refused = mustPlay(gin, s, { type: 'refuse' }, { type: 'refuse' })
  expect(refused.turn).toBe(s.turn)
  expect(gin.movesOf(refused)).toEqual([{ type: 'draw' }])
})

test('Oklahoma: the first card sets the limit and a spade doubles', () => {
  const s = start('1c 2c 3c 5d 5h 5s 9c 9d 9h 2d 13s', '4c 5c 13c 12d 11h 10s 8d 7d 6d 2h', {
    options: { mode: 'oklahoma' },
    limit: 1,
    double: true,
  })
  expect(gin.play(s, 0, { type: 'knock', cardId: 'spades-13' }).ok).toBe(false)
  const ok = mustPlay(gin, { ...s, limit: 2 }, { type: 'knock', cardId: 'spades-13' })
  expect(ok.result?.points).toBe(80)
})

test('the pad adds the game and the boxes, and twice the game when the other has nothing', () => {
  expect(finalScore({ scores: [104, 30], boxes: [3, 1], winner: 0 }, 0).total).toBe(264)
  expect(finalScore({ scores: [104, 30], boxes: [3, 1], winner: 0 }, 1).total).toBe(50)
  expect(finalScore({ scores: [104, 0], boxes: [3, 0], winner: 0 }, 0).game).toBe(200)
})

test('laying off fills a run before a set, so the next card can follow', () => {
  const s = start('7c 7d 7s 4h 5h 6h 1c 1d 1s 2s 13s', '7h 8h 11c 11d 11h 12c 12d 12h 9s 9d')
  const done = mustPlay(gin, s, { type: 'knock', cardId: 'spades-13' })
  expect(ids(done.result?.rival?.laidOff ?? [])).toEqual(['hearts-7', 'hearts-8'])
})
