import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'

import type { Cue } from '#/games/cues'

import { beatLength, isCalm } from './beat'
import { dealOrder, dealStep } from './deal-order'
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
/** An open stone or room is turned over where it lands. */
const TURN = 200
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
const theDeck = () => document.querySelector<HTMLElement>('[data-whole]')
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
  // A deck that is still being dealt is not the one that lies ready.
  const shuffled = !shuffling && theDeck() !== null
  tidy?.()
  if (!deals) playCues(cues)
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
  /** When each of them leaves the pile. */
  let leaves: number[] = []
  /** When any card leaves it, whoever gets it. */
  let departures: number[] = []
  /** The same for the cards of the others, which only their number tells. */
  let unseen: { place: HTMLElement; at: number }[] = []
  /** Those cards on their way. */
  const backs: HTMLElement[] = []
  /** When all of them are gone. */
  let dealtAt = 0
  /** The deck on the table while its cards leave it one by one. */
  let deck: HTMLElement | null = null
  /** The same deck, when the board under it is gone. */
  let lifted: HTMLElement | null = null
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
  const putAway = () => {
    lifted?.remove()
    if (dealer === transition) endDeal()
  }
  const settle = () => {
    nameOld()
    for (const { card, kinds } of drawn) card.style.setProperty('view-transition-class', kinds)
    for (const { card, name } of twins) card.style.setProperty('view-transition-name', name)
    drawn = []
    twins = []
    // A move in the middle of a deal: the stones or rooms still come from the deck, so it stays.
    const rest = laid - performance.now()
    if (rest > 0) setTimeout(putAway, rest)
    else putAway()
  }
  tidy = () => {
    stopped = true
    letTap()
    settle()
    // Your own cards are in their places at once, and so are those of the others.
    for (const back of backs) land(back)
  }
  const stop = () => {
    cut = null
    laid = 0
    tidy?.()
    release()
    transition.skipTransition()
  }
  const transition = document.startViewTransition(() => {
    nameOld()
    // The new board has no place for the whole deck, but its cards still come from it.
    lifted = deals && shuffled && !isCalm() ? liftDeck() : null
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
    if (lifted) {
      deck = lifted.querySelector<HTMLElement>(':scope > *')
      gameLayer().insertAdjacentElement('beforeend', lifted)
    }
    // The change itself may have put something else in its place.
    cut = stop
    /** Everybody else who gets cards. Whoever sits out sees only theirs. */
    const others = deals
      ? [...document.querySelectorAll<HTMLElement>('[data-holds]')].filter(
          (place) => Number(place.dataset['holds']) > 0 && place.getBoundingClientRect().width > 0,
        )
      : []
    // A board with a place for the deck shuffles it there, see useDeal.
    if (
      deals &&
      !shuffled &&
      !theDeck() &&
      newCards().length + lyingThings().length + others.length > 0
    ) {
      playShuffle()
      if (!isCalm()) {
        lead = SHUFFLE_TIME
        dataset['beat'] = 'shuffle'
        flushSync(() => setShuffling(transition))
        deck = theDeck()
        if (deck) piles.set('', deck.getBoundingClientRect())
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
    // At a new table everybody gets their cards in turn.
    const order = dealOrder(
      drawn.length,
      deck ? others.map((place) => Number(place.dataset['holds'])) : [],
    )
    // A large hand is dealt faster, so nobody waits for it.
    const step = dealStep(
      order.length,
      deck ? others.length + 1 : 1,
      Math.max(pace * 0.4, DEAL_STEP),
    )
    const turns = order.map((to, i) => ({
      place: to === null ? null : (others[to] ?? null),
      at: lead + i * step,
    }))
    departures = turns.map(({ at }) => at)
    leaves = turns.flatMap(({ place, at }) => (place ? [] : [at]))
    unseen = turns.flatMap(({ place, at }) => (place ? [{ place, at }] : []))
    dealtAt = lead + step * order.length
    dealing = dealtAt + (deals ? layTime(lyingThings()) : 0)
    style.setProperty('--dealing', `${Math.round(dealing)}ms`)
    if (deck) {
      dealer = transition
      dataset['dealing'] = ''
      // What lies in a place of its own comes with that place, see flyFrom.
      for (const card of travellers()) {
        if (!card.closest('[data-lies]')) continue
        twins.push({ card, name: nameOf(card) })
        card.style.setProperty('view-transition-name', 'none')
      }
    }
  })
  cut = stop
  transition.ready
    .then(() => {
      const cards = drawn.map(({ card }) => card)
      const things = deals ? lyingThings() : []
      if (deals) laid = layTable(dealtAt, deck)
      if (deck)
        handOut(
          deck,
          [...departures, ...things.map((_, i) => dealtAt + (i * layTime(things)) / things.length)],
          dealing,
          pace,
        )
      if (isCalm()) return playCues(cards.slice(0, 1).map(() => ['slide', 0]))
      const flight = deals ? Math.max(pace * 1.5, DEAL_FLIGHT) : pace * 1.5
      deal(cards, piles, { flight, leaves, deals })
      for (const { place, at } of unseen) {
        const back = flyingBack(deck?.lastElementChild)
        if (!deck || !back) break
        backs.push(back)
        takeUp(back, deck.getBoundingClientRect(), place, { delay: at, duration: flight })
      }
      // With several players the cards follow so closely that only every second one is heard.
      const nth = unseen.length > 0 ? 2 : 1
      const heard = departures
        .filter((_, i) => i % nth === 0)
        .map((at): Cue => ['slide', at / pace])
      if (deals) return playCues(heard)
      // So many cards more than before are in the hands that nobody sees.
      const gains = new Map(
        [...heldCards()].map(([name, count]) => [name, count - (held.get(name) ?? count)]),
      )
      clear(lain, { beat, piles: new Map([...piles, ...pilePlaces()]), gains, pace })
      drawUnseen(gains, pace, cards.length + lain.size > 0 ? pace * 0.8 : 0)
      return playCues(heard)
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

/** Above everything on the table, and gone with it. */
const gameLayer = () => document.querySelector('body [data-game]') ?? document.body

/** Takes the whole deck off a board that is about to change, so it can stay where it lies. */
function liftDeck(): HTMLElement | null {
  const place = theDeck()?.parentElement
  const lifted = place?.cloneNode(true)
  const deck = lifted?.firstChild
  if (!place || !(lifted instanceof HTMLElement) || !(deck instanceof HTMLElement)) return null
  const { x, y, width, height } = place.getBoundingClientRect()
  delete deck.dataset['pile']
  delete deck.dataset['whole']
  for (const back of deck.querySelectorAll<HTMLElement>('[data-back]')) {
    delete back.dataset['back']
    // It is shuffled already.
    back.style.animation = 'none'
  }
  Object.assign(lifted.style, {
    position: 'fixed',
    inset: `${y}px auto auto ${x}px`,
    width: `${width}px`,
    height: `${height}px`,
  })
  return lifted
}

/**
 * The deck gets lower as its cards leave it: each of the last ones is a back of its own, and it is
 * gone when that card goes. If some cards stay, they move to their place on the table.
 */
function handOut(deck: HTMLElement, leaves: readonly number[], end: number, pace: number) {
  const pile = document.querySelector<HTMLElement>('[data-pile=""]:not([data-whole])')
  const place = pile?.getBoundingClientRect()
  const backs = pile?.querySelectorAll('[data-back]') ?? []
  // What is hidden on a small screen has no size.
  const stays = place?.width && pile?.dataset['empty'] === undefined ? backs.length : 0
  ;[...deck.children].forEach((back, i) => {
    const at = leaves[Math.max(0, leaves.length + stays - i - 1)]
    if (at !== undefined)
      back.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: at, fill: 'forwards' })
  })
  if (!place || stays === 0) return
  const { x, y, width, height } = deck.getBoundingClientRect()
  const translate = `${place.x + (place.width - width) / 2 - x}px ${place.y + (place.height - height) / 2 - y}px`
  const move = { duration: pace, delay: end, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
  // Its size changes, not its scale, so the edge of a card stays as wide as on the pile.
  deck.animate([{}, { translate, width: `${place.width}px`, height: `${place.height}px` }], {
    ...move,
    fill: 'forwards',
  })
  ;[...deck.children].slice(0, stays).forEach((back, i) => {
    const lies = backs[i]?.getBoundingClientRect()
    if (!(back instanceof HTMLElement) || !lies) return
    back.animate([{}, { top: `${lies.y - place.y}px`, left: `${lies.x - place.x}px` }], {
      ...move,
      fill: 'forwards',
    })
  })
}

/** What nobody sees, such as the end of a long row, is not waited for. */
const lyingThings = () =>
  [...document.querySelectorAll<HTMLElement>('[data-lies]')].filter((thing) => {
    const { left, right } = thing.getBoundingClientRect()
    const row = thing.closest('[data-row]')?.getBoundingClientRect()
    return right > 0 && (left + right) / 2 < Math.min(row?.right ?? Infinity, window.innerWidth)
  })
const layTime = (things: readonly HTMLElement[]) => Math.min(110 * things.length, 2400)

/**
 * Things that are no cards of a hand, such as stones and rooms, take their places one after the
 * other. They come from the deck, see flyFrom, or from above when none is there. Then the pawns in
 * `data-stands` are put on them. Returns when everything is in its place.
 */
export function layTable(lead = 0, deck: HTMLElement | null = null) {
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
    const delay = lead + i * step
    if (deck) return flyFrom(deck, thing, delay)
    thing.animate(
      [{ opacity: 0, translate: '0 -3rem', scale: '1.25' }, { opacity: 1, offset: 0.1 }, {}],
      {
        duration: LAY_FLIGHT,
        delay,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards',
      },
    )
  })
  const lain = lead + things.length * step + LAY_FLIGHT + (deck ? TURN : 0)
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

const boxOf = ({ x, y, width, height }: DOMRect) => ({
  translate: `${x}px ${y}px`,
  width: `${width}px`,
  height: `${height}px`,
})
/** A back that flies above the table. */
function flyingBack(back: Element | null | undefined): HTMLElement | null {
  const card = back?.cloneNode(true)
  if (!(card instanceof HTMLElement)) return null
  // Nobody draws from a card that flies.
  delete card.dataset['back']
  Object.assign(card.style, {
    position: 'fixed',
    inset: '0 auto auto 0',
    animation: 'none',
    zIndex: '30',
    pointerEvents: 'none',
  })
  gameLayer().insertAdjacentElement('beforeend', card)
  flying.add(card)
  return card
}
function land(card: HTMLElement) {
  card.remove()
  flying.delete(card)
}
/**
 * The top card of the deck flies to the place of a thing and is that thing when it lands. It flies
 * above the table, because a row that scrolls would cut it off. An open one is turned over there.
 */
function flyFrom(deck: HTMLElement, thing: HTMLElement, delay: number) {
  const card = flyingBack(deck.lastElementChild)
  if (!card) return
  const from = deck.getBoundingClientRect()
  const to = thing.getBoundingClientRect()
  const closed = thing.querySelector('[data-back]') !== null
  const flight = card.animate(
    [
      { opacity: 0, ...boxOf(from) },
      {
        offset: 0.001,
        opacity: 1,
        ...boxOf(from),
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      // Some things lie in the shade.
      {
        opacity: 1,
        ...boxOf(to),
        filter: getComputedStyle(thing).filter,
      },
    ],
    { duration: LAY_FLIGHT, delay, fill: 'both' },
  )
  const remove = () => land(card)
  const hidden = delay + LAY_FLIGHT + (closed ? 0 : TURN / 2)
  thing.animate([{ opacity: 0 }, { opacity: 0 }], { duration: hidden })
  if (closed) {
    flight.finished.then(remove, remove)
    return
  }
  thing.animate([{ scale: '0 1' }, {}], {
    duration: TURN / 2,
    delay: hidden,
    fill: 'backwards',
  })
  const turned = card.animate([{ scale: '1 1' }, { scale: '0 1' }], {
    duration: TURN / 2,
    delay: delay + LAY_FLIGHT,
    fill: 'forwards',
  })
  turned.finished.then(remove, remove)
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
    for (let i = 0; i < count; i++) {
      const card = flyingBack(back)
      if (card)
        takeUp(card, back.getBoundingClientRect(), place, {
          delay: delay + i * pace * 0.4,
          duration: pace * 1.5,
        })
    }
  }
}

/**
 * A card flies to the name of a player and slides under it, as into a hand. It gets as low as the
 * name, and what is under it already is cut off.
 */
function takeUp(
  card: HTMLElement,
  from: DOMRect,
  place: HTMLElement,
  timing: { delay: number; duration: number },
) {
  const to = place.getBoundingClientRect()
  const height = Math.min(from.height, to.height)
  const width = (from.width * height) / from.height
  const x = to.x + (to.width - width) / 2
  // Who has a pile of their own beside their name takes the card up from below as well.
  const isAbove = to.y < from.y + from.height / 2
  const edge = new DOMRect(x, isAbove ? to.bottom : to.y - height, width, height)
  const under = new DOMRect(x, isAbove ? to.bottom - height : to.y, width, height)
  const flight = card.animate(
    [
      { opacity: 0, ...boxOf(from) },
      { offset: 0.001, opacity: 1, ...boxOf(from), easing: 'cubic-bezier(0.3, 0.6, 0.6, 0.9)' },
      { offset: 0.75, opacity: 1, ...boxOf(edge), clipPath: 'inset(0 0 0 0)' },
      {
        opacity: 1,
        ...boxOf(under),
        clipPath: isAbove ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)',
      },
    ],
    { ...timing, fill: 'both' },
  )
  flight.finished.then(
    () => land(card),
    () => land(card),
  )
}

/**
 * Every new card leaves the pile face down, one after the other, and turns over at its place.
 * A card with `data-closed` stays face down.
 */
function deal(
  cards: HTMLElement[],
  piles: Map<string, DOMRect>,
  { flight, leaves, deals }: { flight: number; leaves: readonly number[]; deals: boolean },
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
        delay: leaves[i] ?? 0,
        fill: 'both',
        pseudoElement: `::view-transition-${part}(${name})`,
      })
    const easing = SLIDE
    // From the deck it takes the place of the back that lay on top, as large as that and at once.
    const start = deals
      ? {
          translate: `${x}px ${y}px`,
          rotate: '0deg',
          scale: `${pile.width / place.width} ${pile.height / place.height}`,
          easing,
        }
      : { translate: `${x}px ${y}px`, rotate: '-10deg', scale: small, easing }
    const seen = { offset: deals ? 0.001 : 0.08, opacity: 1 }
    if (card.dataset['closed'] !== undefined) {
      animate('image-pair', [
        { opacity: 0, ...start },
        seen,
        { opacity: 1, translate: '0 0', rotate: '0deg', scale: '1' },
      ])
      return
    }
    animate('image-pair', [
      { opacity: 0, ...start },
      seen,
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
