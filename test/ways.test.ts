import { expect, test, vi } from 'vitest'

import { GAMES, GAME_INFO, waysToPlay } from '#/games/catalog'
import { computerRuns, endComputerRun } from '#/lib/computer-runs'

test('every game can be started, whatever number of players is chosen', () => {
  for (const game of GAMES)
    for (const count of [null, ...GAME_INFO[game].players])
      expect(waysToPlay(game, count), `${game} for ${count}`).not.toHaveLength(0)
})

test('the number of players decides which ways are offered', () => {
  expect(waysToPlay('regicide', null)).toEqual(['solo', 'computer', 'friends'])
  expect(waysToPlay('regicide', 1)).toEqual(['solo'])
  expect(waysToPlay('regicide', 3)).toEqual(['computer', 'friends'])
  expect(waysToPlay('gin', null)).toEqual(['computer', 'friends'])
  expect(waysToPlay('duels', 1)).toEqual(['computer'])
  expect(waysToPlay('loop', null)).toEqual(['solo'])
})

test('only a saved game with a state waits to be continued', () => {
  const cases: [saved: string | null, waits: boolean][] = [
    [null, false],
    ['{', false],
    ['{"state":null}', false],
    ['{"state":true}', false],
    ['{"state":{}}', true],
  ]
  for (const [saved, waits] of cases) {
    vi.stubGlobal('localStorage', { getItem: () => saved })
    expect(computerRuns('gin'), String(saved)).toBe(waits)
  }
  vi.unstubAllGlobals()
})

test('a game that is given up no longer waits, but its table stays set up', () => {
  let saved = '{"level":"hard","state":{}}'
  vi.stubGlobal('localStorage', {
    getItem: () => saved,
    setItem: (_: string, next: string) => (saved = next),
  })
  endComputerRun('gin')
  expect(computerRuns('gin')).toBe(false)
  expect(JSON.parse(saved)).toEqual({ level: 'hard', state: null })
  vi.unstubAllGlobals()
})
