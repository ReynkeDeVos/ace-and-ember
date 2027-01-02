import { expect, test } from 'vitest'

import { companyAt, TIME_TO_ANSWER } from '#/bots/company'
import { imagineDuel } from '#/bots/duels'
import { infernoMind } from '#/bots/inferno'
import { crownMind, cuttleMind, duel52Mind, regicideMind } from '#/bots/minds'
import { think } from '#/bots/think'
import { card } from '#/games/cards'
import { TABLE_GAMES, type TableGame } from '#/games/catalog'
import { chooseRemark, type Remark } from '#/games/chatter'
import { createInferno } from '#/games/inferno'
import { createRegicide, type RegicideState } from '#/games/regicide'
import { TABLES } from '#/games/tables'
import { setLanguageSource } from '#/lib/language'

import { dice } from './bot-games'

test.each(TABLE_GAMES)('%s: a table of people and computers plays to the end', (game) => {
  const rules = TABLES[game]
  const seats = Math.max(...rules.seats)
  const isComputer = (seat: number) => seat >= seats / 2
  const company = companyAt({ game, seats, isComputer, level: 'easy' })
  let state = rules.create(4, seats, null)
  let computers = 0
  const random = dice(7)
  for (let i = 0; i < 4000 && rules.turnOf(state) !== null; i++) {
    const next = company.next(state)
    // The people play at random moments, also while a computer could move.
    const person = rules.turnsOf(state).find((seat) => !isComputer(seat))
    const seat = next && (person === undefined || i % 2) ? next.seat : person!
    if (isComputer(seat)) computers += 1
    const thought = think(game, state, 'easy', { seat, random, most: 6 })
    const result = company.play(state, seat, thought)
    if (!result.ok) throw new Error(result.reason)
    ;({ state } = result)
  }
  expect(rules.turnOf(state)).toBeNull()
  expect(company.next(state)).toBeNull()
  expect(computers).toBeGreaterThan(0)
})

const asked = (signals: RegicideState['signals']): RegicideState => ({
  ...createRegicide(1, 4),
  phase: 'chooseNext',
  turn: 2,
  enemy: card(11, 'clubs'),
  signals,
})
const choose = (player: number) => ({ type: 'chooseNext', player })

/** A table of four, where the computers sit after the people. */
const four = (game: TableGame, people = 2) =>
  companyAt({ game, seats: 4, isComputer: (seat) => seat >= people, level: 'easy' })

const wait = (signals: RegicideState['signals'], people: number) =>
  four('regicide', people).next(asked(signals))?.wait

const claim = (waiting: number[], people: number) => {
  const state = { ...createInferno(1, 4), phase: 'claim' as const, turn: 3, waiting }
  return four('inferno', people).next(state)?.wait
}

test('a computer that asks who goes next has patience', () => {
  expect(wait([null, null, null, null], 1), 'one person has all the time').toBe(Infinity)
  expect(wait([null, 'pass', null, null], 2), 'several have some time').toBe(TIME_TO_ANSWER)
  const answered = wait(['ready', 'pass', null, null], 2)
  expect(answered, 'then it chooses soon').toBeGreaterThan(0)
  expect(answered).toBeLessThan(5000)
  const calm = { ...createRegicide(1, 4), turn: 2 }
  expect(four('regicide').next(calm)?.wait, 'nobody is asked').toBeNull()
  // In Inferno whoever wants the Jester takes it, so the people are asked first as well.
  expect(claim([0, 2], 1)).toBe(Infinity)
  expect(claim([1, 2], 2)).toBe(TIME_TO_ANSWER)
  expect(claim([2], 1), 'every person has passed').toBeNull()
})

const play = (state: RegicideState, player: number) =>
  four('regicide').play(state, 2, choose(player))
const goes = (player: number) => ({ ok: true, state: { turn: player } })

test('after a Jester a computer waits for the people and heeds them', () => {
  expect(wait([null, 'pass', null, null], 2)).toBe(TIME_TO_ANSWER)
  expect(wait(['pass', 'pass', null, null], 2)).toBeLessThan(TIME_TO_ANSWER)
  expect(play(asked(['pass', 'ready', null, null]), 3)).toMatchObject(goes(1))
  expect(play(asked([null, null, null, 'ready']), 0)).toMatchObject(goes(3))
  expect(play(asked([null, 'ready', null, 'ready']), 2)).toMatchObject(goes(1))
  expect(play(asked(['pass', null, null, null]), 0)).toMatchObject(goes(2))
  expect(play(asked(['pass', null, null, null]), 3)).toMatchObject(goes(3))
  // A person who chooses is free, whatever a computer would like.
  const people = four('regicide', 3)
  expect(people.play(asked([null, null, null, 'ready']), 2, choose(0))).toMatchObject(goes(0))
  // The chooser has no cards and the other computer would rather not, so the silent person goes.
  const stuck = asked(['pass', null, null, 'pass'])
  stuck.hands[2] = []
  expect(play(stuck, 0)).toMatchObject(goes(1))
})

test('only whoever is asked after a Jester can answer', () => {
  const company = four('regicide')
  const state = asked([null, null, null, null])
  expect(company.signal(state, 1, 'ready')).toEqual({
    ...state,
    signals: [null, 'ready', null, null],
  })
  expect(company.signal(state, 2, 'ready'), 'it chooses').toBeNull()
  expect(company.signal(createRegicide(1, 4), 1, 'ready'), 'nobody is asked').toBeNull()
  // The answers of all are said at once.
  const words = company.words([state, asked([null, null, null, 'ready'])], 2)
  expect(words.all).toBe(true)
  expect(words.remarks.map(({ seat }) => seat)).toEqual([3])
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
    const company = companyAt({ game, seats, isComputer, level: 'easy' })
    let remarks = 0
    const random = dice(7)
    for (const seed of [1, 2, 3, 4]) {
      let state = rules.create(seed, seats, null)
      for (let i = 0; i < 150; i++) {
        const seat = rules.turnOf(state)
        if (seat === null) break
        const result = rules.play(
          state,
          seat,
          think(game, state, 'easy', { seat, random, most: 6 }),
        )
        if (!result.ok) throw new Error(result.reason)
        const change: [object, object] = [state, result.state]
        const said = company.words(change, seat).remarks
        for (const remark of said) {
          // All cards that the speaker cannot see are dealt anew, and it still says the same.
          const seen = change.map((table) => imagine(table, remark.seat, random))
          expect(isComputer(remark.seat)).toBe(true)
          expect(company.words([seen[0]!, seen[1]!], seat).remarks).toContainEqual(remark)
        }
        setLanguageSource(() => 'de')
        const german = company.words(change, seat).remarks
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
    const company = companyAt({ game, seats: 4, isComputer: Boolean, level: 'easy' })
    let heard = 0
    const random = dice(7)
    for (const seed of [1, 2, 3, 4]) {
      let state = rules.create(seed, 4, { ...rules.options(null), cup: 'single' })
      for (let i = 0; i < 150; i++) {
        const turns = rules.turnsOf(state)
        const seat = turns.find((one) => !rules.sharesTable(state, 0, one)) ?? turns[0]
        if (seat === undefined) break
        const result = rules.play(
          state,
          seat,
          think(game, state, 'easy', { seat, random, most: 6 }),
        )
        if (!result.ok) throw new Error(result.reason)
        if (!rules.sharesTable(state, 0, seat))
          for (const remark of company.words([state, result.state], seat).remarks) {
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
