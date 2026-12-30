import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'

/** Marks a card, so the browser moves it from its old place to its new one. */
export const travels = (cardId: string): CSSProperties => ({
  viewTransitionName: `card-${cardId}`,
  viewTransitionClass: 'card',
})

/** Applies a change of the table while every marked card travels to its new place. */
export function withCardMotion(change: () => void) {
  if (!document.startViewTransition || document.visibilityState === 'hidden') {
    change()
    return
  }
  document.startViewTransition(() => {
    flushSync(change)
  })
}
