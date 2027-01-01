import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'

import type { Cue } from '#/games/cues'

import { beatLength, isCalm } from './beat'
import { hushAll, playCues } from './sound'

/**
 * How long a deck is shuffled, in milliseconds. This is one of the few moments that no game hurries:
 * the halves come together when it is heard, twice.
 */
export const SHUFFLE_TIME = 1450
/** The same moments as in --animate-riffle. */
const RIFFLES = [150, 800]
export function playShuffle() {
  playCues(RIFFLES.map((at) => ['shuffle', at / beatLength()]))
}
/** Between two cards of a new hand. Each one is heard as it leaves the deck. */
const DEAL_STEP = 155
const DEAL_FLIGHT = 480
const LAY_FLIGHT = 380
/** From one pawn that is put on its stone to the next. */
const PAWN_STEP = 350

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
/** The deck in the middle of the table, before it is dealt. */
const theDeck = () => document.querySelector('[data-whole]')
/** A new hand is on its way. Nobody else moves until everybody has it. */
let dealt: Promise<void> | null = null
export const isDealing = () => dealt !== null || theDeck() !== null
export async function whenDealt(): Promise<void> {
  if (!dealt) return
  await dealt
  // The shuffle is over, and now the cards may be on their way.
  await whenDealt()
}
/** Nobody waits for a deal any more. */
function release() {
  dealt = null
}
/** Until this ends, or a deal takes its place, nobody else moves. */
function hold(until: Promise<unknown>) {
  const held = until.then(() => {
    if (dealt === held) dealt = null
    return
  })
  dealt = held
}
/** A board shuffles its own deck and deals right after. */
export function holdShuffle() {
  // A little longer than the shuffle, so there is no gap before the deal.
  hold(new Promise((resolve) => setTimeout(resolve, SHUFFLE_TIME + 100)))
  cut = release
}

/** The deck that lies in the middle while a table is dealt that has no such place itself. */
let shuffling: ViewTransition | null = null
const watchers = new Set<() => void>()
function setShuffling(next: ViewTransition | null) {
  shuffling = next
  for (const watcher of watchers) watcher()
}
/** Whose cards are being dealt right now. */
let dealer: ViewTransition | null = null
function endDeal() {
  dealer = null
  const { dataset } = document.documentElement
  delete dataset['dealing']
  if (dataset['beat'] === 'shuffle') delete dataset['beat']
  if (shuffling) setShuffling(null)
}
export const isShuffling = () => shuffling !== null
export function watchShuffling(watcher: () => void) {
  watchers.add(watcher)
  return () => {
    watchers.delete(watcher)
    // The table is left in the middle of a deal. The next one begins without this deck.
    if (watchers.size === 0) endDeal()
  }
}

/** The movement that runs right now. */
let moving: Promise<unknown> | null = null
/** Ends that movement, and whatever waits for it, at once. */
let cut: (() => void) | null = null
/**
 * Gives every card its own name and kind back that it only had while it moved. The next movement
 * calls it before it looks at the table, because the browser tells the end of the last one too late.
 */
let tidy: (() => void) | null = null
/** The backs on their way to somebody else. They are no part of a transition. */
const flying = new Set<HTMLElement>()
/** A new table is dealt in the place of the old one. What is planned already belongs to the new one. */
let replaces = false
/** Somebody goes away from a table. Nothing of it may go on behind the next page. */
export function leaveTable() {
  if (replaces) return
  hushAll()
  cut?.()
  for (const card of flying) card.remove()
  flying.clear()
}
/** When something with a name of its own goes away in between, the browser drops the whole movement. */
export async function whenStill(): Promise<void> {
  if (!moving) return
  await moving
  // The next one may have begun in the meantime.
  await whenStill()
}

/** The browser applies a change one frame late. A second tap before that would play on the old table. */
export const changeWaits = () => waiting > 0
/** Nothing is played for a moment, so a tap that was meant for something else does no harm. */
export function ignoreTaps(ms = 350) {
  waiting += 1
  setTimeout(() => (waiting -= 1), ms)
}

/** Cards with `data-card` come from the pile when they are new. */
const cardsOnTable = () => [...document.querySelectorAll<HTMLElement>('[data-card]')]
const travellers = () => [
  ...document.querySelectorAll<HTMLElement>('[style*="view-transition-name: card-"]'),
]
const nameOf = (card: HTMLElement) => card.style.getPropertyValue('view-transition-name')
const kindsOf = (card: HTMLElement) => card.style.getPropertyValue('view-transition-class')
/** The id of a card, its id in another place, and the pile it goes to when it leaves. */
type Marks = Partial<Record<'card' | 'twin' | 'to', string | undefined>>
/** A card that goes by another name in a different place, such as a closed card in a lane. */
const isTwin = (a: Marks, b: Marks) =>
  (a['twin'] !== undefined && a['twin'] === b['card']) ||
  (b['twin'] !== undefined && b['twin'] === a['card'])
/** What everybody holds that nobody else sees. */
const heldCards = () =>
  new Map(
    [...document.querySelectorAll<HTMLElement>('[data-holds]')].map((pile) => [
      pile.dataset['pile'] ?? '',
      Number(pile.dataset['holds']),
    ]),
  )
/** Where each pile lies. A card with `data-from` comes from the pile of that name. */
const pilePlaces = () =>
  new Map(
    [...document.querySelectorAll<HTMLElement>('[data-pile]')].flatMap((pile) => {
      const place = pile.getBoundingClientRect()
      // What is hidden on a small screen has no size.
      return place.width > 0 && place.height > 0 ? [[pile.dataset['pile'] ?? '', place]] : []
    }),
  )
/** The cards of a list in the page, such as `data-kept`. */
const listed = (list: string | undefined) => (list ? list.split(' ') : [])
/** The same list for the page. Its order tells nobody how the cards lie. */
export const listOf = (cards: readonly { id: string }[]) =>
  cards
    .map(({ id }) => id)
    .toSorted((a, b) => a.localeCompare(b))
    .join(' ')
/** Cards that lie aside for a moment, because something else is shown in their place. */
const keptCards = () =>
  [...document.querySelectorAll<HTMLElement>('[data-kept]')].flatMap((place) =>
    listed(place.dataset['kept']),
  )

/**
 * Applies a change of the table while every marked card travels to its new place. When it `deals` a
 * new table, or is heard as a shuffle, the deck is shuffled first, unless it lies there already.
 */
export function withCardMotion(
  change: () => void,
  { beat, cues = [], ...given }: { beat?: Beat | undefined; cues?: Cue[]; deals?: boolean } = {},
) {
  const deals = given.deals || cues.some(([sound]) => sound === 'shuffle')
  tidy?.()
  if (!deals) playCues(cues)
  const shuffled = theDeck() !== null
  if (!document.startViewTransition || document.visibilityState === 'hidden') {
    change()
    return
  }
  const { dataset, style } = document.documentElement
  cut = deals ? null : release
  if (beat) dataset['beat'] = beat
  else delete dataset['beat']

  // All cards of a new table come from the deck, also those that lay on the old one.
  let old = deals ? travellers().map((card) => [card, nameOf(card)] as const) : []
  const nameOld = () => {
    for (const [card, name] of old) card.style.setProperty('view-transition-name', name)
    old = []
  }
  /** How every card lay, and the pile it goes to if it leaves the table. */
  const lain = new Map(
    (deals ? [] : travellers()).map((card) => [
      nameOf(card),
      {
        box: card.getBoundingClientRect(),
        kinds: kindsOf(card),
        // The element may show another card by the time this is read.
        data: { card: card.dataset['card'], twin: card.dataset['twin'], to: card.dataset['to'] },
      },
    ]),
  )
  for (const [card] of old) card.style.setProperty('view-transition-name', 'none')
  const before = new Set(
    deals ? [] : [...cardsOnTable().map((card) => card.dataset['card']), ...keptCards()],
  )
  const newCards = () => cardsOnTable().filter((card) => !before.has(card.dataset['card']))
  const piles = pilePlaces()
  const held = heldCards()
  const pace = beatLength()
  let drawn: { card: HTMLElement; kinds: string }[] = []
  let twins: { card: HTMLElement; name: string }[] = []
  let step = 0
  /** When the last thing lies that is no card. */
  let laid = 0
  let lead = 0
  let dealing = 0
  waiting += 1
  let waits = true
  const letTap = () => {
    if (waits) waiting -= 1
    waits = false
  }
  /** The next movement has begun, or the table is gone. */
  let stopped = false
  const settle = () => {
    nameOld()
    for (const { card, kinds } of drawn) card.style.setProperty('view-transition-class', kinds)
    for (const { card, name } of twins) card.style.setProperty('view-transition-name', name)
    drawn = []
    twins = []
    if (dealer === transition) endDeal()
  }
  tidy = () => {
    stopped = true
    letTap()
    settle()
  }
  const stop = () => {
    cut = null
    tidy?.()
    release()
    transition.skipTransition()
  }
  const transition = document.startViewTransition(() => {
    nameOld()
    // A board that goes away with this change must not stop the movement that comes with it.
    cut = deals ? null : release
    replaces = deals
    try {
      flushSync(change)
    } catch (error) {
      letTap()
      throw error
    } finally {
      replaces = false
    }
    if (stopped) return
    // The change itself may have put something else in its place.
    cut = stop
    // A board with a place for the deck shuffles it there, see useDeal.
    if (deals && !shuffled && !theDeck() && (newCards().length > 0 || lyingThings().length > 0)) {
      playShuffle()
      if (!isCalm()) {
        lead = SHUFFLE_TIME
        dataset['beat'] = 'shuffle'
        flushSync(() => setShuffling(transition))
        const deck = theDeck()?.getBoundingClientRect()
        if (deck) piles.set('', deck)
      }
    }
    // Nothing can be played before the cards are there.
    setTimeout(letTap, lead)
    // A pile that only comes with this change lies where it lies now.
    for (const [name, place] of pilePlaces()) if (!piles.has(name)) piles.set(name, place)
    for (const card of travellers()) lain.delete(nameOf(card))
    for (const id of keptCards()) lain.delete(`card-${id}`)
    const fresh = newCards()
    // The same card moves on, although it has another name here.
    twins = fresh.flatMap((card) => {
      const twin = [...lain].find(([, { data }]) => isTwin(data, card.dataset))
      if (!twin) return []
      lain.delete(twin[0])
      const name = nameOf(card)
      card.style.setProperty('view-transition-name', twin[0])
      return [{ card, name }]
    })
    drawn = fresh
      .filter((card) => !twins.some((twin) => twin.card === card))
      .map((card) => ({ card, kinds: kindsOf(card) }))
    for (const { card } of drawn) card.style.setProperty('view-transition-class', 'card drawn')
    // A large hand is dealt faster, so nobody waits for it.
    step = Math.min(Math.max(pace * 0.4, DEAL_STEP), 2100 / Math.max(1, drawn.length))
    dealing = lead + step * drawn.length + (deals ? layTime(lyingThings()) : 0)
    style.setProperty('--dealing', `${Math.round(dealing)}ms`)
    if (deals && !isCalm()) {
      dealer = transition
      dataset['dealing'] = ''
    }
  })
  cut = stop
  transition.ready
    .then(() => {
      const cards = drawn.map(({ card }) => card)
      if (deals) laid = layTable(lead + step * cards.length, piles.get(''))
      if (lead > 0) putAway(dealing, pace)
      if (isCalm()) return playCues(cards.slice(0, 1).map(() => ['slide', 0]))
      const flight = deals ? Math.max(pace * 1.5, DEAL_FLIGHT) : pace * 1.5
      deal(cards, piles, { flight, step, lead, deals })
      if (deals) return playCues(cards.map((_, i) => ['slide', (lead + i * step) / pace]))
      // So many cards more than before are in the hands that nobody sees.
      const gains = new Map(
        [...heldCards()].map(([name, count]) => [name, count - (held.get(name) ?? count)]),
      )
      clear(lain, { beat, piles: new Map([...piles, ...pilePlaces()]), gains, pace })
      drawUnseen(gains, pace, cards.length + lain.size > 0 ? pace * 0.8 : 0)
      return playCues(cards.map((_, i) => ['slide', (lead + i * step) / pace]))
    })
    // A newer move skips this transition. The cards are in their places then.
    .catch(() => undefined)
  const still = transition.finished
    .catch(() => undefined)
    .then(() => {
      if (moving === still) moving = null
      return
    })
  moving = still
  const end = still
    .then(
      () =>
        laid > performance.now() &&
        new Promise((resolve) => setTimeout(resolve, laid - performance.now())),
    )
    .then(settle)
  if (deals) hold(end)
}

/** Every card, and other things that lie on a table, such as the stones of Collapsi. */
const THINGS = '[data-card], [data-lies], [data-stands], .card-face, [data-back]'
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

/** What is left of the deck moves from the middle to its place on the table. */
function putAway(delay: number, duration: number) {
  const deck = theDeck()
  const place = document.querySelector('[data-pile=""]:not([data-whole])')?.getBoundingClientRect()
  if (!deck || !place) return
  const { x, y, width, height } = deck.getBoundingClientRect()
  const translate = `${place.x + (place.width - width) / 2 - x}px ${place.y + (place.height - height) / 2 - y}px`
  deck.animate([{ opacity: 1 }, { opacity: 1, translate, scale: `${place.width / width}` }], {
    duration,
    delay,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    fill: 'both',
  })
}

/** What nobody sees, such as the end of a long row, is not waited for. */
const lyingThings = () =>
  [...document.querySelectorAll<HTMLElement>('[data-lies]')].filter((thing) => {
    const { left, right } = thing.getBoundingClientRect()
    return right > 0 && left < window.innerWidth
  })
const layTime = (things: readonly HTMLElement[]) => Math.min(110 * things.length, 2400)

/**
 * Things that are no cards of a hand, such as stones and rooms, take their places one after the
 * other. They come from the deck, or from above when none is there. Then the pawns in
 * `data-stands` are put on them. Returns when everything is in its place.
 */
export function layTable(lead = 0, deck?: DOMRect) {
  if (isCalm()) return 0
  const things = lyingThings()
  if (things.length === 0) return 0
  const step = layTime(things) / things.length
  const pace = beatLength()
  // So many at once would only rattle, so every second or third one is heard.
  const heard = Math.ceil(90 / step)
  playCues(
    things.flatMap((_, i): Cue[] => (i % heard === 0 ? [['slide', (lead + i * step) / pace]] : [])),
  )
  things.forEach((thing, i) => {
    const { x, y, width, height } = thing.getBoundingClientRect()
    const from = deck
      ? `${deck.x + (deck.width - width) / 2 - x}px ${deck.y + (deck.height - height) / 2 - y}px`
      : '0 -3rem'
    thing.animate(
      [{ opacity: 0, translate: from, scale: '1.25' }, { opacity: 1, offset: 0.1 }, {}],
      {
        duration: LAY_FLIGHT,
        delay: lead + i * step,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards',
      },
    )
  })
  const lain = lead + things.length * step + LAY_FLIGHT
  const pawns = document.querySelectorAll<HTMLElement>('[data-stands]')
  playCues(Array.from(pawns, (_, i): Cue => ['step', (lain + i * PAWN_STEP + 180) / pace]))
  pawns.forEach((pawn, i) => {
    pawn.animate([{ opacity: 0, translate: '0 -60%' }, { opacity: 1, offset: 0.4 }, {}], {
      duration: LAY_FLIGHT,
      delay: lain + i * PAWN_STEP,
      easing: 'cubic-bezier(0.5, 0, 0.6, 1)',
      fill: 'backwards',
    })
  })
  return performance.now() + lain + pawns.length * PAWN_STEP
}

/** How much smaller a card is on its pile. The name of a player is wide but low. */
const sizeOn = (pile: DOMRect, card: DOMRect) =>
  card.width > 0 && card.height > 0
    ? Math.min(1, pile.width / card.width, (1.3 * pile.height) / card.height).toFixed(3)
    : '1'
const SLIDE = 'cubic-bezier(0.3, 0.7, 0.3, 1)'
/** They leave in a way of their own, see styles.css. */
const OWN_WAY = /monster|potion|royal|still/
/**
 * Cards that leave the table slide to the discard pile, or to the one named in `data-to`. A pile can
 * name its cards in `data-cards`, then these go there and no others. Without any such list, a hand
 * only takes a card when it holds more than before. What has no pile to go to is pushed off the table.
 */
function clear(
  leaving: Map<string, { box: DOMRect; kinds: string; data: Marks }>,
  {
    beat,
    piles,
    gains,
    pace,
  }: {
    beat: Beat | undefined
    piles: Map<string, DOMRect>
    gains: Map<string, number>
    pace: number
  },
) {
  const lists = new Map(
    [...document.querySelectorAll<HTMLElement>('[data-cards]')].map(({ dataset }) => [
      dataset['pile'] ?? '',
      new Set(listed(dataset['cards'])),
    ]),
  )
  for (const [name, { box, kinds, data }] of leaving) {
    const gain = gains.get(data['to'] ?? '')
    const id = data['card'] ?? name.slice('card-'.length)
    const home = [...lists].find(([, cards]) => cards.has(id))?.[0]
    const isThrown = lists.size > 0 ? home === 'discard' : gain !== undefined && gain <= 0
    const goesTo = isThrown
      ? undefined
      : (home ?? (lists.has(data['to'] ?? '') ? undefined : data['to']))
    if (goesTo !== undefined && gain) gains.set(goesTo, gain - 1)
    if (goesTo === undefined && beat !== 'avoid' && OWN_WAY.test(kinds)) continue
    const isLost = lists.size > 0 && !isThrown && goesTo === undefined
    const left = box.x + box.width / 2 < window.innerWidth / 2
    const pile =
      (isLost ? null : piles.get(goesTo ?? (beat === 'avoid' ? '' : 'discard'))) ??
      new DOMRect(left ? -box.width - 20 : window.innerWidth + 20, box.y, box.width, box.height)
    const x = pile.x + pile.width / 2 - box.x - box.width / 2
    const y = pile.y + pile.height / 2 - box.y - box.height / 2
    const scale = sizeOn(pile, box)
    document.documentElement.animate(
      [
        { opacity: 1, translate: '0 0', rotate: '0deg', scale: '1', filter: 'none' },
        { offset: 0.8, opacity: 1 },
        { opacity: 0, translate: `${x}px ${y}px`, rotate: '0deg', scale, filter: 'none' },
      ],
      {
        duration: pace,
        easing: SLIDE,
        fill: 'both',
        pseudoElement: `::view-transition-old(${name})`,
      },
    )
  }
}

/** Somebody else draws: the backs of their cards glide from the deck to them. */
function drawUnseen(gains: Map<string, number>, pace: number, delay: number) {
  for (const place of document.querySelectorAll<HTMLElement>('[data-holds]')) {
    const count = Math.min(gains.get(place.dataset['pile'] ?? '') ?? 0, 5)
    const back = [
      ...document.querySelectorAll<HTMLElement>(
        `[data-pile="${place.dataset['draws'] ?? ''}"] [data-back]`,
      ),
    ].at(-1)
    if (!back || count <= 0) continue
    const from = back.getBoundingClientRect()
    const to = place.getBoundingClientRect()
    for (let i = 0; i < count; i++) {
      const card = back.cloneNode(true)
      if (!(card instanceof HTMLElement)) break
      // Nobody draws from a card that flies.
      delete card.dataset['back']
      Object.assign(card.style, {
        position: 'fixed',
        inset: `${from.y}px auto auto ${from.x}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
        zIndex: '30',
        pointerEvents: 'none',
      })
      ;(back.closest<HTMLElement>('[data-game]') ?? document.body).insertAdjacentElement(
        'beforeend',
        card,
      )
      const translate = `${to.x + to.width / 2 - from.x - from.width / 2}px ${to.y + to.height / 2 - from.y - from.height / 2}px`
      const flight = card.animate(
        [
          { opacity: 1, translate: '0 0', rotate: '0deg' },
          { offset: 0.8, opacity: 1 },
          { opacity: 0, translate, rotate: '-10deg' },
        ],
        { duration: pace * 1.5, delay: delay + i * pace * 0.4, easing: SLIDE, fill: 'backwards' },
      )
      flying.add(card)
      const remove = () => {
        card.remove()
        flying.delete(card)
      }
      flight.finished.then(remove, remove)
    }
  }
}

/**
 * Every new card leaves the pile face down, one after the other, and turns over at its place.
 * A card with `data-closed` stays face down.
 */
function deal(
  cards: HTMLElement[],
  piles: Map<string, DOMRect>,
  { flight, step, lead, deals }: { flight: number; step: number; lead: number; deals: boolean },
) {
  cards.forEach((card, i) => {
    // A new table is dealt from the deck alone. Without any pile the cards come from above.
    const pile =
      (!deals && piles.get(card.dataset['from'] ?? '')) ||
      (piles.get('') ?? new DOMRect(window.innerWidth / 2 - 28, -80, 56, 80))
    const place = card.getBoundingClientRect()
    const x = pile.x + pile.width / 2 - place.x - place.width / 2
    const y = pile.y + pile.height / 2 - place.y - place.height / 2
    const small = sizeOn(pile, place)
    const name = `card-${card.dataset['card']}`
    const animate = (part: string, frames: Keyframe[]) =>
      document.documentElement.animate(frames, {
        duration: flight,
        delay: lead + i * step,
        fill: 'both',
        pseudoElement: `::view-transition-${part}(${name})`,
      })
    const easing = SLIDE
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
