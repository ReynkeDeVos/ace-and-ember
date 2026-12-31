import { DurableObject } from 'cloudflare:workers'
import { z } from 'zod'

import { newSeed } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import { regicideSchema } from '#/games/regicide'
import { clientMessageSchema, type ClientMessage, type ServerMessage } from '#/games/table-protocol'
import { TABLES } from '#/games/tables'

interface Seat {
  token: string
  name: string
}
interface Table {
  /** Counts the moves, so a move made from an old view is refused. */
  rev: number
  /**
   * By seat, the last count that changed something there. Where games run beside each other, a move
   * in one of them does not make a view of the other one old.
   */
  since?: number[]
  seats: Seat[]
  /** Tables from before there was a choice play Regicide. */
  gameId?: TableGame
  options?: object
  /** The state of the running game, in the form that its rules use. */
  game: object | null
}
const gameOf = (table: Table) => table.gameId ?? 'regicide'
const rulesOf = (table: Table) => TABLES[gameOf(table)]

const KEEP_FOR = 14 * 24 * 60 * 60 * 1000
const attachmentSchema = z.object({ token: z.string() })

/**
 * One table for any game of the house. The class kept its first name, because the tables are stored
 * under it. It sleeps between moves and wakes with its state from SQLite.
 */
export class RegicideTable extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  #load = () => this.ctx.storage.kv.get<Table>('table')

  #save(table: Table) {
    this.ctx.storage.kv.put('table', table)
    return this.ctx.storage.setAlarm(Date.now() + KEEP_FOR)
  }

  /** Reserves this table. Returns false when the code is already in use. */
  async open(gameId: TableGame): Promise<boolean> {
    if (this.#load()) return false
    await this.#save({
      rev: 0,
      seats: [],
      gameId,
      options: TABLES[gameId].options(null),
      game: null,
    })
    return true
  }

  override async alarm() {
    for (const ws of this.ctx.getWebSockets()) ws.close(1000, 'This table was closed.')
    await this.ctx.storage.deleteAll()
  }

  override fetch(): Response {
    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    if (!this.#load()) this.#turnAway(server, 'This table does not exist. Check the code.')
    return new Response(null, { status: 101, webSocket: client })
  }

  override async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    const table = this.#load()
    if (!table) return this.#turnAway(ws, 'This table does not exist. Check the code.')
    const message = parseMessage(data)
    if (!message) return
    if (message.type === 'join') return this.#join(ws, table, message)

    const seat = table.seats.findIndex((s) => s.token === tokenOf(ws))
    if (seat === -1) return
    const refusal = this.#handle(table, seat, message, ws)
    if (refusal) return send(ws, { type: 'refused', reason: refusal })
    await this.#save(table)
    this.#broadcast()
  }

  override webSocketClose(ws: WebSocket) {
    this.#broadcast(ws)
  }

  override webSocketError(ws: WebSocket) {
    this.#broadcast(ws)
  }

  async #join(ws: WebSocket, table: Table, { token, name }: ClientMessage & { type: 'join' }) {
    const seat = table.seats.find((s) => s.token === token)
    if (!seat && table.game)
      return this.#turnAway(ws, 'This table is in the middle of a game. Join when it is over.')
    if (!seat && table.seats.length >= Math.max(...rulesOf(table).seats))
      return this.#turnAway(ws, 'All seats at this table are taken.')
    if (seat) seat.name = name
    else table.seats.push({ token, name })
    ws.serializeAttachment({ token })
    await this.#save(table)
    this.#broadcast()
  }

  /** Changes the table, or returns why the message was refused. */
  #handle(
    table: Table,
    seat: number,
    message: Exclude<ClientMessage, { type: 'join' }>,
    ws: WebSocket,
  ): string | null {
    const { game } = table
    const rules = rulesOf(table)
    const running = game !== null && rules.turnOf(game) !== null
    switch (message.type) {
      case 'setup':
        if (game) return 'End the game before you change it.'
        table.gameId = message.game
        table.options = TABLES[message.game].sharedOptions(message.options)
        return null
      case 'leave':
        if (game) return 'End the game before you leave the table.'
        table.seats.splice(seat, 1)
        ws.serializeAttachment(null)
        return null
      case 'start': {
        if (running) return 'A game is running.'
        // Someone who left without a word would block every turn.
        const online = this.#online()
        const [first, ...others] = table.seats.filter((s) => online.has(s.token))
        const count = others.length + 1
        if (!first || !rules.seats.includes(count))
          return `This game is for ${numbers(rules.seats)} players.`
        // After a game the next player in line begins.
        table.seats = game ? [...others, first] : [first, ...others]
        table.game = rules.create(newSeed(), count, table.options)
        table.rev += 1
        delete table.since
        return null
      }
      case 'finish':
        if (message.after && running) return 'The next game has already started.'
        table.game = null
        table.rev += 1
        delete table.since
        return null
      case 'signal': {
        const regicide = gameOf(table) === 'regicide' ? regicideSchema.safeParse(game).data : null
        if (regicide?.phase !== 'chooseNext' || regicide.turn === seat)
          return 'You can only do that after a Jester.'
        regicide.signals[seat] = message.signal
        table.game = regicide
        return null
      }
      case 'move': {
        if (!game) return 'No game is running.'
        const since = table.seats.map((_, i) => table.since?.[i] ?? table.rev)
        if (message.rev < since[seat]! || message.rev > table.rev)
          return 'The table changed. Look again and choose.'
        const result = rules.play(game, seat, message.action)
        if (!result.ok) return result.reason
        table.game = result.state
        table.rev += 1
        table.since = since.map((old, i) =>
          i === seat || rules.sharesTable(result.state, seat, i) ? table.rev : old,
        )
        return null
      }
    }
  }

  #online(except?: WebSocket) {
    const sockets = this.ctx.getWebSockets().filter((ws) => ws !== except)
    return new Set(sockets.map(tokenOf).filter((token) => token !== null))
  }

  #broadcast(except?: WebSocket) {
    const table = this.#load()
    if (!table) return
    const rules = rulesOf(table)
    const online = this.#online(except)
    const seats = table.seats.map((s) => ({ name: s.name, online: online.has(s.token) }))
    for (const ws of this.ctx.getWebSockets()) {
      const me = table.seats.findIndex((s) => s.token === tokenOf(ws))
      if (ws === except || me === -1) continue
      const { game } = table
      send(ws, {
        type: 'state',
        rev: table.rev,
        me,
        seats,
        gameId: gameOf(table),
        options: { ...rules.options(table.options) },
        game: game && rules.viewFor(game, me),
        moves: game ? rules.movesFor(game, me) : [],
      })
    }
  }

  #turnAway(ws: WebSocket, reason: string) {
    send(ws, { type: 'closed', reason })
    ws.close(1000, 'turned away')
  }
}

function parseMessage(data: string | ArrayBuffer): ClientMessage | null {
  if (typeof data !== 'string' || data.length > 2000) return null
  try {
    return clientMessageSchema.safeParse(JSON.parse(data)).data ?? null
  } catch {
    return null
  }
}

const numbers = (seats: readonly number[]) =>
  seats.length === 1 ? String(seats[0]) : `${seats.slice(0, -1).join(', ')} or ${seats.at(-1)}`

const tokenOf = (ws: WebSocket) =>
  attachmentSchema.safeParse(ws.deserializeAttachment()).data?.token ?? null

function send(ws: WebSocket, message: ServerMessage) {
  try {
    ws.send(JSON.stringify(message))
  } catch {
    // The socket is closing. Its phone reconnects and asks again.
  }
}
