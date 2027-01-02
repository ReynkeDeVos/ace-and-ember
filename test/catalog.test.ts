import { readFileSync, statSync } from 'node:fs'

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
import { setLanguageSource } from '#/lib/language'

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
  for (const language of ['de', 'en'] as const) {
    setLanguageSource(() => language)
    const { what, how } = ABOUT[game]()
    expect(what.length, what).toBeLessThan(210)
    for (const line of how) expect(line.length, line).toBeLessThan(115)
  }
  const { links } = ABOUT[game]()
  for (const url of [
    links.bgg,
    links.shop?.url ?? links.bgg,
    links.site ?? links.bgg,
    ...Object.values(links.rules),
    ...Object.values(links.video),
    ...(links.more ?? []).flatMap(({ en, de }) => en ?? de ?? []),
  ])
    // A booklet of our own is small enough for a phone on the road.
    if (url.startsWith('/')) expect(statSync(`public${url.split('#')[0]}`).size).toBeLessThan(2e6)
    else expect(URL.canParse(url), url).toBe(true)
})

test.each(GAMES)('%s has its own colours, its back and its pace', (game) => {
  const css = readFileSync('src/styles.css', 'utf8')
  const block = css.split(`[data-game='${game}'] {`).find((part) => part.startsWith('\n  --ground'))
  for (const name of ['ground', 'panel', 'mid', 'accent', 'light', 'night', 'back', 'edge', 'beat'])
    expect(block?.split('}')[0]).toContain(`--${name}: `)
})
