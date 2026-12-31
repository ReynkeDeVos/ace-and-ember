import { useState } from 'react'

import type { GameId } from '#/games/catalog'

import { useCoach } from './coach'
import { changeWaits, withCardMotion } from './motion'
import { saveGame } from './profile'

/** Counts the games played in a row. The number is the key of the table, so a new game starts clean. */
export function useRounds(game: GameId) {
  const [round, setRound] = useState(0)
  const coach = useCoach()
  function restart() {
    // A lesson has nothing to do with the game that is saved.
    if (changeWaits() || coach) return
    saveGame(game, null)
    withCardMotion(() => setRound(round + 1))
  }
  return [round, restart] as const
}
