import { useEffect, useRef, useState } from 'react'

import { noTablesToday, serverMessageSchema, type ClientMessage } from '#/games/table-protocol'

import { lock, useUnlocked } from './lock'
import { whenDealt, withCardMotion } from './motion'
import { getProfile } from './profile'
import { createShowing, type Page, type Seen } from './table-showing'

export interface TableConnection extends Seen {
  /** Does not look at the cards of somebody else any longer. */
  onSkip: () => void
  /** Set when this phone cannot sit at the table at all. */
  closed: string | null
  send: (message: ClientMessage) => void
}

const HEARTBEAT = 20_000
const PAGE: Page = {
  now: () => performance.now(),
  wait: (time) => new Promise((resolve) => setTimeout(resolve, time)),
  isVisible: () => document.visibilityState === 'visible',
  whenDealt,
  withCardMotion,
  reportError: (error) => reportError(error),
}

/** Keeps one socket to the table open, also after the phone was locked. */
export function useTable(code: string, name: string): TableConnection {
  const [state, setState] = useState<Seen['state']>(null)
  const [locked, setLocked] = useState<Seen['locked']>(null)
  /** The server looks at the password only when a socket opens, so a right one needs a new socket. */
  const unlocked = useUnlocked()
  const [online, setOnline] = useState(false)
  const [said, setSaid] = useState<Seen['said']>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [closed, setClosed] = useState<string | null>(null)
  const socket = useRef<WebSocket | null>(null)
  const [spot, setSpot] = useState<Seen['spot']>(null)
  const skip = useRef(() => {})
  const acted = useRef(false)

  useEffect(() => {
    let done = false
    let failures = 0
    let answered = true
    let retry: ReturnType<typeof setTimeout> | undefined
    const showing = createShowing(
      {
        state: setState,
        locked(game) {
          setLocked(game)
          if (game) lock()
        },
        online: setOnline,
        spot: setSpot,
        said: setSaid,
        refusal: setRefusal,
      },
      PAGE,
      acted,
    )
    skip.current = showing.skip

    function connect() {
      clearTimeout(retry)
      const url = new URL(`/api/tables/${code}/socket`, location.href)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      const ws = new WebSocket(url)
      socket.current = ws
      // What the old socket still had to show is dropped.
      showing.drop()
      answered = true
      ws.addEventListener('open', () => {
        failures = 0
        const join: ClientMessage = { type: 'join', token: getProfile().token, name }
        ws.send(JSON.stringify(join))
      })
      ws.addEventListener('message', (event) => {
        if (done || socket.current !== ws) return
        answered = true
        if (event.data === 'pong') return
        const message = serverMessageSchema.safeParse(JSON.parse(String(event.data))).data
        if (message?.type === 'closed') close(message.reason)
        else if (message) showing.take(message)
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
      clearTimeout(retry)
      close(noTablesToday())
    }

    function close(reason: string) {
      done = true
      showing.drop()
      setClosed(reason)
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
      showing.drop()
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
