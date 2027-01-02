import { expect, test } from 'vitest'

import { GAMES, isTableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import { openLesson } from '#/lessons'
import { wordsOf } from '#/lessons/lesson'
import { ALONE, playMove, tableAt } from '#/lessons/play'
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

test.each(TOPICS)('%s, %s: the lesson is one game of legal moves', async (game, topic) => {
  const lesson = await openLesson(game, topic)
  expect(lesson.chapters.length, 'every topic has a lesson').toBeGreaterThan(0)
  let state: object = {}
  for (const [part, { title, kit, start, scene, steps }] of lesson.chapters.entries()) {
    if (part === 0) expect(start, 'the lesson has a first table').toBeDefined()
    if (start) {
      state = start()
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
    // Whoever opens this part from the menu sees the same table.
    expect(tableAt(lesson, part), title).toEqual(state)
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
      for (const move of step.do ? [step.do] : (step.auto ?? [])) {
        if (isTableGame(game) && !ALONE[game]) {
          const seat = TABLES[game].turnOf(state)
          expect(seat, where).not.toBeNull()
          // Alone you play both sides of a duel.
          if (step.do && topic !== 'solo') expect(seat, where).toBe(0)
        }
        const result = playMove(game, state, move)
        expect(result, where).toMatchObject({ ok: true })
        if (!result.ok) return
        ;({ state } = result)
      }
      if (step.stack) {
        const before = cardsOn(state)
        state = step.stack(state)
        expect(sorted(cardsOn(state)), `${where} only puts cards in order`).toEqual(sorted(before))
      }
    })
  }
})
