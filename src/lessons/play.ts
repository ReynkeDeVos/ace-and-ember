import { playCapture } from '#/games/capture'
import type { MoveResult } from '#/games/cards'
import { isTableGame, type GameId } from '#/games/catalog'
import { playDead } from '#/games/dead'
import { playEmissary } from '#/games/emissary'
import { playLoop } from '#/games/loop'
import { playScoundrel } from '#/games/scoundrel'
import { TABLES } from '#/games/tables'
import { playTreasure } from '#/games/treasure'

import { wordsOf, type Chapter, type Lesson } from './lesson'

type Play = (state: never, action: never) => MoveResult<object>
/** Games whose lesson runs on the board for one player. */
export const ALONE: Partial<Record<GameId, Play>> = {
  scoundrel: playScoundrel,
  loop: playLoop,
  treasure: playTreasure,
  capture: playCapture,
  emissary: playEmissary,
  dead: playDead,
}

/** Plays one move of a lesson for whoever has to decide. */
export function playMove(game: GameId, state: object, move: object): MoveResult<object> {
  const alone = ALONE[game]
  // Each lesson is typed where it is written.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  if (alone) return alone(state as never, move as never)
  if (!isTableGame(game)) return { ok: false, reason: `${game} has no table.` }
  const seat = TABLES[game].turnOf(state)
  return seat === null
    ? { ok: false, reason: 'This game is over.' }
    : TABLES[game].play(state, seat, move)
}

/** The parts from the last cleared table up to this one are one game. */
const sceneOf = (chapters: readonly Chapter[], part: number) =>
  chapters.slice(0, part + 1).findLastIndex(({ start }) => start)

/** The table as a part begins. What was played before it in the same game is played again. */
export function tableAt({ game, chapters }: Lesson, part: number): object {
  const scene = sceneOf(chapters, part)
  let state = chapters[scene]!.start!()
  for (const { steps } of chapters.slice(scene, part))
    for (const step of steps) {
      for (const move of step.do ? [step.do] : (step.auto ?? [])) {
        const result = playMove(game, state, move)
        if (!result.ok) throw new Error(`${wordsOf(step)} ${result.reason}`)
        ;({ state } = result)
      }
      state = step.stack?.(state) ?? state
    }
  return state
}
