import { createContext, use, type ReactNode } from 'react'

import type { Saves } from './profile'

/** What a running lesson tells the board it runs on. Outside a lesson there is no coach. */
export interface Coach {
  /** The table as the part begins, instead of a saved game. */
  saves: Partial<Saves>
  /** Is this the move the coach waits for? A different one is not played. */
  allows: (action: object) => boolean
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
