import { expect, test } from 'vitest'

import { ABOUT } from '#/games/about'
import {
  friendsFor,
  GAME_INFO,
  GAMES,
  isSolo,
  isTableGame,
  PLAYER_COUNTS,
  playersOf,
} from '#/games/catalog'
import { TABLES } from '#/games/tables'

test.each(GAMES)('the home page counts the players of %s right', (game) => {
  expect(GAME_INFO[game].players).toEqual([
    ...(isSolo(game) || game === 'duels' ? [1] : []),
    ...(isTableGame(game) ? TABLES[game].seats : []),
  ])
})

test('the numbers of players read well', () => {
  expect(PLAYER_COUNTS).toEqual([1, 2, 3, 4])
  expect([playersOf('regicide'), playersOf('crown'), playersOf('loop')]).toEqual(['1–4', '2', '1'])
  expect(friendsFor('regicide')).toBe('2 to 4 players')
  expect(friendsFor('duels')).toBe('2 players')
})

test.each(GAMES)('the info about %s is short and has whole links', (game) => {
  const { what, how, links } = ABOUT[game]()
  expect(what.length).toBeLessThan(200)
  for (const line of how) expect(line.length).toBeLessThan(110)
  for (const url of [links.bgg, ...Object.values(links.rules), ...Object.values(links.video)])
    expect(URL.canParse(url)).toBe(true)
  // The info says that both are missing in German, or neither.
  expect(!links.rules.de).toBe(!links.video.de)
})
