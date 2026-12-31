import { expect, test } from 'vitest'

import { GAMES, GAME_INFO, waysToPlay } from '#/games/catalog'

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
