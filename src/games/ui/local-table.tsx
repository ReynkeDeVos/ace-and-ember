import { useState } from 'react'

import type { TableGame } from '#/games/catalog'
import { isExactKill, TABLES } from '#/games/tables'
import { withCardMotion } from '#/lib/motion'
import { playCues } from '#/lib/sound'

import type { SeatInfo } from './table-parts'

/** A table that runs on this phone alone. Somebody else, a coach or a computer, moves for the others. */
export function useLocalTable(game: TableGame, start: object, me: number, names: string[]) {
  const rules = TABLES[game]
  const [state, setState] = useState(start)
  const [notice, setNotice] = useState<string | null>(null)
  const view = rules.viewFor(state, me)
  const turn = rules.turnOf(state)
  const seats: SeatInfo[] = names.map((name) => ({ name, online: true }))

  /** Plays for whoever has to decide. */
  function play(action: object, after?: (next: object) => void) {
    const result = rules.play(state, turn ?? me, action)
    if (!result.ok) {
      setNotice(result.reason)
      return
    }
    const next = result.state
    const seen = rules.viewFor(next, me)
    playCues(rules.cues(view, seen))
    withCardMotion(
      () => {
        setState(next)
        setNotice(null)
        after?.(next)
      },
      isExactKill(game, seen) ? 'exact' : undefined,
    )
  }
  return {
    state,
    turn,
    play,
    board: { game, view, moves: turn === me ? rules.movesOf(state) : [], seats, notice },
  }
}
