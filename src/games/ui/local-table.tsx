import { useState } from 'react'

import type { MoveResult } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import { isAcross, isExactKill, TABLES } from '#/games/tables'
import { withCardMotion } from '#/lib/motion'

import type { SeatInfo } from './table-parts'

/** Plays by the rules, and then puts the hidden cards in order. */
export const stacked =
  (game: TableGame, stack: (next: object) => object) =>
  (state: object, seat: number, action: object): MoveResult<object> => {
    const result = TABLES[game].play(state, seat, action)
    return result.ok ? { ok: true, state: stack(result.state) } : result
  }

/** A table that runs on this phone alone. Somebody else, a coach or a computer, moves for the others. */
export function useLocalTable(
  game: TableGame,
  start: object,
  /** Whose view it is. Around one device that changes with the turn. */
  seatOf: number | ((state: object) => number),
  names: string[],
  /** More than the rules may happen with a move. Computers answer, and a lesson stacks the deck. */
  playMove: (state: object, seat: number, action: object) => MoveResult<object>,
) {
  const rules = TABLES[game]
  const [state, setState] = useState(start)
  const [notice, setNotice] = useState<string | null>(null)
  const me = typeof seatOf === 'number' ? seatOf : seatOf(state)
  const view = rules.viewFor(state, me)
  const turn = rules.turnOf(state)
  const seats: SeatInfo[] = names.map((name) => ({ name, online: true }))

  /** Plays for whoever has to decide, or for a seat that may move at any time. */
  function play(action: object, after?: (next: object) => void, seat = turn ?? me) {
    const result = playMove(state, seat, action)
    if (!result.ok) {
      setNotice(result.reason)
      return
    }
    const next = result.state
    const seen = rules.viewFor(next, me)
    const change = () => {
      setState(next)
      after?.(next)
    }
    // A game beside this one goes on without a sound.
    if (isAcross(view, seen)) return change()
    setNotice(null)
    withCardMotion(change, {
      beat: isExactKill(game, view, seen) ? 'exact' : undefined,
      cues: rules.cues(view, seen),
    })
  }
  return {
    state,
    turn,
    play,
    /** Changes something that is no move. */
    set: setState,
    board: { game, view, moves: rules.movesFor(state, me), seats, notice },
  }
}
