import type { AnyCard } from './cards'
import { stepsSince, type CrownView } from './crown'
import { isCupView, type CupView } from './cup'
import type { CuttleView } from './cuttle'
import { newsOf, type InfernoView } from './inferno'
import type { RegicideView } from './regicide'

/**
 * What people at a table have to see of a move: cards to show large, and how much news there is to
 * take in. All views belong to the same seat. The one before is missing when nobody can read it.
 */

/** Cards that somebody plays from a hidden hand. They are shown large before they take effect. */
export interface Shown {
  /** In a cup the two players of a duel count as 0 and 1, like on their board. */
  seat: number
  cards: AnyCard[]
}

export function regicideShown(_: unknown, { events, me, played }: RegicideView): Shown | null {
  const event = events[0]
  if (!event || event.player === me) return null
  const cards =
    event.type === 'jester'
      ? played.at(-1)?.cards
      : event.type === 'attack' || event.type === 'suffered'
        ? event.cards
        : null
  return cards ? { seat: event.player, cards } : null
}
export const regicideNews = (_: unknown, { events }: RegicideView) =>
  events.reduce((sum, event) => {
    // A new royal has a name, a suit and a strength.
    if (event.type === 'defeated') return sum + 3
    if (event.type === 'yield') return sum + 1
    return event.type === 'attack' && event.drawn > 0 ? sum + 1 : sum
  }, 0)

/** The cards of an attack are shown once, each when it comes to the table. */
export function infernoShown(old: InfernoView | undefined, view: InfernoView): Shown | null {
  const news = newsOf(old, view)
  const attack = news.find(({ type }) => type === 'attack')
  for (const event of news) {
    if (event.player === view.me) continue
    switch (event.type) {
      case 'jester':
        return view.jester ? { seat: event.player, cards: [view.jester] } : null
      case 'joined':
      case 'suffered':
        return { seat: event.player, cards: event.cards }
      case 'formed':
      case 'looked':
      case 'attack': {
        const all = attack?.type === 'attack' ? attack.cards : (view.forming?.cards ?? [])
        // What lay there before only takes effect now.
        const known = new Set([...(old?.forming?.cards ?? []), old?.jester].map((card) => card?.id))
        const cards = all.filter(({ id }) => !known.has(id))
        return cards.length === 0 ? null : { seat: event.player, cards }
      }
      default:
    }
  }
  return null
}
export const infernoNews = (old: InfernoView | undefined, view: InfernoView) =>
  newsOf(old, view).reduce((sum, event) => {
    if (event.type === 'defeated') return sum + 3
    if (event.type === 'claimed') return sum + 2
    if (event.type === 'yield' || event.type === 'fed') return sum + 1
    return event.type === 'attack' && event.drawn > 0 ? sum + 1 : sum
  }, 0)

type CuttleTable = CuttleView | CupView<CuttleView>
export function cuttleShown(before: CuttleTable | undefined, after: CuttleTable): Shown | null {
  if (isCupView(after)) {
    const [old, now] = [before && isCupView(before) ? before.mine?.view : null, after.mine?.view]
    // Somebody else going on to the next duel leaves the last card of this one on the table.
    return old && now && JSON.stringify(old) !== JSON.stringify(now) ? cuttleShown(old, now) : null
  }
  const event = after.events[0]
  if (!event?.card) return null
  const plays = ['points', 'scuttle', 'royal', 'steal']
  // A spell that others may still stop waits in the middle of the table by itself.
  const waiting = after.pending ? [after.pending.card, ...after.pending.twos] : []
  if (!waiting.some(({ id }) => id === event.card?.id)) plays.push('oneOff', 'counter', 'returned')
  if (!plays.includes(event.type)) return null
  const old = before && !isCupView(before) ? before : null
  // Whoever wears glasses has seen the card in the hand, and it flies from there. After a Seven it lies
  // open in the middle already.
  const isOpen =
    old?.players[event.seat]?.hand || old?.shown.some(({ id }) => id === event.card?.id)
  return isOpen ? null : { seat: event.seat, cards: [event.card] }
}

/** Both place their cards in secret. Only a royal that stands aside is news for everybody. */
export const crownNews = (old: CrownView | undefined, view: CrownView) =>
  old && stepsSince(old, view).length > 0 ? 4 : 0

interface Eventful {
  events: { type: string }[]
}
/** Every event counts, in a cup those of your own duel. */
export function eventNews(_: unknown, view: Eventful | CupView<Eventful>): number {
  const events = isCupView(view) ? view.mine?.view.events : view.events
  if (!events) return 1
  // What a spell does has to be read.
  return events.length + (events.some(({ type }) => type === 'oneOff') ? 2 : 0)
}
