import type { TableGame } from '#/games/catalog'
import { shownOf, timeToShow } from '#/games/follow'
import type { Said, ServerMessage, TableState } from '#/games/table-protocol'
import { isAcross, isExactKill, isOver, TABLES } from '#/games/tables'
import type { Spot } from '#/games/ui/spotlight'

import type { withCardMotion } from './motion'

/** What a phone shows of its table. */
export interface Seen {
  state: TableState | null
  /** The game of the table, while this phone still has to enter its password. */
  locked: TableGame | null
  online: boolean
  /** The cards that somebody else plays, before their move takes effect. */
  spot: Spot | null
  /** What the computer players said last. A new list each time. */
  said: Said[] | null
  /** The last refused move. */
  refusal: string | null
}
type Show = { [Part in keyof Seen]: (value: Seen[Part]) => void }

/** What the browser gives. A test brings its own. */
export interface Page {
  now: () => number
  wait: (time: number) => Promise<void>
  isVisible: () => boolean
  whenDealt: () => Promise<void>
  withCardMotion: typeof withCardMotion
  reportError: (error: unknown) => void
}

/** Decides when a phone shows each move, card and word that comes from its table. */
export function createShowing(
  show: Show,
  page: Page,
  /** Whether this phone has just moved. Nobody waits for the answer to their own move. */
  acted: { current: boolean },
) {
  let latest: TableState | null = null
  let queue = Promise.resolve()
  /** Counts the sockets. What came through an earlier one is not shown any more. */
  let visit = 0
  /** Somebody ended the game here, and what was still to be shown of it is dropped. */
  let ended = 0
  /** Counts the games, so words from one never come up in the next. */
  let round = 0
  let over = false
  /** Ends the time that a move is given. */
  let hurry: (() => void) | null = null
  /** The same, while its cards are shown. */
  let skip: (() => void) | null = null
  const pause = (time: number) =>
    new Promise<void>((resolve) => {
      hurry = resolve
      void page.wait(time).then(resolve)
    })

  /** The next move of somebody else waits until everybody has their cards. */
  async function present(
    message: Exclude<ServerMessage, { type: 'closed' | 'said' }>,
    came: number,
    isStale: () => boolean,
  ) {
    const own = acted.current
    if (!own) await page.whenDealt()
    if (isStale()) return
    if (message.type === 'refused') {
      acted.current = false
      return show.refusal(message.reason)
    }
    if (message.type === 'locked') {
      latest = null
      show.state(null)
      return show.locked(message.gameId)
    }
    acted.current = false
    show.locked(null)
    show.online(true)
    // What was said in the last game is not said again in the next one.
    if (!message.game) show.said(null)
    const across =
      latest !== null && latest.rev !== message.rev && isAcross(latest.game, message.game)
    const early = came + message.wait - page.now()
    if (!across && early > 0 && page.isVisible()) await pause(early)
    if (isStale()) return
    if (!across) show.refusal(null)
    // Coming to a running table is not a move.
    const moved = latest !== null && latest.rev !== message.rev && !across
    const old = moved ? latest?.game : null
    // "Play again" deals a new game over the one that has ended.
    const begins = moved && !!message.game && (!old || (isOver(old) && !isOver(message.game)))
    const seen = latest?.rev ?? 0
    latest = message
    // Whoever moved knows the cards, and after a lost connection more than one move may be missing.
    const shown =
      old && !begins && !own && message.rev === seen + 1 && page.isVisible()
        ? shownOf(message.gameId, old, message.game)
        : null
    if (shown) {
      page.withCardMotion(() => show.spot({ shown, before: old, after: message.game }))
      const looked = pause(timeToShow(shown))
      skip = hurry
      await looked
      if (isStale()) return show.spot(null)
    }
    const change = () => {
      show.spot(null)
      show.state(message)
    }
    // Only a move has cards to show. A friend's signal must not cut off a running animation.
    if (moved)
      page.withCardMotion(change, {
        beat: isExactKill(message.gameId, old, message.game) ? 'exact' : undefined,
        cues: old && message.game && !begins ? TABLES[message.gameId].cues(old, message.game) : [],
        deals: begins,
      })
    else change()
  }

  /** Each message waits for its turn. Words hold up no move. */
  function take(message: Exclude<ServerMessage, { type: 'closed' }>) {
    const came = page.now()
    const socket = visit
    if (message.type === 'said') {
      const spokenIn = round
      void Promise.all([queue, page.wait(message.wait)])
        .then(() => page.whenDealt())
        .then(
          () =>
            socket === visit &&
            spokenIn === round &&
            latest?.game &&
            !isOver(latest.game) &&
            show.said(message.said),
        )
      return
    }
    if (message.type === 'state') {
      if (!message.game) {
        ended = message.rev
        hurry?.()
      }
      const overNow = !!message.game && isOver(message.game)
      if (!message.game || (over && !overNow)) round += 1
      over = overNow
    }
    const isStale = () => socket !== visit || (message.type === 'state' && message.rev < ended)
    // One broken message must not stop the ones after it.
    queue = queue.then(() => present(message, came, isStale)).catch(page.reportError)
  }
  /** Drops what is still to be shown. A new socket brings the whole table at once. */
  function drop() {
    visit += 1
    hurry?.()
  }
  return {
    take,
    drop,
    /** Does not look at the cards any longer. */
    skip: () => skip?.(),
  }
}
