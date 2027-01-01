import { useEffect, useRef, useState } from 'react'

import { shownOf, timeToShow } from '#/games/follow'
import {
  serverMessageSchema,
  type ClientMessage,
  type ServerMessage,
  type Said,
  type TableState,
} from '#/games/table-protocol'
import { isAcross, isExactKill, isOver, TABLES } from '#/games/tables'
import type { Spot } from '#/games/ui/spotlight'

import { whenDealt, withCardMotion } from './motion'
import { getProfile } from './profile'

export interface TableConnection {
  state: TableState | null
  online: boolean
  /** The cards that somebody else plays, before their move takes effect. */
  spot: Spot | null
  /** Does not look at them any longer. Without it they stay until the next move arrives. */
  onSkip: () => void
  /** What the computer players said last. A new list each time. */
  said: Said[] | null
  /** The last refused move. */
  refusal: string | null
  /** Set when this phone cannot sit at the table at all. */
  closed: string | null
  send: (message: ClientMessage) => void
}

const HEARTBEAT = 20_000

/** Keeps one socket to the table open, also after the phone was locked. */
export function useTable(code: string, name: string): TableConnection {
  const [state, setState] = useState<TableState | null>(null)
  const [online, setOnline] = useState(false)
  const [said, setSaid] = useState<Said[] | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [closed, setClosed] = useState<string | null>(null)
  const socket = useRef<WebSocket | null>(null)
  const [spot, setSpot] = useState<Spot | null>(null)
  const skip = useRef(() => {})
  /** Nobody waits for the answer to their own move. */
  const acted = useRef(false)

  useEffect(() => {
    let done = false
    let failures = 0
    let answered = true
    let latest: TableState | null = null
    let retry: ReturnType<typeof setTimeout> | undefined
    let queue = Promise.resolve()
    /** The last move that has arrived, and what to do once there is a newer one. */
    let newest = 0
    let onNewer = () => {}

    /** The next move of somebody else waits until everybody has their cards. */
    async function show(message: Exclude<ServerMessage, { type: 'closed' | 'said' }>) {
      const own = acted.current
      if (!own) await whenDealt()
      if (done) return
      if (message.type === 'refused') {
        acted.current = false
        setRefusal(message.reason)
      } else {
        acted.current = false
        // What was said in the last game is not said again in the next one.
        if (!message.game) setSaid(null)
        const across =
          latest !== null && latest.rev !== message.rev && isAcross(latest.game, message.game)
        if (!across) setRefusal(null)
        // Coming to a running table is not a move.
        const moved = latest !== null && latest.rev !== message.rev && !across
        const old = moved ? latest?.game : null
        // "Play again" deals a new game over the one that has ended.
        const begins = moved && !!message.game && (!old || (isOver(old) && !isOver(message.game)))
        const seen = latest?.rev ?? 0
        latest = message
        // Whoever moved knows the cards, and after a lost connection more than one move may be missing.
        const shown =
          old &&
          !begins &&
          !own &&
          message.rev === seen + 1 &&
          document.visibilityState === 'visible'
            ? shownOf(message.gameId, old, message.game)
            : null
        if (shown) {
          withCardMotion(() => setSpot({ shown, before: old, after: message.game }))
          await new Promise<void>((resolve) => {
            skip.current = resolve
            // Nobody falls behind the others at the table.
            setTimeout(() => {
              if (newest > message.rev) resolve()
              else onNewer = resolve
            }, timeToShow(shown))
          })
          if (done) return
        }
        const change = () => {
          setSpot(null)
          setState(message)
        }
        // Only a move has cards to show. A friend's signal must not cut off a running animation.
        if (moved)
          withCardMotion(change, {
            beat: isExactKill(message.gameId, message.game) ? 'exact' : undefined,
            cues:
              old && message.game && !begins ? TABLES[message.gameId].cues(old, message.game) : [],
            deals: begins,
          })
        else change()
      }
    }

    function connect() {
      clearTimeout(retry)
      const url = new URL(`/api/tables/${code}/socket`, location.href)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      const ws = new WebSocket(url)
      socket.current = ws
      answered = true
      ws.addEventListener('open', () => {
        failures = 0
        const join: ClientMessage = { type: 'join', token: getProfile().token, name }
        ws.send(JSON.stringify(join))
      })
      ws.addEventListener('message', (event) => {
        if (socket.current !== ws) return
        answered = true
        if (event.data === 'pong') return
        const message = serverMessageSchema.safeParse(JSON.parse(String(event.data))).data
        if (message?.type === 'closed') {
          done = true
          setClosed(message.reason)
        } else if (message?.type === 'said')
          // Words hold up no move.
          void queue.then(whenDealt).then(() => !done && latest?.game && setSaid(message.said))
        else if (message) {
          // Also while cards wait for a tap.
          if (message.type === 'state') setOnline(true)
          if (message.type === 'state' && message.rev > newest) {
            newest = message.rev
            onNewer()
          }
          // One broken message must not stop the ones after it.
          queue = queue.then(() => show(message)).catch(reportError)
        }
      })
      ws.addEventListener('close', () => {
        if (socket.current !== ws) return
        setOnline(false)
        if (done) return
        failures += 1
        retry = setTimeout(connect, Math.min(8000, 400 * 2 ** failures))
      })
    }

    function reconnect() {
      const old = socket.current
      socket.current = null
      old?.close()
      setOnline(false)
      connect()
    }

    const heartbeat = setInterval(() => {
      if (done || socket.current?.readyState !== WebSocket.OPEN) return
      if (!answered) return reconnect()
      answered = false
      socket.current.send('ping')
    }, HEARTBEAT)

    // A socket that slept with the phone often looks open but is dead.
    const onWake = () => {
      if (!done && document.visibilityState === 'visible') reconnect()
    }
    document.addEventListener('visibilitychange', onWake)
    connect()

    return () => {
      done = true
      clearTimeout(retry)
      clearInterval(heartbeat)
      document.removeEventListener('visibilitychange', onWake)
      socket.current?.close()
    }
  }, [code, name])

  const send = (message: ClientMessage) => {
    if (socket.current?.readyState !== WebSocket.OPEN) return
    acted.current = message.type === 'move'
    socket.current.send(JSON.stringify(message))
  }
  return { state, spot, onSkip: () => skip.current(), online, said, refusal, closed, send }
}
