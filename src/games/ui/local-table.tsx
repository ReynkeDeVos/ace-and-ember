import { useState } from 'react'

import type { TableGame } from '#/games/catalog'
import { isAcross, isExactKill, TABLES } from '#/games/tables'
import { withCardMotion } from '#/lib/motion'
import { playCues } from '#/lib/sound'

import type { SeatInfo } from './table-parts'

/** A table that runs on this phone alone. Somebody else, a coach or a computer, moves for the others. */
export function useLocalTable(
  game: TableGame,
  start: object,
  me: number,
  names: string[],
  /** A lesson puts the hidden cards in order after a move. */
  stack = (next: object) => next,
) {
  const rules = TABLES[game]
  const [state, setState] = useState(start)
  const [notice, setNotice] = useState<string | null>(null)
  const view = rules.viewFor(state, me)
  const turn = rules.turnOf(state)
  const seats: SeatInfo[] = names.map((name) => ({ name, online: true }))

  /** Plays for whoever has to decide, or for a seat that may move at any time. */
  function play(action: object, after?: (next: object) => void, seat = turn ?? me) {
    const result = rules.play(state, seat, action)
    if (!result.ok) {
      setNotice(result.reason)
      return
    }
    const next = stack(result.state)
    const seen = rules.viewFor(next, me)
    const change = () => {
      setState(next)
      after?.(next)
    }
    // A game beside this one goes on without a sound.
    if (isAcross(view, seen)) return change()
    setNotice(null)
    playCues(rules.cues(view, seen))
    withCardMotion(change, isExactKill(game, seen) ? 'exact' : undefined)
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
