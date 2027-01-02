import { expect, test } from 'vitest'

import { GAMES, isTableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import { openLesson } from '#/lessons'
import { wordsOf, type Chapter, type Lesson } from '#/lessons/lesson'
import { ALONE, playMove, tableAt } from '#/lessons/play'
import {
  awaits,
  begin,
  dealt,
  goOn,
  nudge,
  openPart,
  played,
  shownAt,
  stackAfter,
  type Run,
} from '#/lessons/run'
import { topicsOf } from '#/lessons/topics'
import { savesOf } from '#/lib/profile'

import { cardsOn } from './playout'

const sorted = (names: string[]) => names.toSorted((a, b) => a.localeCompare(b))
const isOver = (state: object) =>
  'phase' in state &&
  !['playing', 'play', 'suffer', 'chooseNext', 'join', 'choose', 'claim'].includes(
    String(state.phase),
  )

const TOPICS = GAMES.flatMap((game) => topicsOf(game).map(({ id }) => [game, id] as const))

test.each(TOPICS)('%s, %s: every table is complete and every text fits', async (game, topic) => {
  const lesson = await openLesson(game, topic)
  expect(lesson.chapters.length, 'every topic has a lesson').toBeGreaterThan(0)
  for (const [part, { title, kit, start, scene, steps }] of lesson.chapters.entries()) {
    if (part === 0) expect(start, 'the lesson has a first table').toBeDefined()
    const state = tableAt(lesson, part)
    if (start) {
      // Games beside each other have a deck of their own.
      const decks = 'tables' in state && Array.isArray(state.tables) ? state.tables : [state]
      for (const cards of decks.map(cardsOn))
        expect(new Set(cards).size, `${title} has every card once`).toBe(cards.length)
      if (part > 0 || topic !== 'base')
        expect(scene ?? kit, `${title} says why the table is cleared`).toBeTruthy()
    }
    if (part === 0 && topic === 'base')
      expect(kit, 'the lesson begins with the cards').toBeDefined()
    if (kit) {
      const names = kit.groups.flatMap(({ cards }) => cards.map(({ id }) => id))
      expect(new Set(names).size, `${title} shows every card once`).toBe(names.length)
      for (const { say } of kit.steps) expect(say.length, say).toBeLessThanOrEqual(175)
      // Whoever knows how the table is laid also knows what can lie where.
      const setup = kit.steps.map(({ say }) => say).join(' ')
      if (part === 0) expect(setup, `${title} tells how the cards are laid out`).toMatch(/shuffle/)
      if (part === 0) {
        const used = kit.groups.flatMap(({ cards, out }) => (out ? [] : cards.map(({ id }) => id)))
        expect(used, `${title} plays with the cards it has shown`).toEqual(
          expect.arrayContaining(cardsOn(state)),
        )
      }
    }
    if (ALONE[game])
      expect(savesOf(game, state)[game], `${title} begins with a real table`).toBeTruthy()
    expect(isOver(state), `${title} begins while the game runs`).toBe(false)
    // The last move has to be seen before its table is cleared.
    const next = lesson.chapters[part + 1]
    if (!next || next.start) expect(steps.at(-1)?.do, `${title} ends with words`).toBeUndefined()
    steps.forEach((step, i) => {
      const words = wordsOf(step)
      const where = `${title}, step ${i + 1}: ${words}`
      expect(words.length, where).toBeLessThanOrEqual(175)
      expect(step.do && step.auto, `${where} has one move`).toBeFalsy()
      // The player starts a move when its object changes, so a shared one would never play.
      expect(new Set(step.auto).size, `${where} plays every move`).toBe(step.auto?.length ?? 0)
      // The words for a move of somebody else come with it, so each one needs its own.
      if (!ALONE[game] && step.auto)
        expect([step.say].flat(), `${where} tells of each move`).toHaveLength(step.auto.length)
    })
  }
})

/** Every text that has to wait for the reader, in its order. */
const textsOf = (chapters: readonly Chapter[]) =>
  chapters.flatMap(({ kit, scene, steps }) => [
    ...(kit?.steps.map(({ say }) => say) ?? (scene ? [scene] : [])),
    ...steps.map((step) => wordsOf(step)),
  ])

/** Plays a lesson to its end like somebody who follows the coach, and notes what they saw and read. */
function walk(lesson: Lesson, from: Run) {
  const { game, topic, chapters } = lesson
  const seen: object[] = []
  const read: string[] = []
  let run = from
  let state = from.table.start
  for (let shown = shownAt(lesson, run); shown; shown = shownAt(lesson, run)) {
    const { table, now } = run
    const where = `${shown.title}: ${shown.say}`
    seen.push(shown)
    expect(seen.length, `${where} comes to an end`).toBeLessThan(500)
    expect(shown.progress, where).toBeLessThanOrEqual(1)
    // The bar is empty before the very first table.
    if (now.at === 'scene' || now.at === 'shuffle')
      expect(shown.progress > 0, where).toBe(table.part > 0)
    // Whoever opens this part from the menu sees the same table.
    if (now.at === 'step' && now.step === 0 && now.moved === 0)
      expect(tableAt(lesson, shown.part), where).toEqual(state)
    if (shown.next?.ready) {
      read.push(shown.say)
      run = goOn(lesson, run)
      if (run.table !== table) state = run.table.start
      continue
    }
    if (now.at !== 'step') {
      expect(now.at, `${where} waits for the reader`).toBe('shuffle')
      run = dealt(run)
      continue
    }
    const step = chapters[shown.part]!.steps[now.step]!
    if (shown.auto && !ALONE[game] && now.moved === 0) {
      expect(shown.glow, `${where} gives nothing away before the others play`).toEqual([])
      expect(shown.say, 'nor do the words').not.toBe(wordsOf(step, 1))
    }
    if (!shown.auto) {
      read.push(shown.say)
      expect(awaits(lesson, run, { type: 'nonsense' }), where).toBe(false)
      expect(shownAt(lesson, nudge(run)), where).toEqual({ ...shown, nudged: 1 })
    }
    const move = shown.auto ?? step.do!
    expect(awaits(lesson, run, move), where).toBe(true)
    if (isTableGame(game) && !ALONE[game]) {
      const seat = TABLES[game].turnOf(state)
      expect(seat, where).not.toBeNull()
      // Alone you play both sides of a duel.
      if (step.do && topic !== 'solo') expect(seat, where).toBe(0)
    }
    const result = playMove(game, state, move)
    if (!result.ok) throw new Error(`${where} ${result.reason}`)
    state = stackAfter(lesson, run, result.state)
    expect(sorted(cardsOn(state)), `${where} only puts cards in order`).toEqual(
      sorted(cardsOn(result.state)),
    )
    run = played(lesson, run)
  }
  return { seen, read, run }
}

test.each(TOPICS)(
  '%s, %s: one game of legal moves, and no text is skipped',
  async (game, topic) => {
    const lesson = await openLesson(game, topic)
    const { chapters } = lesson
    const first = walk(lesson, begin(lesson))
    expect(first.read).toEqual(textsOf(chapters))
    expect(walk(lesson, openPart(lesson, first.run, 0)).seen, 'repeated').toEqual(first.seen)
    for (const part of chapters.keys())
      expect(walk(lesson, openPart(lesson, first.run, part)).read, 'opened from the menu').toEqual(
        textsOf(chapters.slice(part)),
      )
  },
)
