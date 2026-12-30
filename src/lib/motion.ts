import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'

/**
 * Marks a card, so the browser moves it from its old place to its new one.
 * The kinds decide how it enters and leaves. They are styled in styles.css.
 */
export const travels = (cardId: string, ...kinds: string[]): CSSProperties => ({
  viewTransitionName: `card-${cardId}`,
  viewTransitionClass: ['card', ...kinds].join(' '),
})

/** Moves that look different although the same cards leave the table. */
export type Beat = 'avoid' | 'exact'

let waiting = 0
/** The browser applies a change one frame late. A second tap before that would play on the old table. */
export const changeWaits = () => waiting > 0

/** Applies a change of the table while every marked card travels to its new place. */
export function withCardMotion(change: () => void, beat?: Beat) {
  if (!document.startViewTransition || document.visibilityState === 'hidden') {
    change()
    return
  }
  const { dataset } = document.documentElement
  if (beat) dataset['beat'] = beat
  else delete dataset['beat']
  waiting += 1
  document.startViewTransition(() => {
    waiting -= 1
    flushSync(change)
  })
}
