import { useEffect, useState } from 'react'

import { isCalm } from './beat'
import { useCoach } from './coach'
import { holdShuffle, playShuffle, SHUFFLE_TIME, withCardMotion } from './motion'

/** A new game begins with the shuffled deck on the table. Shortly after, its cards are dealt. */
export function useDeal(fresh: boolean): boolean {
  // A lesson has shuffled and dealt its table already.
  const coach = useCoach()
  const [dealt, setDealt] = useState(() => !fresh || !!coach || isCalm())
  // The move of a friend may come before the cards are dealt. Then they are dealt with it.
  if (!fresh && !dealt) setDealt(true)
  const waits = fresh && !dealt
  useEffect(() => {
    if (!waits) return
    playShuffle()
    holdShuffle()
    const timer = setTimeout(
      () => withCardMotion(() => setDealt(true), { deals: true }),
      SHUFFLE_TIME,
    )
    return () => clearTimeout(timer)
  }, [waits])
  return !waits
}
