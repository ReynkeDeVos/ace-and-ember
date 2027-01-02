import { z } from 'zod'

import type { AnyCard } from './cards'
import type { TableGame } from './catalog'
import { crownViewSchema, stepsSince } from './crown'
import { cuttleViewSchema } from './cuttle'
import { infernoViewSchema, newsOf } from './inferno'
import { regicideViewSchema } from './regicide'
import { TABLES } from './tables'

/**
 * How much time people need to follow what somebody else does. The server sends the moves of computers
 * as soon as they are known, and the phone shows each one when the last one could be followed.
 */

/** The same `--beat` as in styles.css, which the server cannot read. */
export const BEATS: Record<TableGame, number> = {
  regicide: 420,
  inferno: 420,
  cuttle: 320,
  duel52: 280,
  crown: 360,
  duels: 300,
  gin: 300,
  collapsi: 240,
}

/** Cards that somebody plays from a hidden hand. They are shown large before they take effect. */
export interface Shown {
  /** In a cup the two players of a duel count as 0 and 1, like on their board. */
  seat: number
  cards: AnyCard[]
}

const inCupSchema = z.object({
  mine: z.object({ n: z.int(), at: z.tuple([z.int(), z.int()]), view: z.looseObject({}) }),
})
/** The duel of a player in a view of a cup, and who sits at it. Null for every other game. */
export const duelInCup = (view: unknown) => inCupSchema.safeParse(view).data?.mine ?? null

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
  if (game === 'inferno') return infernoShown(before, after)
  if (game === 'cuttle') {
    const [old, now] = [duelInCup(before), duelInCup(after)]
    // Somebody else going on to the next duel leaves the last card of this one on the table.
    if (now)
      return old && JSON.stringify(old.view) !== JSON.stringify(now.view)
        ? shownOf(game, old.view, now.view)
        : null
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

/** The cards of an attack are shown once, each when it comes to the table. */
function infernoShown(before: unknown, after: unknown): Shown | null {
  const [old, view] = [
    infernoViewSchema.safeParse(before).data,
    infernoViewSchema.safeParse(after).data,
  ]
  if (!view) return null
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

/** From the first card that leaves the hand until the last one is read without hurry. A tap is faster. */
export const timeToShow = ({ cards }: Shown) => 3200 + 500 * Math.min(cards.length - 1, 4)

const happenedSchema = z.object({ events: z.array(z.object({ type: z.string() })) })

/** How many things there are to take in after a move. */
function newsIn(game: TableGame, before: unknown, after: unknown): number {
  // Both place their cards in secret. Only a royal that stands aside is news for everybody.
  if (game === 'crown') {
    const [old, view] = [before, after].map((seen) => crownViewSchema.safeParse(seen).data)
    return old && view && stepsSince(old, view).length > 0 ? 4 : 0
  }
  if (game === 'regicide')
    return (regicideViewSchema.safeParse(after).data?.events ?? []).reduce((sum, event) => {
      // A new royal has a name, a suit and a strength.
      if (event.type === 'defeated') return sum + 3
      if (event.type === 'yield') return sum + 1
      return event.type === 'attack' && event.drawn > 0 ? sum + 1 : sum
    }, 0)
  if (game === 'inferno') {
    const view = infernoViewSchema.safeParse(after).data
    return (view ? newsOf(infernoViewSchema.safeParse(before).data, view) : []).reduce(
      (sum, event) => {
        if (event.type === 'defeated') return sum + 3
        if (event.type === 'claimed') return sum + 2
        if (event.type === 'yield' || event.type === 'fed') return sum + 1
        return event.type === 'attack' && event.drawn > 0 ? sum + 1 : sum
      },
      0,
    )
  }
  const events = happenedSchema.safeParse(duelInCup(after)?.view ?? after).data?.events
  if (!events) return 1
  // What a spell does has to be read.
  return events.length + (events.some(({ type }) => type === 'oneOff') ? 2 : 0)
}

/** A computer waits at least this long before it moves. After a move it waits until all could follow. */
export const PAUSE = 1200

/** A deck is shuffled, and everybody gets their cards. The phones wait for the real end themselves. */
export const DEAL_TIME = 4300

/** From the change of the table until somebody else may move: its motion, and a look at the result. */
export function timeToFollow(game: TableGame, before: unknown, after: unknown): number {
  const cues = TABLES[game].cues(before, after)
  if (cues.some(([sound]) => sound === 'shuffle')) return DEAL_TIME
  const last = Math.max(0, ...cues.map(([, beat]) => beat))
  return (last + 1) * BEATS[game] + 600 + 350 * Math.min(newsIn(game, before, after), 4)
}
