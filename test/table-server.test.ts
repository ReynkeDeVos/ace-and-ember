// The server meets stand-ins for Cloudflare here, and phones send their messages one after the other.
/* oxlint-disable typescript/no-unsafe-type-assertion, eslint/no-await-in-loop */
import { beforeEach, expect, test, vi } from 'vitest'

import type { TableGame } from '#/games/catalog'
import type { ClientMessage, ServerMessage, TableState } from '#/games/table-protocol'
import { isOver } from '#/games/tables'
import { passOf } from '#/server/pass'

// The server runs at Cloudflare. Here it gets the few things that it uses of it.
vi.mock('cloudflare:workers', () => ({
  env: {
    DUELS_PASSWORD: 'sesame',
    PASSWORD_TRIES: { limit: () => Promise.resolve({ success: true }) },
  },
  DurableObject: class {
    ctx: unknown
    constructor(ctx: unknown) {
      this.ctx = ctx
    }
  },
}))

/** The end of a socket at the server. It keeps what the phone would get. */
class Socket {
  sent: ServerMessage[] = []
  closed = false
  #attachment: unknown
  serializeAttachment = (value: unknown) => (this.#attachment = structuredClone(value))
  deserializeAttachment = () => this.#attachment
  send = (text: string) => this.sent.push(JSON.parse(text))
  close = () => (this.closed = true)
}
vi.stubGlobal('WebSocketPair', function pair() {
  return [new Socket(), new Socket()]
})
vi.stubGlobal('WebSocketRequestResponsePair', function pair() {})
vi.stubGlobal('scheduler', { wait: () => Promise.resolve() })
// Node knows no answer that opens a socket.
vi.stubGlobal('Response', function response() {})

const { RegicideTable } = await import('#/server/regicide-table')

let sockets: Socket[]
let stored: Map<string, unknown>
/** How often the table was written. The free plan counts that. */
let writes: number
let table: InstanceType<typeof RegicideTable>
beforeEach(() => {
  sockets = []
  stored = new Map()
  writes = 0
  let alarm: number | null = null
  const ctx = {
    setWebSocketAutoResponse() {},
    acceptWebSocket: (socket: Socket) => sockets.push(socket),
    getWebSockets: () => sockets.filter(({ closed }) => !closed),
    storage: {
      kv: {
        get: (key: string) => structuredClone(stored.get(key)),
        put(key: string, value: unknown) {
          writes += 1
          stored.set(key, structuredClone(value))
        },
      },
      getAlarm: async () => alarm,
      async setAlarm(at: number) {
        writes += 1
        alarm = at
      },
      sync: async () => {},
    },
  }
  table = new RegicideTable(ctx as never, {} as never)
})

/** A phone at the table. */
async function phone(name: string, token: string = crypto.randomUUID(), password = '') {
  const cookie = `duels=${await passOf(password)}`
  await table.fetch(new Request('https://table/', { headers: { cookie } }))
  const socket = sockets.at(-1)!
  const send = (message: ClientMessage) =>
    table.webSocketMessage(socket as never, JSON.stringify(message))
  await send({ type: 'join', token, name })
  return {
    token,
    socket,
    send,
    last: () => socket.sent.at(-1),
    state: () => socket.sent.findLast((message): message is TableState => message.type === 'state'),
    leave() {
      // Cloudflare still counts the socket while it tells the table.
      table.webSocketClose(socket as never)
      socket.closed = true
    },
  }
}
const sit = async (game: TableGame, ...names: string[]) => {
  await table.open(game)
  const phones = []
  for (const name of names) phones.push(await phone(name))
  return phones
}
/** The game at the table is lost, without playing it. */
function lose() {
  const now = stored.get('table') as { game: object }
  stored.set('table', { ...now, game: { ...now.game, phase: 'lost' } })
}
const order = (state?: TableState) => state?.seats.map(({ name }) => name)

test('everybody sees the same table, and a move made from an old view is refused', async () => {
  const [ada, bo] = await sit('gin', 'Ada', 'Bo')
  await bo!.send({ type: 'start' })
  const phones = [ada!, bo!]
  expect(phones.map((one) => one.state()!.me)).toEqual([0, 1])
  // The cards decide who begins.
  const [mover, other] = ada!.state()!.moves.length > 0 ? phones : phones.toReversed()
  const { rev, moves } = mover!.state()!
  expect(moves.length).toBeGreaterThan(0)
  expect(other!.state()!.moves, 'only one of them can move').toEqual([])
  await mover!.send({ type: 'move', rev, action: moves[0] })
  expect(other!.state()!.rev).toBe(rev + 1)
  await mover!.send({ type: 'move', rev, action: moves[0] })
  expect(mover!.last()).toMatchObject({ type: 'refused' })
  expect(other!.state()!.rev).toBe(rev + 1)
})

test('a phone that was away gets its seat back, and nobody else joins a running game', async () => {
  const [ada, bo] = await sit('gin', 'Ada', 'Bo')
  await ada!.send({ type: 'start' })
  bo!.leave()
  expect(ada!.state()!.seats[1]!.online).toBe(false)
  const back = await phone('Bo', bo!.token)
  expect(back.state()).toMatchObject({ me: 1, rev: ada!.state()!.rev })
  expect(ada!.state()!.seats[1]!.online).toBe(true)
  const late = await phone('Cy')
  expect(late.last()).toMatchObject({ type: 'closed' })
})

test('a phone that comes back writes only what changed, and once a day keeps the table', async () => {
  const [ada, bo] = await sit('gin', 'Ada', 'Bo')
  await ada!.send({ type: 'start' })
  const before = writes
  bo!.leave()
  const back = await phone('Bo', bo!.token)
  expect(back.state()).toMatchObject({ me: 1, rev: ada!.state()!.rev })
  expect(writes).toBe(before)
  await phone('Bob', bo!.token)
  expect(order(ada!.state())).toEqual(['Ada', 'Bob'])
  expect(writes).toBe(before + 1)
  vi.useFakeTimers({ now: Date.now() + 2 * 24 * 60 * 60 * 1000, toFake: ['Date'] })
  await phone('Bob', bo!.token)
  vi.useRealTimers()
  expect(writes, 'the table and its alarm').toBe(before + 3)
})

test('before a game somebody gets their own seat back in another browser', async () => {
  const [ada, bo, cy] = await sit('regicide', 'Ada', 'Bo', 'Cy', 'Di')
  bo!.leave()
  const safari = await phone('Bo')
  expect(safari.state()).toMatchObject({ me: 1, seats: [{}, { online: true }, {}, {}] })
  expect(order(ada!.state())).toEqual(['Ada', 'Bo', 'Cy', 'Di'])
  // Somebody else with the same name takes no seat from a phone that is there.
  expect((await phone('Bo')).last()).toMatchObject({ type: 'closed' })
  expect(safari.socket.closed).toBe(false)
  // While a game runs, and until its result is put away, only the phone itself gets the seat.
  await ada!.send({ type: 'start' })
  cy!.leave()
  expect((await phone('Cy')).last()).toMatchObject({ type: 'closed' })
  lose()
  expect((await phone('Cy')).last()).toMatchObject({ type: 'closed' })
  expect((await phone('Cy', cy!.token)).state()).toMatchObject({ me: 2 })
})

test('a name opens no seat at a table that needs the password', async () => {
  await table.open('gin')
  const ada = await phone('Ada', undefined, 'sesame')
  const bo = await phone('Bo')
  await ada.send({ type: 'setup', game: 'duels', options: {} })
  expect(bo.last()).toMatchObject({ type: 'locked' })
  // Bo is still there and types the password, so nobody else gets the seat.
  const other = await phone('Bo', undefined, 'sesame')
  expect(stored.get('table')).toMatchObject({ seats: [{}, { token: bo.token }] })
  expect(other.last()).toMatchObject({ type: 'closed' })
  bo.leave()
  expect((await phone('Bo')).last()).toMatchObject({ type: 'locked' })
  expect((await phone('Bo', undefined, 'sesame')).state()).toMatchObject({ me: 1 })
})

test('the computers move until a person has to decide', async () => {
  const [ada] = await sit('cuttle', 'Ada')
  await ada!.send({ type: 'computers', count: 1, level: 'easy' })
  await ada!.send({ type: 'start' })
  for (let i = 0; i < 6 && !isOver(ada!.state()!.game); i++) {
    const { rev, moves } = ada!.state()!
    expect(moves.length, 'it is the turn of the person').toBeGreaterThan(0)
    await ada!.send({ type: 'move', rev, action: moves[0] })
    expect(ada!.state()!.rev).toBeGreaterThan(rev)
  }
})

test('after a game the next in line begins, also when somebody has left', async () => {
  const [ada, bo, cy, di] = await sit('regicide', 'Ada', 'Bo', 'Cy', 'Di')
  await ada!.send({ type: 'start' })
  expect(order(ada!.state())).toEqual(['Ada', 'Bo', 'Cy', 'Di'])
  lose()
  await ada!.send({ type: 'start' })
  expect(order(ada!.state())).toEqual(['Bo', 'Cy', 'Di', 'Ada'])
  lose()
  bo!.leave()
  await cy!.send({ type: 'start' })
  expect(order(di!.state())).toEqual(['Cy', 'Di', 'Ada'])
})

test('whoever waits for the password comes to the table when it plays an open game', async () => {
  await table.open('duels')
  const ada = await phone('Ada', undefined, 'sesame')
  const bo = await phone('Bo')
  expect(bo.last()).toMatchObject({ type: 'locked' })
  expect(order(ada.state())).toEqual(['Ada'])
  await ada.send({ type: 'setup', game: 'gin', options: {} })
  // A phone that loses its socket opens a new one.
  expect([ada.socket.closed, bo.socket.closed]).toEqual([false, true])
  expect(bo.last(), 'it was not sent away').toMatchObject({ type: 'locked' })
  const again = await phone('Bo', bo.token)
  expect(order(ada.state())).toEqual(['Ada', 'Bo'])
  // The others play the locked game without Bo, who has no seat afterwards.
  const cy = await phone('Cy', undefined, 'sesame')
  await ada.send({ type: 'setup', game: 'duels', options: {} })
  await ada.send({ type: 'start' })
  await ada.send({ type: 'finish', after: false })
  expect(order(cy.state())).toEqual(['Ada', 'Cy'])
  await ada.send({ type: 'setup', game: 'gin', options: {} })
  expect([again.socket.closed, cy.socket.closed]).toEqual([true, false])
})
