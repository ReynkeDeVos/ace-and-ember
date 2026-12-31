import { expect, test } from 'vitest'

import { playCapture } from '#/games/capture'
import type { MoveResult } from '#/games/cards'
import { GAMES, isTableGame, type GameId } from '#/games/catalog'
import { playDead } from '#/games/dead'
import { playEmissary } from '#/games/emissary'
import { playLoop } from '#/games/loop'
import { playScoundrel } from '#/games/scoundrel'
import { TABLES } from '#/games/tables'
import { playTreasure } from '#/games/treasure'
import { LESSONS } from '#/lessons'
import { savesOf } from '#/lib/profile'

type Play = (state: never, action: never) => MoveResult<object>
const SOLO: Partial<Record<GameId, Play>> = {
  scoundrel: playScoundrel,
  loop: playLoop,
  treasure: playTreasure,
  capture: playCapture,
  emissary: playEmissary,
  dead: playDead,
}

/** The name of every card in a state, wherever it lies. */
function cardsOn(value: unknown): string[] {
  if (typeof value !== 'object' || !value) return []
  if ('id' in value && 'suit' in value) return [String(value.id)]
  return Object.values(value).flatMap(cardsOn)
}

test.each(GAMES)('%s: every step of the lesson is a legal move', async (game) => {
  const lesson = await LESSONS[game]()
  expect(lesson.game).toBe(game)
  for (const { title, start, steps } of lesson.chapters) {
    let state: object = start()
    const cards = cardsOn(state)
    expect(new Set(cards).size, `${title} has every card once`).toBe(cards.length)
    if (SOLO[game])
      expect(savesOf(game, state)[game], `${title} begins with a real table`).toBeTruthy()
    expect(steps.at(-1)?.do, `${title} ends with words`).toBeUndefined()
    steps.forEach((step, i) => {
      const where = `${title}, step ${i + 1}: ${step.say}`
      expect(step.say.length, where).toBeLessThanOrEqual(175)
      expect(step.do && step.auto, `${where} has one move`).toBeFalsy()
      for (const move of step.do ? [step.do] : (step.auto ?? [])) {
        const solo = SOLO[game]
        if (isTableGame(game) && !solo) {
          const seat = TABLES[game].turnOf(state)
          expect(seat, where).not.toBeNull()
          if (step.do) expect(seat, where).toBe(0)
          else expect(seat, where).not.toBe(0)
        }
        const result = solo
          ? // The lesson is typed where it is written.
            // oxlint-disable-next-line typescript/no-unsafe-type-assertion
            solo(state as never, move as never)
          : isTableGame(game)
            ? TABLES[game].play(state, TABLES[game].turnOf(state)!, move)
            : null
        expect(result, where).toMatchObject({ ok: true })
        if (!result?.ok) return
        ;({ state } = result)
        // A finished game would cover the coach.
        if ('phase' in state)
          expect(['won', 'lost', 'over', 'trapped', 'stuck'], where).not.toContain(state.phase)
      }
    })
  }
})
