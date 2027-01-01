import { cn } from 'cn'
import { Shield, Swords } from 'lucide-react'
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

/**
 * The seat of whoever is hit lights up in red, or in blue with a shield when the hit was stopped.
 * It lies in a `relative` seat and says with its number how much it was. Needs a new key for every hit.
 */
export function SeatGlow({
  n,
  stopped = false,
  className = 'animate-struck',
}: {
  n?: number
  stopped?: boolean
  className?: string
}) {
  const Icon = stopped ? Shield : Swords
  return (
    <span
      aria-hidden="true"
      data-glow={stopped ? 'stopped' : 'hit'}
      className={cn(
        'pointer-events-none absolute inset-0 z-10 rounded-[inherit] outline-2',
        stopped
          ? 'shadow-[0_0_0.6rem_var(--color-glow-spades)] outline-glow-spades'
          : 'shadow-[0_0_0.6rem_var(--color-danger)] outline-danger',
        className,
      )}
    >
      {(stopped || n !== undefined) && (
        <span
          className={cn(
            'absolute -top-2.5 right-1 flex h-5 items-center gap-0.5 rounded-sm px-1 text-base leading-none font-extrabold lining-nums',
            stopped ? 'bg-glow-spades text-ink' : 'bg-danger text-light',
          )}
        >
          <Icon className="size-4" />
          {n}
        </span>
      )}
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
