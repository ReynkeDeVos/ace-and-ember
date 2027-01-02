import { DurableObject } from 'cloudflare:workers'
import { z } from 'zod'

import {
  levelOf,
  NAMES,
  nextComputer,
  tableTalk,
  TIME_TO_ANSWER,
  timeToChoose,
} from '#/bots/company'
import type { Level } from '#/bots/levels'
import { choosingNext, heedSignals, withSignals } from '#/bots/signals'
import { think } from '#/bots/think'
import { newSeed } from '#/games/cards'
import { isLocked, type TableGame } from '#/games/catalog'
import { chooseRemark, greetings, SIGNALS, type Remark, type Talked } from '#/games/chatter'
import { DEAL_TIME, shownOf, timeToFollow, timeToShow } from '#/games/follow'
import { regicideSchema } from '#/games/regicide'
import {
  clientMessageSchema,
  noTablesToday,
  type ClientMessage,
  type ServerMessage,
} from '#/games/table-protocol'
import { isAcross, TABLES } from '#/games/tables'
import { LANGUAGES, languageOf, t, type Language } from '#/lib/language'

import { speaking } from './language'
import { isUnlocked } from './lock'
import { isUsedUp } from './used-up'

interface Seat {
  /** Known to one phone only. Nobody knows that of a computer player. */
  token: string
  name: string
  computer?: boolean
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
  /** How well the computer players play. */
  level?: Level
  talked?: Talked
  /** Since when a computer waits to choose who goes next. Each answer leaves it as it is. */
  asking?: number
  /** When the table is cleared away, unless something happens at it. */
  until?: number
}
interface Words {
  seat: number
  /** When everybody hears it. */
  at: number
  text: Record<Language, string>
}
const gameOf = (table: Table) => table.gameId ?? 'regicide'
const rulesOf = (table: Table) => TABLES[gameOf(table)]

const isComputerAt = (table: Table) => (seat: number) => table.seats[seat]?.computer ?? false
const computerTurn = (table: Table) =>
  table.game && nextComputer(gameOf(table), table.game, table.seats.length, isComputerAt(table))

const DAY = 24 * 60 * 60 * 1000
const KEEP_FOR = 14 * DAY
/** A computer waits at least this long before it moves. After a move it waits until all could follow. */
const PAUSE = 1200
/** Moves in games between computers after each move of a person, so both games take about as long. */
const MOST_BESIDE = 2
/** Tables that a computer plays through in its head. The clock of a Worker stands still meanwhile. */
const MOST_ROUNDS = 800
const attachmentSchema = z.object({
  /** Null until this phone has joined. */
  token: z.string().nullable(),
  language: z.enum(LANGUAGES).catch('en'),
  /** Whether this phone knows the password of the locked game. */
  unlocked: z.boolean().catch(false),
})

/**
 * One table for any game of the house. The class kept its first name, because the tables are stored
 * under it. It sleeps between moves and wakes with its state from SQLite. What it writes is what
 * limits how many tables there can be for free, so a move writes one row, and all moves of the
 * computers after it write one more.
 */
export class RegicideTable extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  /** What the computers say with the next broadcast. */
  #words: Words[] = []

  /** Until then the people follow the last move at their table. Somebody who comes back changes nothing. */
  #followed = 0

  #load = () => this.ctx.storage.kv.get<Table>('table')

  /** The alarm wakes the table for a computer that has to wait, or else to clear it away. */
  async #save(table: Table) {
    const now = Date.now()
    // Once a day is enough, because each new time costs a row.
    if (!table.until || table.until < now + KEEP_FOR - DAY) table.until = now + KEEP_FOR
    const wait = this.#waitOf(table)
    if (wait === TIME_TO_ANSWER) table.asking ??= Math.max(now, this.#followed)
    else delete table.asking
    this.ctx.storage.kv.put('table', table)
    const at = Math.min(table.until, wait === null ? Infinity : (table.asking ?? now) + wait)
    if ((await this.ctx.storage.getAlarm()) !== at) await this.ctx.storage.setAlarm(at)
  }

  /** How long the next computer has to wait for people. Null when it can move at once. */
  #waitOf(table: Table): number | null {
    const next = computerTurn(table)
    if (!table.game || !next) return null
    const [game, isComputer] = [gameOf(table), isComputerAt(table)]
    const choice = timeToChoose(game, table.game, table.seats.length, isComputer)
    if (choice !== null) return choice
    // Where a person may move as well, a computer that is ahead of their phone would spoil their move.
    const { turnsOf, sharesTable } = TABLES[game]
    const both = turnsOf(table.game).some(
      (seat) => !isComputer(seat) && sharesTable(table.game, seat, next.seat),
    )
    return both ? Math.max(PAUSE, this.#followed - Date.now()) : null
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
    const table = this.#load()
    if (table?.until && Date.now() < table.until)
      return computerTurn(table)
        ? this.#moveComputers(true).catch(this.#pause)
        : this.ctx.storage.setAlarm(table.until)
    for (const ws of this.ctx.getWebSockets()) ws.close(1000, 'This table was closed.')
    await this.ctx.storage.deleteAll()
  }

  /**
   * Moves for the computers until a person has to decide. The phones get every move by itself and
   * when to show it, so everybody sees it and hears the words to it at the same time. `due` is for
   * the one that has waited long enough.
   */
  async #moveComputers(due = false) {
    const table = this.#load()
    if (!table) return
    const isComputer = isComputerAt(table)
    const moves: { table: Table; words: Words[]; at: number }[] = []
    let aside = 0
    for (let next = computerTurn(table); table.game && next;) {
      if (!due && this.#waitOf(table) !== null) break
      due = false
      const game = gameOf(table)
      const level = levelOf(game, table.level ?? 'easy', next.beside)
      const thought = think(game, table.game, level, {
        seat: next.seat,
        most: level === 'strong' ? MOST_ROUNDS : undefined,
      })
      const action = heedSignals(game, table.game, thought, isComputer)
      const at = Math.max(this.#followed, Date.now())
      const refusal = this.#play(table, next.seat, action, at)
      // The alarm rings again after an error, and the next thought is another one.
      if (refusal) throw new Error(`${game}: ${refusal} ${JSON.stringify(action)}`)
      if (next.beside) aside += 1
      const enough =
        aside >= MOST_BESIDE &&
        rulesOf(table)
          .turnsOf(table.game)
          .some((seat) => !isComputer(seat))
      const { beside } = next
      next = enough ? null : computerTurn(table)
      // Nobody watches a game between computers, so only the last move there is sent.
      if (!beside || !next?.beside)
        moves.push({ table: { ...table }, words: this.#words.splice(0), at })
    }
    if (moves.length === 0) return
    await this.#save(table)
    for (const move of moves) this.#broadcast(move)
  }

  override async fetch(request: Request): Promise<Response> {
    const language = languageOf(request.headers)
    const unlocked = await isUnlocked(request)
    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    attach(server, { token: null, language, unlocked })
    if (!this.#load()) speaking(language, () => this.#turnAway(server, noTable()))
    return new Response(null, { status: 101, webSocket: client })
  }

  override webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    return speaking(attachmentOf(ws).language, () => this.#receive(ws, data)).catch(this.#pause)
  }

  /** Nobody can go on today, so nobody is left waiting. The table is still there tomorrow. */
  #pause = (error: unknown) => {
    if (!isUsedUp(error)) throw error
    for (const ws of this.ctx.getWebSockets())
      speaking(attachmentOf(ws).language, () => this.#turnAway(ws, noTablesToday()))
  }

  async #receive(ws: WebSocket, data: string | ArrayBuffer) {
    const table = this.#load()
    if (!table) return this.#turnAway(ws, noTable())
    const message = parseMessage(data)
    if (!message) return
    if (isShut(table, ws)) return send(ws, { type: 'locked', gameId: gameOf(table) })
    if (message.type === 'join') return this.#join(ws, table, message)

    const seat = table.seats.findIndex((s) => s.token === tokenOf(ws))
    if (seat === -1) return
    const refusal = this.#handle(table, seat, message, ws)
    if (refusal) return send(ws, { type: 'refused', reason: refusal })
    await this.#save(table)
    this.#broadcast()
    await this.#letComputersMove()
  }

  async #letComputersMove() {
    const table = this.#load()
    if (!table || !computerTurn(table) || this.#waitOf(table) !== null) return
    try {
      // The phones see what the person did before the computers start to think.
      await this.ctx.storage.sync()
      await scheduler.wait(0)
      await this.#moveComputers()
    } catch (error) {
      if (isUsedUp(error)) throw error
      console.error(error)
      await this.ctx.storage.setAlarm(Date.now() + PAUSE)
    }
  }

  override webSocketClose(ws: WebSocket) {
    this.#broadcast({ except: ws })
  }

  override webSocketError(ws: WebSocket) {
    this.#broadcast({ except: ws })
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
    // A person is always welcome in the place of a computer.
    const full = table.seats.length >= Math.max(...rulesOf(table).seats)
    const place = full ? table.seats.findLastIndex(({ computer }) => computer) : table.seats.length
    if (!seat && place === -1)
      return this.#turnAway(
        ws,
        t('All seats at this table are taken.', 'Alle Plätze an diesem Tisch sind besetzt.'),
      )
    if (seat) seat.name = name
    else table.seats[place] = { token, name }
    // Two seats with one name could not be told apart, so a computer takes another one.
    const namesake = table.seats.find((s) => s.computer && s.name === name)
    if (namesake) namesake.name = freeName(table)
    attach(ws, { token })
    await this.#save(table)
    this.#broadcast()
    // If the table was interrupted before a computer could move, it goes on here.
    await this.#letComputersMove()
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
        if (isLocked(message.game) && !attachmentOf(ws).unlocked)
          return t(
            'This game needs a password. Enter it on the start page under “Play”.',
            'Dieses Spiel braucht ein Passwort. Gib es auf der Startseite unter „Spielen“ ein.',
          )
        // Whoever waits at the password has no seat. Their phone opens a new socket and sits down.
        if (isLocked(gameOf(table)) && !isLocked(message.game))
          for (const other of this.ctx.getWebSockets())
            if (!table.seats.some((s) => s.token === tokenOf(other)))
              other.close(1000, 'This game is open.')
        table.gameId = message.game
        table.options = TABLES[message.game].sharedOptions(message.options)
        seatComputers(table, table.seats.filter(({ computer }) => computer).length)
        return null
      case 'computers':
        if (game)
          return t('End the game before you change it.', 'Beende das Spiel, bevor du es änderst.')
        table.level = message.level
        seatComputers(table, message.count)
        return null
      case 'leave':
        if (game)
          return t(
            'End the game before you leave the table.',
            'Beende das Spiel, bevor du den Tisch verlässt.',
          )
        // Another window of the same player would wait at a table that no longer knows it.
        for (const other of this.ctx.getWebSockets())
          if (other !== ws && tokenOf(other) === tokenOf(ws)) {
            const { language } = attachmentOf(other)
            attach(other, { token: null, language })
            speaking(language, () =>
              this.#turnAway(
                other,
                t(
                  'You left this table in another window.',
                  'Du hast diesen Tisch in einem anderen Fenster verlassen.',
                ),
              ),
            )
          }
        table.seats.splice(seat, 1)
        attach(ws, { token: null })
        return null
      case 'start': {
        if (running) return t('A game is running.', 'Es läuft schon ein Spiel.')
        // After a game the next player in line begins.
        const line = game ? [...table.seats.slice(1), ...table.seats.slice(0, 1)] : table.seats
        // Someone who left without a word would block every turn.
        const online = this.#online(table)
        const seats = line.filter((s) => s.computer || online.has(s.token))
        if (!rules.seats.includes(seats.length))
          return t(
            `This game is for ${numbers(rules.seats)} players.`,
            `Dieses Spiel ist für ${numbers(rules.seats)} Spieler.`,
          )
        table.seats = seats
        table.game = rules.create(newSeed(), seats.length, table.options)
        table.rev += 1
        delete table.since
        // In 52 Duels the heroes are chosen before anybody gets a card.
        this.#followed = Date.now() + (table.gameId === 'duels' ? 0 : DEAL_TIME)
        this.#greet(table)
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
        if (message.rev < (table.since?.[seat] ?? table.rev) || message.rev > table.rev)
          return t(
            'The table changed. Look again and choose.',
            'Am Tisch hat sich etwas geändert. Schau noch einmal hin und wähle neu.',
          )
        return this.#play(table, seat, message.action)
      }
    }
  }

  /** Plays a move, or returns why it is not possible. `at` is when people see it. */
  #play(table: Table, seat: number, action: unknown, at = Date.now()): string | null {
    const rules = rulesOf(table)
    const since = table.seats.map((_, i) => table.since?.[i] ?? table.rev)
    const before = table.game
    const result = rules.play(before, seat, action)
    if (!result.ok) return result.reason
    table.game = withSignals(gameOf(table), result.state, isComputerAt(table))
    if (before) {
      this.#comment(table, [before, table.game], seat, at)
      this.#followed = Math.max(
        this.#followed,
        at + timeFor(table, [before, table.game], timeToTakeIn),
      )
    }
    table.rev += 1
    table.since = since.map((old, i) =>
      i === seat || rules.sharesTable(result.state, seat, i) ? table.rev : old,
    )
    return null
  }

  /** Now and then a computer says hello. */
  #greet(table: Table) {
    const seat = table.seats.findIndex(({ computer }) => computer)
    if (seat === -1 || Math.random() < 0.4) return
    this.#say(table, () => [{ seat, weight: 1, lines: greetings(gameOf(table)) }], this.#followed)
  }

  /** After a Jester all computers answer. After other moves one of them may have something to say. */
  #comment(table: Table, change: [before: object, after: object], mover: number, at: number) {
    const [game, after] = [gameOf(table), change[1]]
    if (TABLES[game].turnOf(after) === null) return
    // Whoever moved does not see their own card large, and waits for the others with the words.
    const heard = at + timeFor(table, change, timeToSee)
    const answers = (): Remark[] =>
      (choosingNext(game, after)?.signals ?? []).flatMap((signal, seat) =>
        signal ? [{ seat, weight: 3, lines: SIGNALS()[signal] }] : [],
      )
    if (answers().length > 0) return this.#say(table, answers, heard)
    const remarks = () => tableTalk(game, change, mover, table.seats.length, isComputerAt(table))
    const choice = chooseRemark(speaking('en', remarks), table.talked ?? { at: 0, lines: [] }, at)
    if (choice) this.#say(table, () => [remarks()[choice.remark]!], heard, choice.line)
  }

  /**
   * The words are chosen once, so everybody hears the same, each in their own language, and also from
   * a game beside their own, as if all sat at one table.
   */
  #say(table: Table, remarks: () => Remark[], at: number, line?: number) {
    const [en, de] = [speaking('en', remarks), speaking('de', remarks)]
    const words = en.map(({ seat, lines }, i) => {
      const n = line ?? Math.floor(Math.random() * lines.length)
      return { seat, at, text: { en: lines[n]!, de: de[i]!.lines[n]! } }
    })
    this.#words.push(...words)
    table.talked = {
      at,
      lines: [...(table.talked?.lines ?? []), ...words.map(({ text }) => text.en)].slice(-6),
    }
  }

  /** Whoever still has to enter the password is not at the table yet. */
  #online(table: Table, except?: WebSocket) {
    const sockets = this.ctx.getWebSockets().filter((ws) => ws !== except && !isShut(table, ws))
    return new Set(sockets.map(tokenOf).filter((token) => token !== null))
  }

  #broadcast({
    table = this.#load(),
    words = this.#words.splice(0),
    at = 0,
    except,
  }: { table?: Table; words?: Words[]; at?: number; except?: WebSocket } = {}) {
    if (!table) return
    const rules = rulesOf(table)
    const online = this.#online(table, except)
    const seats = table.seats.map((s) => ({
      name: s.name,
      online: s.computer || online.has(s.token),
      computer: s.computer ?? false,
    }))
    for (const ws of this.ctx.getWebSockets()) {
      const me = table.seats.findIndex((s) => s.token === tokenOf(ws))
      if (ws === except || me === -1) continue
      if (isShut(table, ws)) {
        send(ws, { type: 'locked', gameId: gameOf(table) })
        continue
      }
      const { game } = table
      send(ws, {
        type: 'state',
        rev: table.rev,
        wait: Math.max(0, at - Date.now()),
        me,
        seats,
        level: table.level ?? 'easy',
        gameId: gameOf(table),
        options: { ...rules.options(table.options) },
        game: game && rules.viewFor(game, me),
        moves: game ? rules.movesFor(game, me) : [],
      })
      const { language } = attachmentOf(ws)
      const said = words.map(({ seat, text }) => ({ seat, text: text[language] }))
      const wait = Math.max(0, ...words.map((word) => word.at - Date.now()))
      if (said.length > 0) send(ws, { type: 'said', said, wait })
    }
  }

  #turnAway(ws: WebSocket, reason: string) {
    send(ws, { type: 'closed', reason })
    ws.close(1000, 'turned away')
  }
}

/** What the slowest person at the table of a move needs. Nobody else has to wait for it. */
function timeFor(
  table: Table,
  [before, after]: [before: object, after: object],
  time: (game: TableGame, before: unknown, after: unknown) => number,
) {
  const game = gameOf(table)
  const { viewFor } = TABLES[game]
  const times = [...table.seats.keys()]
    .filter((seat) => !isComputerAt(table)(seat))
    .map((seat) => {
      const views = [viewFor(before, seat), viewFor(after, seat)] as const
      return isAcross(...views) ? 0 : time(game, ...views)
    })
  return Math.max(0, ...times)
}
/** People see the cards of a move first, and then what it does. */
function timeToSee(game: TableGame, before: unknown, after: unknown) {
  const shown = shownOf(game, before, after)
  return shown ? timeToShow(shown) : 0
}
const timeToTakeIn = (game: TableGame, before: unknown, after: unknown) =>
  Math.max(PAUSE, timeToSee(game, before, after) + timeToFollow(game, before, after))

const noTable = () =>
  t('This table does not exist. Check the code.', 'Diesen Tisch gibt es nicht. Prüfe den Code.')
const freeName = (table: Table) =>
  NAMES.find((free) => table.seats.every(({ name }) => name !== free)) ?? NAMES[0]!

/** Seats this many computers, as far as there is room for them beside the people. */
function seatComputers(table: Table, count: number) {
  const room = Math.max(...rulesOf(table).seats)
  const has = (computer: boolean) => table.seats.filter((s) => !!s.computer === computer).length
  const wanted = Math.min(count, Math.max(0, room - has(false)))
  while (has(true) > wanted)
    table.seats.splice(
      table.seats.findLastIndex((s) => s.computer),
      1,
    )
  while (has(true) < wanted) {
    table.seats.push({ token: crypto.randomUUID(), name: freeName(table), computer: true })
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
  attachmentSchema.safeParse(ws.deserializeAttachment()).data ?? {
    token: null,
    language: 'en',
    unlocked: false,
  }
const attach = (ws: WebSocket, change: Partial<Attachment>) =>
  ws.serializeAttachment({ ...attachmentOf(ws), ...change })
const tokenOf = (ws: WebSocket) => attachmentOf(ws).token
const isShut = (table: Table, ws: WebSocket) =>
  isLocked(gameOf(table)) && !attachmentOf(ws).unlocked

function send(ws: WebSocket, message: ServerMessage) {
  try {
    ws.send(JSON.stringify(message))
  } catch {
    // The socket is closing. Its phone reconnects and asks again.
  }
}
