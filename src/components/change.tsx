import { cn } from 'cn'
import { useState } from 'react'

/** By how much a number changed last. `times` counts the changes, so it can restart an animation. */
export function useChange(value: number) {
  const [last, setLast] = useState({ value, by: 0, times: 0 })
  if (last.value !== value) setLast({ value, by: value - last.value, times: last.times + 1 })
  return last
}

/** Floats the last change away from its number. It never blocks a touch. */
export function Change({
  value,
  good,
  className,
}: {
  value: number
  /** The direction that helps the player. Left out where neither does. */
  good?: 'up' | 'down'
  className?: string
}) {
  const { by, times } = useChange(value)
  if (by === 0) return null
  return (
    <span
      key={times}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute z-20 animate-float rounded-sm bg-ground/90 px-1.5 font-display text-3xl leading-tight font-normal whitespace-nowrap lining-nums',
        !good ? 'text-light' : by > 0 === (good === 'up') ? 'text-glow-clubs' : 'text-glow-hearts',
        className,
      )}
    >
      {by > 0 ? '+' : '−'}
      {Math.abs(by)}
    </span>
  )
}

/** The edge of the stage lights up red for a moment. Give it a new key for every hit. */
export function HitFlash() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 animate-flash shadow-[inset_0_0_5rem_var(--color-danger)]"
    />
  )
}
