import { useEffect, useRef, useState } from 'react'

import type { TableGame } from '#/games/catalog'
import { shownOf, timeToShow } from '#/games/follow'
import {
  noTablesToday,
  serverMessageSchema,
  type ClientMessage,
  type ServerMessage,
  type Said,
  type TableState,
} from '#/games/table-protocol'
import { isAcross, isExactKill, isOver, TABLES } from '#/games/tables'
import type { Spot } from '#/games/ui/spotlight'

import { lock, useUnlocked } from './lock'
import { whenDealt, withCardMotion } from './motion'
import { getProfile } from './profile'

export interface TableConnection {
  state: TableState | null
  /** The game of the table, while this phone still has to enter its password. */
  locked: TableGame | null
  online: boolean
  /** The cards that somebody else plays, before their move takes effect. */
  spot: Spot | null
  /** Does not look at them any longer. */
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
  const [locked, setLocked] = useState<TableGame | null>(null)
  /** The server looks at the password only when a socket opens, so a right one needs a new socket. */
  const unlocked = useUnlocked()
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
    /** Somebody ended the game here, and what was still to be shown of it is dropped. */
    let ended = 0
    /** Counts the games, so words from one never come up in the next. */
    let round = 0
    let over = false
    /** Ends the time that a move is given. */
    let hurry = () => {}
    const pause = (time: number) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, time)
        hurry = () => {
          clearTimeout(timer)
          resolve()
        }
      })

    /** The next move of somebody else waits until everybody has their cards. */
    async function show(
      message: Exclude<ServerMessage, { type: 'closed' | 'said' }>,
      ws: WebSocket,
      came: number,
    ) {
      // After the phone was locked there is a new socket, and it brings the whole table at once.
      const isStale = () =>
        done || socket.current !== ws || (message.type === 'state' && message.rev < ended)
      const own = acted.current
      if (!own) await whenDealt()
      if (isStale()) return
      if (message.type === 'refused') {
        acted.current = false
        setRefusal(message.reason)
      } else if (message.type === 'locked') {
        latest = null
        setState(null)
        setLocked(message.gameId)
        lock()
      } else {
        acted.current = false
        setLocked(null)
        setOnline(true)
        // What was said in the last game is not said again in the next one.
        if (!message.game) setSaid(null)
        const across =
          latest !== null && latest.rev !== message.rev && isAcross(latest.game, message.game)
        const early = came + message.wait - performance.now()
        if (!across && early > 0 && document.visibilityState === 'visible') {
          await pause(early)
        }
        if (isStale()) return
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
          const looked = pause(timeToShow(shown))
          skip.current = hurry
          await looked
          if (isStale()) return setSpot(null)
        }
        const change = () => {
          setSpot(null)
          setState(message)
        }
        // Only a move has cards to show. A friend's signal must not cut off a running animation.
        if (moved)
          withCardMotion(change, {
            beat: isExactKill(message.gameId, old, message.game) ? 'exact' : undefined,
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
      // What the old socket still had to show is dropped.
      hurry()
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
        const came = performance.now()
        if (message?.type === 'closed') {
          done = true
          setClosed(message.reason)
        } else if (message?.type === 'said') {
          const spokenIn = round
          // Words hold up no move.
          void Promise.all([queue, new Promise((resolve) => setTimeout(resolve, message.wait))])
            .then(whenDealt)
            .then(
              () =>
                !done &&
                socket.current === ws &&
                spokenIn === round &&
                latest?.game &&
                !isOver(latest.game) &&
                setSaid(message.said),
            )
        } else if (message) {
          if (message.type === 'state') {
            if (!message.game) {
              ended = message.rev
              hurry()
            }
            const overNow = !!message.game && isOver(message.game)
            if (!message.game || (over && !overNow)) round += 1
            over = overNow
          }
          // One broken message must not stop the ones after it.
          queue = queue.then(() => show(message, ws, came)).catch(reportError)
        }
      })
      ws.addEventListener('close', () => {
        if (socket.current !== ws) return
        setOnline(false)
        if (done) return
        failures += 1
        // A socket does not say why it was refused. A plain request does.
        if (failures === 3) void askWhy()
        retry = setTimeout(connect, Math.min(8000, 400 * 2 ** failures))
      })
    }

    async function askWhy() {
      const response = await fetch('/api/tables').catch(() => null)
      if (response?.status !== 429 || done) return
      done = true
      clearTimeout(retry)
      setClosed(noTablesToday())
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
    // A right password opens a new socket.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [code, name, unlocked])

  const send = (message: ClientMessage) => {
    if (socket.current?.readyState !== WebSocket.OPEN) return
    acted.current = message.type === 'move'
    socket.current.send(JSON.stringify(message))
  }
  return { state, locked, spot, onSkip: () => skip.current(), online, said, refusal, closed, send }
}
