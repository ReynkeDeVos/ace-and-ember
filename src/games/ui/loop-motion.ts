import { LOOP_STEP, type Cue } from '#/games/cues'
import { beatLength, isCalm } from '#/lib/beat'
import { playCues } from '#/lib/sound'

/**
 * How the temple moves. Everything is shown on the old table first, and only then the new state takes
 * its place, so a player can follow each card with the eye.
 */
const EASE = 'cubic-bezier(0.45, 0, 0.25, 1)'
/** After this part of a move the two large rooms are out of sight. They hurry ahead of the row. */
const GONE = 0.3

/** One movement of the whole row. A positive shift brings later rooms closer. */
export interface Move {
  shift: number
  /** The place of the card that is walked by. The rooms on the way are counted one by one. */
  chosen?: 0 | 1
  /** Where the first room goes when it leaves the temple, as a CSS selector. */
  leaves?: string
  /** What comes back into the temple as its first room, as a CSS selector. */
  enters?: string
  /** What is heard as the footprints walk, and as the cards move after them. */
  walking?: Cue[]
  moving: Cue[]
}

const find = (table: HTMLElement, selector: string) => table.querySelector<HTMLElement>(selector)
/** A room by its distance: the two large ones, then the row. */
const roomAt = (table: HTMLElement, place: number) => find(table, `[data-place="${place}"]`)

interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** The tap that skips an animation must not press what lies below the finger. */
function dropTap() {
  const tap = new AbortController()
  const { signal } = tap
  const drop = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
    tap.abort()
  }
  window.addEventListener('click', drop, { capture: true, signal })
  // Not every touch ends in a click.
  for (const end of ['pointerup', 'pointercancel'])
    window.addEventListener(end, () => setTimeout(() => tap.abort(), 80), { signal })
}

/** Runs animations until they end or until the player taps to skip them. */
async function finish(table: HTMLElement, animations: Animation[]) {
  const skip = () => {
    // Whoever has left the raid taps on another page.
    if (table.isConnected) dropTap()
    for (const animation of animations) animation.finish()
  }
  window.addEventListener('pointerdown', skip, { once: true })
  await Promise.allSettled(animations.map((animation) => animation.finished))
  window.removeEventListener('pointerdown', skip)
}

/** The same card once more, for a moment and only for the eye. */
function copyOf(card: HTMLElement) {
  const copy = card.cloneNode(true)
  if (!(copy instanceof HTMLElement)) return null
  copy.style.visibility = ''
  for (const part of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    part.style.removeProperty('view-transition-name')
    for (const name of ['data-place', 'data-card', 'data-lies']) part.removeAttribute(name)
  }
  copy.setAttribute('aria-hidden', 'true')
  return copy
}

/** Gone after this part of the movement. */
const goes = (by: number): Keyframe[] => [
  { opacity: 1 },
  { opacity: 1, offset: by / 2 },
  { opacity: 0, offset: by },
  { opacity: 0 },
]
/** Not there before this part of the movement. */
const comes = (from: number): Keyframe[] => [
  { opacity: 0 },
  { opacity: 0, offset: from },
  { opacity: 1, offset: Math.min(1, from + 0.15) },
  { opacity: 1 },
]
/** When the row has moved this part of its way. EASE is close to a smooth step. */
const timeOf = (way: number) => 0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, way)) / 3)

/** Lets a copy of a card fly over the table, because the row cuts off what leaves it. */
function fly(
  card: HTMLElement,
  to: Box,
  options: KeyframeAnimationOptions,
  { from = card.getBoundingClientRect(), sight }: { from?: Box; sight?: Keyframe[] } = {},
) {
  const copy = copyOf(card)
  if (!copy) return null
  copy.className = 'pointer-events-none fixed z-30 block'
  card.closest('[data-game]')?.insertAdjacentElement('beforeend', copy)
  card.style.visibility = 'hidden'
  const box = ({ left, top, width, height }: Box) => ({
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  })
  // A small arc, so the card is seen to leave its place.
  const lift = Math.abs(from.top - to.top) > 8 ? 14 : 0
  const animation = copy.animate(
    [
      box(from),
      {
        offset: 0.5,
        ...box({
          left: (from.left + to.left) / 2,
          top: (from.top + to.top) / 2 - lift,
          width: (from.width + to.width) / 2,
          height: (from.height + to.height) / 2,
        }),
      },
      box(to),
    ],
    { fill: 'both', easing: EASE, ...options },
  )
  const seen = sight && copy.animate(sight, { fill: 'both', ...options })
  return {
    animations: seen ? [animation, seen] : [animation],
    clear: () => {
      copy.remove()
      card.style.visibility = ''
    },
  }
}

/** Steps along the rooms and counts them, so it is clear which one a number reaches. */
async function walkAlong(table: HTMLElement, chosen: 0 | 1, steps: number, sounds: Cue[]) {
  const walker = find(table, '[data-walker]')
  const start = roomAt(table, 0)?.getBoundingClientRect()
  if (!walker || !start) return
  const home = walker.getBoundingClientRect()
  const spot = (place: number) => {
    const box = roomAt(table, place)?.getBoundingClientRect()
    if (!box) return '0 0'
    const y = place < 2 ? box.top + box.height * 0.55 : box.top + box.height * 0.45
    return `${box.left + box.width / 2 - home.left - home.width / 2}px ${y - home.top - home.height / 2}px`
  }
  const hop = beatLength() * LOOP_STEP
  /** The footprints rest for a moment where the walk ends. */
  const rest = hop * 1.6
  const duration = steps * hop + rest
  const frames: Keyframe[] = Array.from({ length: steps + 1 }, (_, place) => ({
    translate: spot(place),
    opacity: 1,
    offset: (place * hop) / duration,
    easing: 'ease-out',
  }))
  const lights = Array.from({ length: steps }, (_, i) =>
    roomAt(table, i + 1)?.animate(
      [{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }],
      { delay: (i + 1) * hop, duration: rest },
    ),
  )
  const card = roomAt(table, chosen)?.animate(
    [{ scale: '1' }, { scale: '1.08', filter: 'brightness(1.15)' }, { scale: '1' }],
    { duration: hop + rest, easing: 'ease-in-out' },
  )
  const walk = walker.animate([...frames, { translate: spot(steps), opacity: 1 }], { duration })
  // The browser needs a moment before the footprints really start, and the steps wait for it.
  const heard = walk.ready.then(() => playCues(sounds))
  await finish(table, [
    ...(card ? [card] : []),
    walk,
    ...lights.flatMap((light) => (light ? [light] : [])),
  ])
  // Steps that a tap has skipped are not heard later.
  const hush = await heard
  hush()
}

/** After each move the row shows its beginning again. */
async function toStart(row: HTMLElement) {
  if (row.scrollLeft === 0) return
  if (!isCalm()) {
    row.scrollTo({ left: 0, behavior: 'smooth' })
    await new Promise((resolve) => setTimeout(resolve, 320))
  }
  row.scrollTo({ left: 0 })
}

/** Shows a move and then calls `commit`, which has to put the new table up at once. */
export async function moveTemple(table: HTMLElement, move: Move, show: () => void) {
  // Whoever leaves the raid in the middle of a move does not see its end.
  const commit = () => {
    if (table.isConnected) show()
  }
  const row = find(table, '[data-row]')
  const belt = row?.firstElementChild
  const { shift, chosen, walking = [], moving: sounds } = move
  if (isCalm() || !row || !belt || document.visibilityState === 'hidden') {
    playCues(sounds)
    commit()
    row?.scrollTo({ left: 0 })
    return
  }
  await toStart(row)
  if (table.isConnected && chosen !== undefined) await walkAlong(table, chosen, shift, walking)
  if (!table.isConnected) return

  const [a, b] = [roomAt(table, 0), roomAt(table, 1)]
  // Rooms that still turn over are too narrow to measure.
  for (const animation of turning) animation.finish()
  const [here, next] = [a, b].map((room) => room?.getBoundingClientRect())
  if (!a || !here || !next) {
    commit()
    return
  }
  const cells = row.querySelectorAll<HTMLElement>('li')
  const first = cells[0]
  // Rooms where a walk ends are drawn larger, so their width in the layout counts.
  const cell = first
    ? first.offsetWidth + Number.parseFloat(getComputedStyle(belt).columnGap)
    : here.width / 4
  const edge = row.getBoundingClientRect()
  const options = { duration: chosen === undefined ? 460 : 500 + shift * 28 }
  const ahead = { duration: options.duration * GONE }
  const flights: ReturnType<typeof fly>[] = []
  /** The far left end of the row, where passed rooms go. */
  const behind = (slot: number): Box => ({
    left: edge.left - cell * (3 - slot),
    top: edge.top + 16,
    width: cell - 6,
    height: edge.height - 16,
  })

  const target = move.leaves && find(table, move.leaves)?.getBoundingClientRect()
  if (target)
    flights.push(fly(a, target, options, move.leaves === '[data-loot]' ? { sight: goes(1) } : {}))
  else if (shift > 0) flights.push(fly(a, behind(0), ahead, { sight: goes(1) }))
  if (shift > 1 && b) flights.push(fly(b, behind(1), ahead, { sight: goes(1) }))
  // The temple is a ring: every room that is passed comes back at the end of the row. It is gone on
  // the left before it shows on the right, so no card is ever there twice.
  const rooms = 2 + cells.length
  const returning: HTMLElement[] = []
  const arrivals: Animation[] = []
  const small = first?.querySelector('[data-place]')?.getBoundingClientRect()
  for (let i = 0; move.chosen !== undefined && i < shift; i++) {
    const room = roomAt(table, i)
    if (!room) break
    const sight = comes(i < 2 ? GONE : Math.max(GONE, timeOf((i - 1) / shift)))
    const place = rooms + i - shift
    if (!first || !small) {
      // Only the two large rooms are left, so there is no row to come from.
      const from = { left: edge.right, top: next.top, width: next.width, height: next.height }
      flights.push(fly(room, place === 0 ? here : next, options, { from, sight }))
      continue
    }
    const copy = copyOf(first)
    const face = copyOf(room)
    if (!copy || !face) break
    copy.className = 'room-width flex flex-col'
    copy.firstElementChild!.textContent = ''
    copy.firstElementChild!.className = 'h-4'
    copy.lastElementChild!.className = 'relative block min-h-0 flex-1 rounded-b-sm'
    copy.lastElementChild!.replaceChildren(...face.childNodes)
    belt.insertAdjacentElement('beforeend', copy)
    returning.push(copy)
    if (place < 2) {
      // It goes on to one of the two large places. In the row it only leaves its gap.
      copy.style.visibility = 'hidden'
      const { top, width, height } = small
      const from = { left: small.left + (rooms - 2 + i) * cell, top, width, height }
      flights.push(fly(room, place === 0 ? here : next, options, { from, sight }))
    } else arrivals.push(copy.animate(sight, { fill: 'both', ...options }))
  }
  if (shift > 0)
    for (const [slot, box] of [here, next].entries()) {
      const room = roomAt(table, shift + slot)
      if (room) flights.push(fly(room, box, options))
    }
  if (shift < 0) {
    const back = move.enters && find(table, move.enters)
    if (back) flights.push(fly(back, here, options))
    flights.push(fly(a, next, options))
    if (b && small) flights.push(fly(b, small, options))
  }
  const ring = table.querySelector('[data-ring]')
  // Loot and notes leave the ring, so only a walk turns it.
  const turn = move.leaves ? 0 : (360 * shift) / Number(ring?.getAttribute('data-ring') ?? 1)
  const moving = [
    ...flights.flatMap((flight) => flight?.animations ?? []),
    ...arrivals,
    belt.animate([{ translate: '0 0' }, { translate: `${-shift * cell}px 0` }], {
      fill: 'both',
      easing: EASE,
      ...options,
    }),
    ...(ring && shift > 0
      ? [
          ring.animate([{ rotate: '0deg' }, { rotate: `${-turn}deg` }], {
            fill: 'both',
            easing: EASE,
            ...options,
          }),
          // The signs on the ring stay upright while it turns.
          ...[...ring.querySelectorAll('[data-upright]')].map((sign) =>
            sign.animate([{ rotate: '0deg' }, { rotate: `${turn}deg` }], {
              fill: 'both',
              easing: EASE,
              ...options,
            }),
          ),
        ]
      : []),
  ]
  playCues(sounds)
  await finish(table, moving)
  commit()
  for (const flight of flights) flight?.clear()
  for (const copy of returning) copy.remove()
  for (const animation of moving) animation.cancel()
}

/** The rooms that open just now. */
let turning: Animation[] = []
/** Closed rooms turn over in place. */
export async function openRooms(table: HTMLElement, sounds: Cue[], show: () => void) {
  const commit = () => {
    if (table.isConnected) show()
  }
  const row = find(table, '[data-row]')
  if (row) await toStart(row)
  if (!table.isConnected) return
  playCues(sounds)
  const rooms = [0, 1]
    .map((place) => roomAt(table, place))
    .filter((room) => room?.dataset['closed'] !== undefined)
  if (isCalm() || rooms.length === 0) {
    commit()
    return
  }
  const turn = (frames: Keyframe[], easing: string) =>
    rooms.flatMap((room, i) =>
      room ? [room.animate(frames, { duration: 140, delay: i * 90, easing, fill: 'both' })] : [],
    )
  const away = turn([{ scale: '1 1' }, { scale: '0 1.06' }], 'ease-in')
  await finish(table, away)
  commit()
  const back = turn([{ scale: '0 1.06' }, { scale: '1 1' }], 'ease-out')
  for (const animation of away) animation.cancel()
  // The next move is open now, so a tap belongs to its button and skips nothing.
  turning = back
  await Promise.allSettled(back.map((animation) => animation.finished))
  turning = []
  for (const animation of back) animation.cancel()
}
