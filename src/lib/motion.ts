import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'

import { beatLength, isCalm } from './beat'
import { playCues } from './sound'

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

/** Cards with `data-card` come from the pile when they are new. */
const cardsOnTable = () => [...document.querySelectorAll<HTMLElement>('[data-card]')]
/** Where each pile lies. A card with `data-from` comes from the pile of that name. */
const pilePlaces = () =>
  new Map(
    [...document.querySelectorAll<HTMLElement>('[data-pile]')].map((pile) => [
      pile.dataset['pile'] ?? '',
      pile.getBoundingClientRect(),
    ]),
  )

/** Applies a change of the table while every marked card travels to its new place. */
export function withCardMotion(change: () => void, beat?: Beat) {
  if (!document.startViewTransition || document.visibilityState === 'hidden') {
    change()
    return
  }
  const { dataset, style } = document.documentElement
  if (beat) dataset['beat'] = beat
  else delete dataset['beat']

  const before = new Set(cardsOnTable().map((card) => card.dataset['card']))
  const piles = pilePlaces()
  const pace = beatLength()
  let drawn: { card: HTMLElement; kinds: string }[] = []
  let step = 0
  waiting += 1
  const transition = document.startViewTransition(() => {
    waiting -= 1
    flushSync(change)
    drawn = cardsOnTable()
      .filter((card) => !before.has(card.dataset['card']))
      .map((card) => ({ card, kinds: card.style.getPropertyValue('view-transition-class') }))
    for (const { card } of drawn) card.style.setProperty('view-transition-class', 'card drawn')
    // A large hand is dealt faster, so nobody waits for it.
    step = Math.min(pace * 0.4, 1000 / Math.max(1, drawn.length))
    style.setProperty('--dealing', `${Math.round(step * drawn.length)}ms`)
  })
  transition.ready
    .then(() => {
      const cards = drawn.map(({ card }) => card)
      if (isCalm()) return playCues(cards.slice(0, 1).map(() => ['slide', 0]))
      deal(cards, piles, pace * 1.5, step)
      return playCues(cards.map((_, i) => ['slide', (i * step) / pace]))
    })
    // A newer move skips this transition. The cards are in their places then.
    .catch(() => undefined)
  const settle = () => {
    for (const { card, kinds } of drawn) card.style.setProperty('view-transition-class', kinds)
  }
  void transition.finished.then(settle, settle)
}

/** Every card, and other things that lie on a table, such as the stones of Collapsi. */
const THINGS = '[data-card], [data-lies], .card-face, [data-back]'
const thingsOnTable = () =>
  // A card moves with whatever lies on it.
  [...document.querySelectorAll<HTMLElement>(THINGS)].filter(
    (thing) => !thing.parentElement?.closest(THINGS),
  )

/**
 * Clears the table: everything slides off to the side, one after the other. Or it all comes together
 * in the middle, where the deck will lie, except what stays in the box.
 */
export async function sweepTable(to: 'side' | 'middle' = 'side') {
  const things = thingsOnTable()
  if (isCalm() || things.length === 0 || document.querySelector('dialog[open]')) return
  playCues([
    ['slide', 0],
    ['slide', 1],
    ['slide', 2],
  ])
  waiting += 1
  const step = Math.min(45, 700 / things.length)
  const middle = document.querySelector('[data-kit]')?.parentElement?.getBoundingClientRect()
  const away = (thing: HTMLElement, i: number) => {
    const rotate = `${20 + (i % 4) * 14}deg`
    if (to === 'side' || !middle || thing.closest('[data-out]'))
      return { translate: `${window.innerWidth * 1.1}px ${((i % 5) - 2) * 24}px`, rotate }
    const { x, y, width, height } = thing.getBoundingClientRect()
    return {
      translate: `${middle.x + (middle.width - width) / 2 - x}px ${middle.y + (middle.height - height) / 2 - y}px`,
      rotate,
    }
  }
  await Promise.allSettled(
    things.map(
      (thing, i) =>
        thing.animate([{}, away(thing, i)], {
          duration: 520,
          delay: i * step,
          easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)',
          fill: 'both',
        }).finished,
    ),
  )
  waiting -= 1
}

/** Things that no pile deals, such as stones and rooms, drop into place one after the other. */
export function layTable() {
  if (isCalm()) return
  const things = [...document.querySelectorAll<HTMLElement>('[data-lies]')]
  const step = Math.min(50, 900 / Math.max(1, things.length))
  things.forEach((thing, i) =>
    thing.animate([{ opacity: 0, translate: '0 -3rem', scale: '1.25' }, {}], {
      duration: 340,
      delay: i * step,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'backwards',
    }),
  )
}

/**
 * Every new card leaves the pile face down, one after the other, and turns over at its place.
 * A card with `data-closed` stays face down.
 */
function deal(cards: HTMLElement[], piles: Map<string, DOMRect>, duration: number, step: number) {
  cards.forEach((card, i) => {
    // The whole deck lies in the middle before a game begins.
    const pile = piles.get(card.dataset['from'] ?? '') ?? piles.get('')
    if (!pile) return
    const place = card.getBoundingClientRect()
    const x = pile.x + pile.width / 2 - place.x - place.width / 2
    const y = pile.y + pile.height / 2 - place.y - place.height / 2
    const small = Math.min(1, pile.width / place.width).toFixed(3)
    const name = `card-${card.dataset['card']}`
    const animate = (part: string, frames: Keyframe[]) =>
      document.documentElement.animate(frames, {
        duration,
        delay: i * step,
        fill: 'both',
        pseudoElement: `::view-transition-${part}(${name})`,
      })
    const easing = 'cubic-bezier(0.3, 0.7, 0.3, 1)'
    const start = { translate: `${x}px ${y}px`, rotate: '-10deg', scale: small, easing }
    if (card.dataset['closed'] !== undefined) {
      animate('image-pair', [
        { opacity: 0, ...start },
        { offset: 0.08, opacity: 1 },
        { opacity: 1, translate: '0 0', rotate: '0deg', scale: '1' },
      ])
      return
    }
    animate('image-pair', [
      { opacity: 0, ...start },
      { offset: 0.08, opacity: 1 },
      { offset: 0.62, opacity: 1, translate: '0 -6px', rotate: '0deg', scale: '1.05 1.05' },
      { offset: 0.78, translate: '0 -6px', scale: '0 1.05', backgroundSize: '100% 100%' },
      { offset: 0.78, translate: '0 -6px', scale: '0 1.05', backgroundSize: '0 0' },
      { opacity: 1, translate: '0 0', rotate: '0deg', scale: '1 1', backgroundSize: '0 0' },
    ])
    animate('new', [
      { opacity: 0 },
      { offset: 0.78, opacity: 0 },
      { offset: 0.78, opacity: 1 },
      { opacity: 1 },
    ])
  })
}
