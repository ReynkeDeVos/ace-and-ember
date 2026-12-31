import { useEffect, useRef, useState } from 'react'

import {
  serverMessageSchema,
  type ClientMessage,
  type ServerMessage,
  type Said,
  type TableState,
} from '#/games/table-protocol'
import { isAcross, isExactKill, isOver, TABLES } from '#/games/tables'

import { whenDealt, withCardMotion } from './motion'
import { getProfile } from './profile'

export interface TableConnection {
  state: TableState | null
  online: boolean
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
  /** Nobody waits for the answer to their own move. */
  const acted = useRef(false)

  useEffect(() => {
    let done = false
    let failures = 0
    let answered = true
    let latest: TableState | null = null
    let retry: ReturnType<typeof setTimeout> | undefined
    let queue = Promise.resolve()

    /** The next move of somebody else waits until everybody has their cards. */
    async function show(message: Exclude<ServerMessage, { type: 'closed' | 'said' }>) {
      if (!acted.current) await whenDealt()
      if (done) return
      if (message.type === 'refused') {
        acted.current = false
        setRefusal(message.reason)
      } else {
        acted.current = false
        setOnline(true)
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
        latest = message
        // Only a move has cards to show. A friend's signal must not cut off a running animation.
        if (moved)
          withCardMotion(() => setState(message), {
            beat: isExactKill(message.gameId, message.game) ? 'exact' : undefined,
            cues:
              old && message.game && !begins ? TABLES[message.gameId].cues(old, message.game) : [],
            deals: begins,
          })
        else setState(message)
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
          void whenDealt().then(() => !done && latest?.game && setSaid(message.said))
        else if (message)
          // One broken message must not stop the ones after it.
          queue = queue.then(() => show(message)).catch(reportError)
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
  return { state, online, said, refusal, closed, send }
}
