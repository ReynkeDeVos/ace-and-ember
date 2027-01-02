import { expect, test } from 'vitest'

import { awaitsSignal, nextComputer, tableTalk, TIME_TO_ANSWER, timeToChoose } from '#/bots/company'
import { imagineDuel } from '#/bots/duels'
import { infernoMind } from '#/bots/inferno'
import { crownMind, cuttleMind, duel52Mind, regicideMind } from '#/bots/minds'
import { heedSignals, withSignals } from '#/bots/signals'
import { think } from '#/bots/think'
import { card } from '#/games/cards'
import { TABLE_GAMES, type TableGame } from '#/games/catalog'
import { chooseRemark, type Remark } from '#/games/chatter'
import { createInferno } from '#/games/inferno'
import { createRegicide, type RegicideState } from '#/games/regicide'
import { TABLES } from '#/games/tables'
import { setLanguageSource } from '#/lib/language'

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

const wait = (signals: RegicideState['signals'], people: number) =>
  timeToChoose('regicide', asked(signals), 4, (seat) => seat >= people)

const claim = (waiting: number[], people: number) => {
  const state = { ...createInferno(1, 4), phase: 'claim' as const, turn: 3, waiting }
  return timeToChoose('inferno', state, 4, (seat) => seat >= people)
}

test('a computer that asks who goes next has patience', () => {
  expect(wait([null, null, null, null], 1), 'one person has all the time').toBe(Infinity)
  expect(wait([null, 'pass', null, null], 2), 'several have some time').toBe(TIME_TO_ANSWER)
  const answered = wait(['ready', 'pass', null, null], 2)
  expect(answered, 'then it chooses soon').toBeGreaterThan(0)
  expect(answered).toBeLessThan(5000)
  expect(timeToChoose('regicide', createRegicide(1, 4), 4, isLate), 'nobody is asked').toBeNull()
  // In Inferno whoever wants the Jester takes it, so the people are asked first as well.
  expect(claim([0, 2], 1)).toBe(Infinity)
  expect(claim([1, 2], 2)).toBe(TIME_TO_ANSWER)
  expect(claim([2], 1), 'every person has passed').toBeNull()
})

test('after a Jester a computer waits for the people and heeds them', () => {
  const heed = (signals: RegicideState['signals'], player: number) =>
    heedSignals('regicide', asked(signals), choose(player), isLate)
  expect(awaitsSignal('regicide', asked([null, 'pass', null, null]), isLate)).toBe(true)
  expect(awaitsSignal('regicide', asked(['pass', 'pass', null, null]), isLate)).toBe(false)
  expect(heed(['pass', 'ready', null, null], 3)).toEqual(choose(1))
  expect(heed([null, null, null, 'ready'], 0)).toEqual(choose(3))
  expect(heed([null, 'ready', null, 'ready'], 2)).toEqual(choose(1))
  expect(heed(['pass', null, null, null], 0)).toEqual(choose(2))
  expect(heed(['pass', null, null, null], 3)).toEqual(choose(3))
  // The chooser has no cards and the other computer would rather not, so the silent person goes.
  const stuck = asked(['pass', null, null, 'pass'])
  stuck.hands[2] = []
  expect(heedSignals('regicide', stuck, choose(0), isLate)).toEqual(choose(1))
})

// The states are typed where they are made, and each game only meets its own.
// oxlint-disable-next-line typescript/no-explicit-any
const IMAGINE: [TableGame, (state: any, seat: number, random: () => number) => object][] = [
  ['regicide', regicideMind.imagine],
  ['inferno', infernoMind.imagine],
  ['cuttle', cuttleMind.imagine],
  ['crown', crownMind.imagine],
  ['duel52', duel52Mind.imagine],
  ['duels', imagineDuel],
]
test.each(IMAGINE)(
  '%s: a computer only says what it can know from its own seat',
  (game, imagine) => {
    const rules = TABLES[game]
    const seats = Math.max(...rules.seats)
    const isComputer = (seat: number) => seat >= seats / 2
    let remarks = 0
    for (const seed of [1, 2, 3, 4]) {
      let state = rules.create(seed, seats, null)
      for (let i = 0; i < 150; i++) {
        const seat = rules.turnOf(state)
        if (seat === null) break
        const result = rules.play(state, seat, think(game, state, 'easy', { seat, most: 6 }))
        if (!result.ok) throw new Error(result.reason)
        const change: [object, object] = [state, result.state]
        const said = tableTalk(game, change, seat, seats, isComputer)
        for (const remark of said) {
          // All cards that the speaker cannot see are dealt anew, and it still says the same.
          const seen = change.map((table) => imagine(table, remark.seat, Math.random))
          expect(isComputer(remark.seat)).toBe(true)
          expect(tableTalk(game, [seen[0]!, seen[1]!], seat, seats, isComputer)).toContainEqual(
            remark,
          )
        }
        setLanguageSource(() => 'de')
        const german = tableTalk(game, change, seat, seats, isComputer)
        setLanguageSource(() => 'en')
        expect(
          german.map((remark) => [remark.seat, remark.lines.length]),
          'the same remarks in both languages',
        ).toEqual(said.map((remark) => [remark.seat, remark.lines.length]))
        remarks += said.length
        state = result.state
      }
    }
    expect(remarks).toBeGreaterThan(3)
  },
)

test.each(['gin', 'cuttle', 'duel52'] as const)(
  '%s for four: the computers of the game beside yours are heard, but not their small talk',
  (game) => {
    const rules = TABLES[game]
    let heard = 0
    for (const seed of [1, 2, 3, 4]) {
      let state = rules.create(seed, 4, { ...rules.options(null), cup: 'single' })
      for (let i = 0; i < 150; i++) {
        const turns = rules.turnsOf(state)
        const seat = turns.find((one) => !rules.sharesTable(state, 0, one)) ?? turns[0]
        if (seat === undefined) break
        const result = rules.play(state, seat, think(game, state, 'easy', { seat, most: 6 }))
        if (!result.ok) throw new Error(result.reason)
        if (!rules.sharesTable(state, 0, seat))
          for (const remark of tableTalk(game, [state, result.state], seat, 4, Boolean)) {
            expect(rules.sharesTable(state, seat, remark.seat)).toBe(true)
            expect(remark.weight).toBeGreaterThan(1)
            heard += 1
          }
        state = result.state
      }
    }
    expect(heard).toBeGreaterThan(0)
  },
)

test('among equal remarks anybody may speak up, and what was just said gives way', () => {
  const remarks = [
    { seat: 3, weight: 3, lines: ['Gin? Respect.'] },
    { seat: 2, weight: 3, lines: ['Gin!'] },
    { seat: 1, weight: 1, lines: ['Hm.'] },
  ] as const satisfies Remark[]
  const said = (lines: string[]) =>
    new Set(Array.from({ length: 200 }, () => chooseRemark(remarks, { at: 0, lines }, 1e6)?.remark))
  expect(said([])).toEqual(new Set([0, 1, undefined]))
  expect(said(['Gin? Respect.'])).toEqual(new Set([1, undefined]))
})
