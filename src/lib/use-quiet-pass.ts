import { useEffect, useRef } from 'react'

import { useCoach } from './coach'
import { changeWaits } from './motion'

/**
 * Whoever has no answer has nothing to decide. The pass still takes a moment, so the others cannot
 * tell an empty hand from a player who thinks.
 */
export function useQuietPass(pass: (() => void) | null) {
  // In a lesson the coach explains it first.
  const coach = useCoach()
  const passes = pass !== null && !coach
  // The question itself starts the clock, not each new drawing of the board.
  const latest = useRef(pass)
  useEffect(() => {
    latest.current = pass
  })
  useEffect(() => {
    if (!passes) return
    let timer: ReturnType<typeof setTimeout>
    const wait = (ms: number) => {
      timer = setTimeout(() => {
        // A move in the middle of another one would be lost.
        if (changeWaits()) wait(100)
        else latest.current?.()
      }, ms)
    }
    // Long enough to read what happens.
    wait(2200 + Math.random() * 1200)
    return () => clearTimeout(timer)
  }, [passes])
}
