import { useEffect, useState } from 'react'

import { beatLength } from './beat'
import { withCardMotion } from './motion'
import { playCues } from './sound'

/** A new game begins with the shuffled deck on the table. Shortly after, its cards are dealt. */
export function useDeal(fresh: boolean): boolean {
  const [dealt, setDealt] = useState(!fresh)
  useEffect(() => {
    if (dealt) return
    playCues([['shuffle', 0.5]])
    const timer = setTimeout(() => withCardMotion(() => setDealt(true)), 540 + beatLength() * 0.8)
    return () => clearTimeout(timer)
  }, [dealt])
  return dealt
}
