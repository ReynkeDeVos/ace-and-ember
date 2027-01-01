import { expect, test } from 'vitest'

import { duelOf, isOut, nextUp, winsOf, type CupState } from '#/games/cup'
import type { CuttleState } from '#/games/cuttle'
import { cuttleForAll, PLAIN_CUTTLE, type CuttleOptions } from '#/games/cuttle-cup'
import { shownOf } from '#/games/follow'
import { TABLES } from '#/games/tables'

import { expectSecret, playOut } from './playout'

type Cup = CupState<CuttleState>
const must = (state: CuttleState | Cup): Cup => {
  if (!('cup' in state)) throw new Error('These are no duels of a cup.')
  return state
}
const start = (options: Partial<CuttleOptions>, seats: number, seed = 1) =>
  must(cuttleForAll.create(seed, seats, { ...PLAIN_CUTTLE, ...options }))

/** Ends the running duels. The seats on the list win, and nobody wins the others. */
function end(state: Cup, ...winners: number[]): Cup {
  const duels = state.duels.map((game) => {
    const winner = game.at.findIndex((seat) => winners.includes(seat))
    return {
      ...game,
      duel: { ...game.duel, phase: 'over' as const, winner: winner === -1 ? null : winner },
    }
  })
  const done = duels.flatMap(({ n, at, duel: { winner } }) =>
    winner === null ? [] : [{ n, winner: at[winner]!, loser: at[1 - winner]! }],
  )
  return { ...state, duels, done: [...state.done, ...done] }
}
function onward(state: Cup): Cup {
  let now: CuttleState | Cup = state
  for (const seat of cuttleForAll.turnsOf?.(state) ?? []) {
    const result = cuttleForAll.play(now, seat, { type: 'onward' })
    if (!result.ok) throw new Error(result.reason)
    now = result.state
  }
  return must(now)
}

const isCup = (options: Partial<CuttleOptions>, seats: number) =>
  'cup' in cuttleForAll.create(1, seats, { ...PLAIN_CUTTLE, ...options })

test('the options decide together with the number of players', () => {
  expect(isCup({}, 2)).toBe(false)
  expect(isCup({ match: true }, 2)).toBe(true)
  expect(isCup({ match: true, cup: 'single' }, 3)).toBe(false)
  expect(isCup({ match: true }, 4)).toBe(false)
  expect(isCup({ cup: 'double' }, 4)).toBe(true)
  // Tables from before there were options.
  expect(TABLES.cuttle.options({})).toEqual(PLAIN_CUTTLE)
})

test('a match goes to whoever wins two games first, and a stalemate does not count', () => {
  const first = start({ match: true }, 2)
  const [a, b] = first.duels[0]!.at
  const again = onward(end(first))
  expect(again.duels[0]).toMatchObject({ n: 1, at: [b, a] })
  const second = onward(end(again, b))
  expect(second.duels[0], 'they take turns in going first').toMatchObject({ n: 2, at: [a, b] })
  expect(nextUp(end(second, b)), 'two to nothing').toEqual([])
  const third = onward(end(second, a))
  expect(third.duels[0]).toMatchObject({ n: 3, at: [b, a] })
  expect([winsOf(third, a), winsOf(third, b)]).toEqual([1, 1])
})

/** How many cards the first duel has before anybody plays. */
const deckOf = ({ duels: [game] }: Cup) =>
  [...game!.duel.deck, ...game!.duel.players.flatMap(({ hand }) => hand)].length

test('a match keeps its Jokers, and a tournament never has any', () => {
  const first = start({ match: true, jokers: true }, 2)
  expect([deckOf(first), deckOf(onward(end(first, 0)))]).toEqual([54, 54])
  expect(deckOf(start({ cup: 'single', jokers: true }, 4))).toBe(52)
  // A match that was saved before there was a choice.
  const { options: _options, ...old } = start({ match: true }, 2)
  expect(deckOf(onward(end(old, 0)))).toBe(52)
})

test('random matches and tournaments end with one winner and keep every secret', () => {
  const cups: [Partial<CuttleOptions>, number][] = [
    [{ match: true }, 2],
    [{ cup: 'single' }, 4],
    [{ cup: 'double' }, 4],
  ]
  for (const [options, seats] of cups)
    for (const seed of [1, 2, 3]) {
      const last = must(
        playOut(cuttleForAll, { seed, seats, options: { ...PLAIN_CUTTLE, ...options } }, (now) => {
          const state = must(now)
          const view = cuttleForAll.viewFor(state, 0)
          if (!('cup' in view)) throw new Error('A view of a cup knows its board.')
          expect(JSON.stringify(view)).not.toContain('"rng"')
          const own = duelOf(state, 0)
          const rival = own && view.mine?.view.players[1 - own.place]
          if (own && rival?.hand === null)
            expectSecret(
              { ...view.mine!.view, shown: [], events: [] },
              own.duel.players[1 - own.place]!.hand.filter(
                ({ id }) => !view.mine!.view.shown.some((card) => card.id === id),
              ),
            )
          for (const other of view.across)
            expect(Object.keys(other)).toEqual(['n', 'at', 'turn', 'score', 'left'])
        }),
      )
      const alive = Array.from({ length: seats }, (_, seat) => seat).filter((s) => !isOut(last, s))
      expect(alive).toEqual([last.winner])
    }
})

test('the cards of the other side are shown from your own duel only', () => {
  const state = start({ cup: 'single' }, 4)
  const [own, beside] = state.duels
  const play = (game: typeof own) => {
    const card = game!.duel.players[0]!.hand.find(({ rank }) => rank <= 10)!
    const result = cuttleForAll.play(state, game!.at[0], { type: 'points', cardId: card.id })
    if (!result.ok) throw new Error(result.reason)
    const me = own!.at[1]
    const views = [cuttleForAll.viewFor(state, me), cuttleForAll.viewFor(result.state, me)] as const
    return { card, shown: shownOf('cuttle', ...views) }
  }
  const { card, shown } = play(own)
  expect(shown).toEqual({ seat: 0, cards: [card] })
  expect(play(beside).shown).toBeNull()
})

test('a card that won is shown once, not again when somebody goes on', () => {
  for (const [options, seats] of [
    [{ match: true }, 2],
    [{ cup: 'double' }, 4],
  ] as const) {
    const ended = end(start(options, seats), 0, 1)
    const { at, duel } = ended.duels[0]!
    const card = duel.players[0]!.hand[0]!
    duel.events = [{ type: 'points', seat: 0, card, target: null }]
    for (const seat of Array.from({ length: seats }, (_, i) => i).filter((i) => i !== at[1])) {
      const result = cuttleForAll.play(ended, seat, { type: 'onward' })
      if (!result.ok) throw new Error(result.reason)
      const views = [ended, result.state].map((state) => cuttleForAll.viewFor(state, at[1]))
      expect(shownOf('cuttle', views[0], views[1])).toBeNull()
    }
  }
})
