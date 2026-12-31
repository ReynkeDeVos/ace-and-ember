import { expect, test } from 'vitest'

import { awaitsSignal, nextComputer } from '#/bots/company'
import { heedSignals, withSignals } from '#/bots/signals'
import { think } from '#/bots/think'
import { card } from '#/games/cards'
import { TABLE_GAMES } from '#/games/catalog'
import { createRegicide, type RegicideState } from '#/games/regicide'
import { TABLES } from '#/games/tables'

test.each(TABLE_GAMES)('%s: a table of people and computers plays to the end', (game) => {
  const rules = TABLES[game]
  const seats = Math.max(...rules.seats)
  const isComputer = (seat: number) => seat >= seats / 2
  let state = rules.create(4, seats, null)
  let computers = 0
  for (let i = 0; i < 4000 && rules.turnOf(state) !== null; i++) {
    const next = nextComputer(game, state, seats, isComputer)
    // The people play at random moments, also while a computer could move.
    const person = rules.turnsOf(state).find((seat) => !isComputer(seat))
    const seat = next && (person === undefined || i % 2) ? next.seat : person!
    if (isComputer(seat)) computers += 1
    const thought = think(game, state, 'easy', { seat, most: 6 })
    const result = rules.play(state, seat, heedSignals(game, state, thought, isComputer))
    if (!result.ok) throw new Error(result.reason)
    state = withSignals(game, result.state, isComputer)
  }
  expect(rules.turnOf(state)).toBeNull()
  expect(nextComputer(game, state, seats, isComputer)).toBeNull()
  expect(computers).toBeGreaterThan(0)
})

const isLate = (seat: number) => seat > 1
const asked = (signals: RegicideState['signals']): RegicideState => ({
  ...createRegicide(1, 4),
  phase: 'chooseNext',
  turn: 2,
  enemy: card(11, 'clubs'),
  signals,
})
const choose = (player: number) => ({ type: 'chooseNext', player })

test('after a Jester a computer waits for the people and heeds them', () => {
  const heed = (signals: RegicideState['signals'], player: number) =>
    heedSignals('regicide', asked(signals), choose(player), isLate)
  expect(awaitsSignal('regicide', asked([null, 'pass', null, null]), isLate)).toBe(true)
  expect(awaitsSignal('regicide', asked(['pass', 'pass', null, null]), isLate)).toBe(false)
  expect(heed(['pass', 'ready', null, null], 3)).toEqual(choose(1))
  expect(heed(['pass', null, null, null], 0)).toEqual(choose(2))
  expect(heed(['pass', null, null, null], 3)).toEqual(choose(3))
})
