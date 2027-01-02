import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { TableGame } from '#/games/catalog'
import { timeToShow } from '#/games/follow'
import { createRegicide, playRegicide, viewFor } from '#/games/regicide'
import type { TableState } from '#/games/table-protocol'
import { createShowing } from '#/lib/table-showing'

/** One card is shown for this long. */
const LOOK = timeToShow({ seat: 0, cards: [{ id: 'clubs-2', rank: 2, suit: 'clubs' }] })
const ME = 2

// The clock stands still until a test lets time pass.
beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
const pass = (time: number) => vi.advanceTimersByTimeAsync(time)

/** A game in which the first two players attack in turn with one card each, seen by the third. */
function movesSeen() {
  let game = createRegicide(1, 3)
  const seen = [viewFor(game, ME)]
  for (const turn of [0, 1, 0, 1]) {
    // Nobody pays for the hits here.
    const table = { ...game, turn, phase: 'play' as const }
    const card = table.hands[turn]!.find(({ rank }) => rank > 1)!
    const result = playRegicide(table, { type: 'attack', cardIds: [card.id] })
    if (!result.ok) throw new Error(result.reason)
    game = result.state
    seen.push(viewFor(game, ME))
  }
  return seen
}
const SEEN = movesSeen()
/** The table after this many moves. */
const after = (moves: number, wait = 0): TableState => at(moves + 1, SEEN[moves], wait)
const at = (rev: number, game: unknown, wait = 0): TableState => ({
  type: 'state',
  rev,
  wait,
  me: ME,
  seats: [],
  level: 'easy',
  gameId: 'regicide',
  options: {},
  game,
  moves: [],
})
const words = (text: string, wait = 0) => ({
  type: 'said' as const,
  said: [{ seat: 0, text }],
  wait,
})

/** A phone that writes down what it shows and when. It has seen the table before the first move. */
async function phone() {
  const began = performance.now()
  let log: string[] = []
  const write = (text: string) => log.push(`${performance.now() - began} ${text}`)
  const page = { visible: true, dealt: Promise.resolve(), broken: false }
  const acted = { current: false }
  const showing = createShowing(
    {
      state: (state) => write(state ? `table ${state.rev}` : 'no table'),
      locked: (game) => game && write(`locked ${game}`),
      online() {},
      spot: (spot) => write(spot ? 'large' : 'not large'),
      said: (said) => said && write(`says ${said[0]?.text}`),
      refusal: (reason) => reason && write(`refused ${reason}`),
    },
    {
      now: () => performance.now(),
      wait: (time) => new Promise((resolve) => setTimeout(resolve, time)),
      isVisible: () => page.visible,
      whenDealt: () => page.dealt,
      reportError: (error) => write(String(error)),
      withCardMotion(change, { deals } = {}) {
        if (page.broken) throw new Error('broken')
        write(deals ? 'deals' : 'moves')
        change()
      },
    },
    acted,
  )
  showing.take(after(0))
  await pass(0)
  log = []
  return { ...showing, page, acted, log: () => log.splice(0) }
}

test('the cards of a move are shown before it takes effect, and the next move waits for that', async () => {
  const { take, log } = await phone()
  take(after(1))
  await pass(100)
  take(after(2))
  await pass(2 * LOOK)
  expect(log()).toEqual([
    '0 moves',
    '0 large',
    `${LOOK} moves`,
    `${LOOK} not large`,
    `${LOOK} table 2`,
    `${LOOK} moves`,
    `${LOOK} large`,
    `${2 * LOOK} moves`,
    `${2 * LOOK} not large`,
    `${2 * LOOK} table 3`,
  ])
})

test('a friend ends the game while a card is shown, and nothing more of it comes', async () => {
  const { take, log } = await phone()
  take(after(1))
  take(words('Well played', LOOK))
  take(after(2))
  await pass(1000)
  log()
  take(at(4, null))
  await pass(5 * LOOK)
  expect(log()).toEqual(['1000 not large', '1000 moves', '1000 not large', '1000 table 4'])
})

test('a move that still waits for its time never comes when the game ends or the phone wakes up', async () => {
  const [ends, wakes] = [await phone(), await phone()]
  for (const { take } of [ends, wakes]) take(after(1, 5000))
  await pass(1000)
  ends.take(at(3, null))
  wakes.drop()
  await pass(5000 + LOOK)
  expect(ends.log()).toEqual(['1000 moves', '1000 not large', '1000 table 3'])
  expect(wakes.log()).toEqual([])
})

test('a phone that wakes up in the middle of a move shows the newest table at once', async () => {
  const { take, drop, log } = await phone()
  for (const moves of [1, 2, 3]) take(after(moves))
  take(words('Well played', LOOK))
  await pass(1000)
  log()
  // It opens a new socket, and the table comes a little later.
  drop()
  await pass(80)
  take(after(4))
  await pass(5 * LOOK)
  expect(log()).toEqual(['1000 not large', '1080 moves', '1080 not large', '1080 table 5'])
})

test('what comes late from the last game is not shown in the next one', async () => {
  const { take, log } = await phone()
  take(words('Well played', 3000))
  take(at(4, null))
  take(at(5, SEEN[0]))
  take(after(1))
  await pass(5000)
  expect(log()).toEqual([
    '0 moves',
    '0 not large',
    '0 table 4',
    '0 deals',
    '0 not large',
    '0 table 5',
  ])
  take(words('Hello'))
  await pass(0)
  expect(log()).toEqual(['5000 says Hello'])
})

test('words from a game that was lost are not said in the one that is dealt over it', async () => {
  const { take, log } = await phone()
  take(words('Oh no', 3000))
  take(at(2, { ...SEEN[0], phase: 'lost' }))
  take(at(3, SEEN[0]))
  await pass(5000)
  expect(log()).toEqual([
    '0 moves',
    '0 not large',
    '0 table 2',
    '0 deals',
    '0 not large',
    '0 table 3',
  ])
})

test('a tap ends the look at the cards, but not the wait for the next move', async () => {
  const { take, skip, log } = await phone()
  take(after(1))
  take(after(2, 5000))
  await pass(1000)
  log()
  skip()
  await pass(1000)
  expect(log()).toEqual(['1000 moves', '1000 not large', '1000 table 2'])
  skip()
  await pass(2999)
  expect(log()).toEqual([])
  await pass(1)
  expect(log()).toEqual(['5000 moves', '5000 large'])
})

test('all phones show the move of a computer together, whoever moved before it', async () => {
  const [mover, other] = [await phone(), await phone()]
  const both = [mover, other]
  mover.acted.current = true
  for (const { take } of both) {
    take(after(1))
    take(after(2, 5000))
  }
  await pass(LOOK)
  expect(mover.log(), 'nobody looks at their own cards').toEqual([
    '0 moves',
    '0 not large',
    '0 table 2',
  ])
  expect(other.log().at(-1)).toBe(`${LOOK} table 2`)
  await pass(5000 + LOOK)
  const together = ['moves', 'large'].map((text) => `5000 ${text}`)
  for (const { log } of both) expect(log().slice(0, 2)).toEqual(together)
})

test('the words to a move come after it, and hold up no other move', async () => {
  const { take, log } = await phone()
  take(after(1))
  // The phone was late with the move, so its words have to wait for it.
  take(words('Well played', 1000))
  await pass(LOOK)
  expect(log().slice(-2)).toEqual([`${LOOK} table 2`, `${LOOK} says Well played`])
  take(words('Take your time', 2000))
  take(after(2))
  await pass(0)
  expect(log()).toEqual([`${LOOK} moves`, `${LOOK} large`])
})

test('a closed table shows and says nothing more', async () => {
  const { take, drop, log } = await phone()
  take(after(1))
  take(words('Well played', 1000))
  take(after(2))
  await pass(500)
  log()
  drop()
  await pass(5 * LOOK)
  expect(log()).toEqual(['500 not large'])
})

test('a table that needs a password goes away after the move, and comes back without one', async () => {
  const { take, log } = await phone()
  take(after(1))
  take({ type: 'locked', gameId: 'duels' })
  await pass(LOOK)
  expect(log().slice(-3)).toEqual([`${LOOK} table 2`, `${LOOK} no table`, `${LOOK} locked duels`])
  take(after(2))
  await pass(0)
  expect(log()).toEqual([`${LOOK} not large`, `${LOOK} table 3`])
})

test('a move waits until the cards are dealt, unless it is your own', async () => {
  const { take, page, acted, log } = await phone()
  page.dealt = new Promise((resolve) => setTimeout(resolve, 4000))
  take(after(1))
  await pass(3999)
  expect(log()).toEqual([])
  await pass(1 + LOOK)
  expect(log().slice(0, 2)).toEqual(['4000 moves', '4000 large'])

  page.dealt = new Promise(() => {})
  acted.current = true
  take({ type: 'refused', reason: 'Not now' })
  await pass(0)
  expect(log()).toEqual([`${4000 + LOOK} refused Not now`])
})

test('nobody looks at a phone that is put away, so a move takes effect at once', async () => {
  const { take, page, log } = await phone()
  page.visible = false
  take(after(1, 5000))
  await pass(0)
  expect(log()).toEqual(['0 moves', '0 not large', '0 table 2'])
})

test('a move that waits for the cards never comes when the phone wakes up meanwhile', async () => {
  const { take, drop, page, log } = await phone()
  page.dealt = new Promise((resolve) => setTimeout(resolve, 4000))
  take({ type: 'refused', reason: 'Not now' })
  take(after(1))
  drop()
  await pass(4000 + LOOK)
  expect(log()).toEqual([])
})

test('after a refused move, the next one of somebody else is shown again', async () => {
  const { take, acted, log } = await phone()
  acted.current = true
  take({ type: 'refused', reason: 'Not now' })
  take(after(1))
  await pass(0)
  expect(log()).toEqual(['0 refused Not now', '0 moves', '0 large'])
})

test('a friend who comes or goes is seen at once, and cuts off no animation', async () => {
  const { take, log } = await phone()
  take(after(0))
  await pass(0)
  expect(log()).toEqual(['0 not large', '0 table 1'])
})

test('a broken move does not stop the ones after it', async () => {
  const { take, page, log } = await phone()
  page.broken = true
  take(after(1))
  await pass(0)
  page.broken = false
  take(after(2))
  await pass(0)
  expect(log()).toEqual(['0 Error: broken', '0 moves', '0 large'])
})

test('nothing is said over a game that has ended, nor before its cards are dealt', async () => {
  const { take, page, log } = await phone()
  page.dealt = new Promise((resolve) => setTimeout(resolve, 4000))
  take(words('Good luck'))
  await pass(3999)
  expect(log()).toEqual([])
  await pass(1)
  expect(log()).toEqual(['4000 says Good luck'])
  take(at(2, { ...SEEN[0], phase: 'lost' }))
  await pass(0)
  log()
  take(words('My turn'))
  await pass(0)
  expect(log()).toEqual([])
})

test('a move in the other game of a cup shows at once, without moving your cards', async () => {
  const { take, log } = await phone()
  take(at(2, { ...SEEN[0], across: ['one point more'] }, 5000))
  await pass(0)
  expect(log()).toEqual(['0 not large', '0 table 2'])
})
