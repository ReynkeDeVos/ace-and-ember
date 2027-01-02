import type { TableGame } from './catalog'
import type { Shown } from './shown'
import { TABLES } from './tables'

/**
 * How much time people need to follow what somebody else does. The phone and the server both count
 * with it, so computers never play faster than a table can show.
 */

/** What to show of a move, if its cards would otherwise be small, or gone before they are seen. */
export const shownOf = (game: TableGame, before: unknown, after: unknown): Shown | null =>
  TABLES[game].shown(before, after)

/** From the first card that leaves the hand until the last one is read without hurry. A tap is faster. */
export const timeToShow = ({ cards }: Shown) => 3200 + 500 * Math.min(cards.length - 1, 4)

/** A deck is shuffled, and everybody gets their cards. The phones wait for the real end themselves. */
export const DEAL_TIME = 4300

/** From the change of the table until somebody else may move: its motion, and a look at the result. */
export function timeToFollow(game: TableGame, before: unknown, after: unknown): number {
  const { beat, cues: cuesOf, news } = TABLES[game]
  const cues = cuesOf(before, after)
  if (cues.some(([sound]) => sound === 'shuffle')) return DEAL_TIME
  const last = Math.max(0, ...cues.map(([, at]) => at))
  return (last + 1) * beat + 600 + 350 * Math.min(news(before, after), 4)
}
