import { z } from 'zod'

import type { Card } from './cards'
import type { TableGame } from './catalog'
import { cuttleViewSchema } from './cuttle'
import { regicideViewSchema } from './regicide'
import { TABLES } from './tables'

/**
 * How much time people need to follow what somebody else does. The phone and the server both count
 * with it, so computers never play faster than a table can show.
 */

/** The same `--beat` as in styles.css, which the server cannot read. */
export const BEATS: Record<TableGame, number> = {
  regicide: 420,
  cuttle: 320,
  duel52: 280,
  crown: 360,
  duels: 300,
  gin: 300,
  collapsi: 240,
}

/** Cards that somebody plays from a hidden hand. They are shown large before they take effect. */
export interface Shown {
  seat: number
  cards: Card[]
}

/** What to show of a move, if its cards would otherwise be small, or gone before they are seen. */
export function shownOf(game: TableGame, before: unknown, after: unknown): Shown | null {
  if (game === 'regicide') {
    const view = regicideViewSchema.safeParse(after).data
    const event = view?.events[0]
    if (!view || !event || event.player === view.me) return null
    const cards =
      event.type === 'jester'
        ? view.played.at(-1)?.cards
        : event.type === 'attack' || event.type === 'suffered'
          ? event.cards
          : null
    return cards ? { seat: event.player, cards } : null
  }
  if (game === 'cuttle') {
    const view = cuttleViewSchema.safeParse(after).data
    const event = view?.events[0]
    if (!event?.card) return null
    const plays = ['points', 'scuttle', 'royal', 'steal']
    // A spell that others may still stop waits in the middle of the table by itself.
    const waiting = view?.pending ? [view.pending.card, ...view.pending.twos] : []
    if (!waiting.some(({ id }) => id === event.card?.id))
      plays.push('oneOff', 'counter', 'returned')
    if (!plays.includes(event.type)) return null
    // Whoever wears glasses has seen the card in the hand, and it flies from there.
    const open = cuttleViewSchema.safeParse(before).data?.players[event.seat]?.hand
    return open ? null : { seat: event.seat, cards: [event.card] }
  }
  return null
}

/**
 * From the first card that leaves the hand until the last one is read. Cards stay until somebody taps,
 * so this only counts at a table with others, who go on meanwhile.
 */
export const timeToShow = ({ cards }: Shown) => 2800 + 400 * Math.min(cards.length - 1, 4)

const happenedSchema = z.object({ events: z.array(z.object({ type: z.string() })) })
const inCupSchema = z.object({ mine: z.object({ view: happenedSchema }) })

/** How many things there are to take in after a move. */
function newsIn(game: TableGame, after: unknown): number {
  // Both place their cards in secret.
  if (game === 'crown') return 0
  if (game === 'regicide')
    return (regicideViewSchema.safeParse(after).data?.events ?? []).reduce((sum, event) => {
      // A new royal has a name, a suit and a strength.
      if (event.type === 'defeated') return sum + 3
      if (event.type === 'yield') return sum + 1
      return event.type === 'attack' && event.drawn > 0 ? sum + 1 : sum
    }, 0)
  const events =
    happenedSchema.safeParse(after).data?.events ??
    inCupSchema.safeParse(after).data?.mine.view.events
  if (!events) return 1
  // What a spell does has to be read.
  return events.length + (events.some(({ type }) => type === 'oneOff') ? 2 : 0)
}

/** A deck is shuffled, and everybody gets their cards. The phones wait for the real end themselves. */
export const DEAL_TIME = 4300

/** From the change of the table until somebody else may move: its motion, and a look at the result. */
export function timeToFollow(game: TableGame, before: unknown, after: unknown): number {
  const cues = TABLES[game].cues(before, after)
  if (cues.some(([sound]) => sound === 'shuffle')) return DEAL_TIME
  const last = Math.max(0, ...cues.map(([, beat]) => beat))
  return (last + 1) * BEATS[game] + 600 + 350 * Math.min(newsIn(game, after), 4)
}
