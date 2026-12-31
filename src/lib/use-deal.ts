import { useEffect, useState } from 'react'

import { beatLength, isCalm } from './beat'
import { useCoach } from './coach'
import { withCardMotion } from './motion'
import { playCues } from './sound'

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
    playCues([['shuffle', 0.5]])
    const timer = setTimeout(() => withCardMotion(() => setDealt(true)), 540 + beatLength() * 0.8)
    return () => clearTimeout(timer)
  }, [waits])
  return !waits
}
