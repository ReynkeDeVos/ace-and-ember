import { createContext, use, useEffect, type ReactNode } from 'react'

import { beatLength } from './beat'
import { isDealing } from './motion'
import type { Saves } from './profile'

/** What a running lesson tells the board it runs on. Outside a lesson there is no coach. */
export interface Coach {
  /** The table as the part begins, instead of a saved game. */
  saves: Partial<Saves>
  /** A move that plays by itself, for whoever has to decide. */
  auto: object | undefined
  /** Such moves only bring the game on, so they follow each other faster. */
  fast: boolean
  /** Is this the move the coach waits for? A different one is not played. */
  allows: (action: object) => boolean
  /** Puts the hidden cards in order once a move is made. */
  stack: <State extends object>(state: State) => State
  /** The move was played. */
  played: () => void
  say: string
  /** A different move was tried. */
  nudged: number
  /** Present while the coach only talks, or while somebody else moves. */
  next: { label: string; ready: boolean; go: () => void } | null
  title: string
  /** From 0 to 1. */
  progress: number
  /** The list of all parts, for the menu. */
  parts: ReactNode
}
export const CoachContext = createContext<Coach | null>(null)
export const useCoach = () => use(CoachContext)

/** Plays the moves that the coach makes. The board gives its own way to play. */
export function useCoachMoves(play: (action: object) => void) {
  const { auto, fast } = useCoach() ?? {}
  useEffect(() => {
    if (!auto) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const wait = () => {
      timer = setTimeout(
        () => (isDealing() ? wait() : play(auto)),
        fast ? 200 + beatLength() * 0.6 : 500 + beatLength() * 1.5,
      )
    }
    wait()
    return () => clearTimeout(timer)
    // A move plays once, when its turn comes.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [auto])
}
