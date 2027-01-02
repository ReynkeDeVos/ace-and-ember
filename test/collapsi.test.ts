import { expect, test } from 'vitest'

import {
  collapsi,
  nextTile,
  reach,
  SIMPLE,
  type CollapsiOptions,
  type CollapsiState,
  type Tile,
} from '#/games/collapsi'
import { newsOf, placeOf } from '#/games/ui/collapsi-board'

import { expectComplete, ids, mustPlay, playOut } from './playout'

const start = (more: Partial<CollapsiOptions> = {}, seats = 2) =>
  collapsi.create(5, seats, { ...SIMPLE, ...more })
/** A small board with the given numbers, row by row. */
const board = (numbers: number[], more: Partial<CollapsiState> = {}): CollapsiState => {
  const state = start()
  const tiles = state.tiles.map((tile, i): Tile => {
    const rank = numbers[i] ?? 0
    return { ...tile, card: { ...tile.card, rank: rank || 1 }, down: rank === 0 }
  })
  return { ...state, tiles, pawns: [0, 15], ...more }
}

test('random games of every variant end and keep every card', () => {
  for (const seats of [2, 3, 4])
    for (const size of ['small', 'big'] as const)
      for (const bits of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const options = { board: size, shift: bits % 2 > 0, choice: bits % 4 > 1, match: bits > 3 }
        playOut(collapsi, { seed: bits * 7 + seats, seats, options }, (s) => {
          expectComplete(ids(s.tiles.map((tile) => tile.card)), s.options.board === 'big' ? 36 : 16)
          const places = new Set(s.tiles.map((tile) => `${tile.row} ${tile.col}`))
          expect(places.size).toBe(s.tiles.length)
        })
      }
})

test('the board goes on at the other edge, and a pawn walks exactly its number', () => {
  const s = board([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1])
  expect([...reach(s, 0).keys()].toSorted((a, b) => a - b)).toEqual([1, 3, 4, 12])
  const two = board([2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1])
  // Two steps never end on the start. The other pawn stands on 15.
  expect([...reach(two, 0).keys()].toSorted((a, b) => a - b)).toEqual([2, 5, 7, 8, 13])
})

test('a collapsed card is closed, the card of the other pawn can be passed', () => {
  const s = board([2, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], { pawns: [0, 1] })
  expect(reach(s, 0).get(2)).toEqual([0, 1, 2])
  expect(reach(s, 0).has(1)).toBe(false)
  expect([...reach(s, 0).values()].flat()).not.toContain(4)
})

test('the card a move began on collapses, and whoever cannot move loses', () => {
  // Only one card is left beside the first pawn, and nothing beside the second.
  const s = board([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], { pawns: [0, 10] })
  const done = mustPlay(collapsi, s, { type: 'move', tile: 1, shift: null })
  expect(done.tiles[0]!.down).toBe(true)
  expect(done).toMatchObject({ phase: 'over', winner: 0, gained: [2, 0] })
})

test('a match counts the cards that still stand and alternates who begins', () => {
  const s = board([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], {
    pawns: [0, 10],
    options: { ...SIMPLE, match: true },
    scores: [3, 9],
  })
  const scored = mustPlay(collapsi, s, { type: 'move', tile: 1, shift: null })
  expect(scored).toMatchObject({ phase: 'playing', step: 'scored', scores: [5, 9] })
  const next = mustPlay(collapsi, scored, { type: 'next' }, { type: 'next' })
  expect(next).toMatchObject({ round: 2, first: 1 })
})

test('a sliding board takes its pawns along and leaves gaps that stop a walk', () => {
  const s = board([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], {
    options: { ...SIMPLE, shift: true },
  })
  const slid = mustPlay(collapsi, s, { type: 'move', tile: 1, shift: 'down' })
  expect(slid.tiles[1]).toMatchObject({ row: 1, col: 1 })
  // Row 0 has lost its second card: from the third one there is a gap on the left.
  expect(nextTile(slid.tiles, 2, 'left')).toBe(null)
  expect(nextTile(slid.tiles, 3, 'right')).toBe(0)
})

test('three players need the big board and one Jack collapses at once', () => {
  const s = start({}, 3)
  expect(s.tiles).toHaveLength(36)
  expect(s.tiles.filter((tile) => tile.down)).toHaveLength(1)
})

test('whoever falls first comes last, and the one left standing is first', () => {
  const four = { out: [0, 1, 3], seats: 4 }
  expect([0, 1, 2, 3].map((seat) => placeOf(four, seat))).toEqual([4, 3, 1, 2])
  expect([0, 1].map((seat) => placeOf({ out: [1], seats: 2 }, seat))).toEqual([1, 2])
})

test('the sentence below the table names everybody who fell with this move, and nobody else', () => {
  const state = { ...start({}, 4), me: 0, path: { seat: 0, tiles: [0, 1] }, out: [2, 3, 1] }
  const fallen = (fell: number) =>
    ['A', 'B', 'C', 'D'].filter((name) =>
      newsOf({ ...state, fell }, (seat) => 'ABCD'[seat]!).includes(`${name} has nowhere`),
    )
  expect([0, 1, 2, 3].map(fallen)).toEqual([[], ['B'], ['B', 'D'], ['B', 'C', 'D']])
})
