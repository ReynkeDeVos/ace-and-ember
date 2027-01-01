import { expect, test, vi } from 'vitest'

import { isOpenGame, OPEN_GAMES, TABLE_GAMES, waysToPlay, type TableGame } from '#/games/catalog'
import { collapsi, readyForAll, SIMPLE } from '#/games/collapsi'
import { TABLES } from '#/games/tables'
import { loadDevice, saveDevice, type DeviceSave } from '#/lib/phone-save'

/** Does every seat see the same table as soon as the cards are dealt? */
function isOpen(game: TableGame) {
  const rules = TABLES[game]
  return rules.seats.every((seats) => {
    const state = rules.create(7, seats, null)
    const views = Array.from({ length: seats }, (_, seat) =>
      JSON.stringify({ ...rules.viewFor(state, seat), me: null }),
    )
    return new Set(views).size === 1
  })
}

test('only games without hidden cards are played on one device', () => {
  expect(TABLE_GAMES.filter(isOpen)).toEqual([...OPEN_GAMES])
  for (const game of TABLE_GAMES)
    expect(waysToPlay(game, 2).includes('device'), game).toBe(isOpenGame(game))
  // Alone there is nobody to take turns with.
  expect(waysToPlay('collapsi', 1)).toEqual(['computer'])
})

test('another seat can begin, and the first Jack is theirs', () => {
  const fox = collapsi.create(5, 2, SIMPLE)
  const owl = collapsi.create(5, 2, SIMPLE, 1)
  expect([fox.turn, owl.turn]).toEqual([0, 1])
  expect(owl.pawns).toEqual(fox.pawns.toReversed())
})

test('one tap is enough for everybody at the device to go on', () => {
  let state = collapsi.create(3, 3, { ...SIMPLE, match: true })
  while (state.step !== 'scored') {
    const result = collapsi.play(state, state.turn, collapsi.movesOf(state)[0]!)
    if (!result.ok) throw new Error(result.reason)
    state = result.state
  }
  // The result stays until somebody has tapped.
  expect(readyForAll(state)).toBe(state)
  const tapped = collapsi.play(state, 0, { type: 'next' })
  if (!tapped.ok) throw new Error(tapped.reason)
  expect(readyForAll(tapped.state)).toMatchObject({ round: 2, first: 1 })
})

test('a game on one device waits apart from the one against the computer', () => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  })
  const save: DeviceSave = {
    players: 2,
    options: { ...SIMPLE },
    seating: 'across',
    first: 1,
    state: collapsi.create(5, 2, SIMPLE),
  }
  saveDevice('collapsi', save)
  expect(loadDevice('collapsi')).toEqual(save)
  expect([...store.keys()]).toEqual(['ace-and-ember:device:collapsi'])
  // Nobody sits at the seat that should begin.
  saveDevice('collapsi', { ...save, first: 3 })
  expect(loadDevice('collapsi')).toBeNull()
  vi.unstubAllGlobals()
})
