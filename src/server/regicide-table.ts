import { DurableObject } from 'cloudflare:workers'
import { z } from 'zod'

import { newSeed } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import { regicideSchema } from '#/games/regicide'
import { clientMessageSchema, type ClientMessage, type ServerMessage } from '#/games/table-protocol'
import { TABLES } from '#/games/tables'
import { LANGUAGES, languageOf, t } from '#/lib/language'

import { speaking } from './language'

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
const attachmentSchema = z.object({
  /** Null until this phone has joined. */
  token: z.string().nullable(),
  language: z.enum(LANGUAGES).catch('en'),
})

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

  override fetch(request: Request): Response {
    const language = languageOf(request.headers)
    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    attach(server, { token: null, language })
    if (!this.#load())
      speaking(language, () =>
        this.#turnAway(
          server,
          t(
            'This table does not exist. Check the code.',
            'Diesen Tisch gibt es nicht. Prüfe den Code.',
          ),
        ),
      )
    return new Response(null, { status: 101, webSocket: client })
  }

  override webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    return speaking(attachmentOf(ws).language, () => this.#receive(ws, data))
  }

  async #receive(ws: WebSocket, data: string | ArrayBuffer) {
    const table = this.#load()
    if (!table)
      return this.#turnAway(
        ws,
        t(
          'This table does not exist. Check the code.',
          'Diesen Tisch gibt es nicht. Prüfe den Code.',
        ),
      )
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
      return this.#turnAway(
        ws,
        t(
          'This table is in the middle of a game. Join when it is over.',
          'An diesem Tisch läuft gerade ein Spiel. Komm dazu, wenn es vorbei ist.',
        ),
      )
    if (!seat && table.seats.length >= Math.max(...rulesOf(table).seats))
      return this.#turnAway(
        ws,
        t('All seats at this table are taken.', 'Alle Plätze an diesem Tisch sind besetzt.'),
      )
    if (seat) seat.name = name
    else table.seats.push({ token, name })
    attach(ws, { token })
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
        if (game)
          return t('End the game before you change it.', 'Beende das Spiel, bevor du es änderst.')
        table.gameId = message.game
        table.options = TABLES[message.game].sharedOptions(message.options)
        return null
      case 'leave':
        if (game)
          return t(
            'End the game before you leave the table.',
            'Beende das Spiel, bevor du den Tisch verlässt.',
          )
        table.seats.splice(seat, 1)
        attach(ws, { token: null })
        return null
      case 'start': {
        if (running) return t('A game is running.', 'Es läuft schon ein Spiel.')
        // Someone who left without a word would block every turn.
        const online = this.#online()
        const [first, ...others] = table.seats.filter((s) => online.has(s.token))
        const count = others.length + 1
        if (!first || !rules.seats.includes(count))
          return t(
            `This game is for ${numbers(rules.seats)} players.`,
            `Dieses Spiel ist für ${numbers(rules.seats)} Spieler.`,
          )
        // After a game the next player in line begins.
        table.seats = game ? [...others, first] : [first, ...others]
        table.game = rules.create(newSeed(), count, table.options)
        table.rev += 1
        delete table.since
        return null
      }
      case 'finish':
        if (message.after && running)
          return t('The next game has already started.', 'Das nächste Spiel hat schon begonnen.')
        table.game = null
        table.rev += 1
        delete table.since
        return null
      case 'signal': {
        const regicide = gameOf(table) === 'regicide' ? regicideSchema.safeParse(game).data : null
        if (regicide?.phase !== 'chooseNext' || regicide.turn === seat)
          return t('You can only do that after a Jester.', 'Das geht nur nach einem Narren.')
        regicide.signals[seat] = message.signal
        table.game = regicide
        return null
      }
      case 'move': {
        if (!game) return t('No game is running.', 'Es läuft kein Spiel.')
        const since = table.seats.map((_, i) => table.since?.[i] ?? table.rev)
        if (message.rev < since[seat]! || message.rev > table.rev)
          return t(
            'The table changed. Look again and choose.',
            'Am Tisch hat sich etwas geändert. Schau noch einmal hin und wähle neu.',
          )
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
  seats.length === 1
    ? String(seats[0])
    : t(
        `${seats.slice(0, -1).join(', ')} or ${seats.at(-1)}`,
        `${seats.slice(0, -1).join(', ')} oder ${seats.at(-1)}`,
      )

type Attachment = z.infer<typeof attachmentSchema>
const attachmentOf = (ws: WebSocket): Attachment =>
  attachmentSchema.safeParse(ws.deserializeAttachment()).data ?? { token: null, language: 'en' }
const attach = (ws: WebSocket, change: Partial<Attachment>) =>
  ws.serializeAttachment({ ...attachmentOf(ws), ...change })
const tokenOf = (ws: WebSocket) => attachmentOf(ws).token

function send(ws: WebSocket, message: ServerMessage) {
  try {
    ws.send(JSON.stringify(message))
  } catch {
    // The socket is closing. Its phone reconnects and asks again.
  }
}
