/// <reference types="@cloudflare/vitest-plugin/types" />
// Runs in the engine of Cloudflare itself, for what the stand-ins in table-server.test.ts cannot show.
/* oxlint-disable typescript/no-unsafe-type-assertion, eslint/no-await-in-loop */
import { evictDurableObject } from 'cloudflare:test'
import { exports } from 'cloudflare:workers'
import { beforeEach, expect, test, vi } from 'vitest'
import { z } from 'zod'

import { serverMessageSchema, type ClientMessage, type TableState } from '#/games/table-protocol'
import { passOf } from '#/server/pass'

/** Who asks is another visitor in each test, so none uses up the tries of the next one. */
let visitor = ''
let visitors = 0
beforeEach(async () => {
  visitor = `192.0.2.${++visitors}`
  // The limits start anew with each minute, which must not happen in the middle of a test.
  const left = 60_000 - (Date.now() % 60_000)
  if (left < 5000) await scheduler.wait(left + 50)
})

interface Init {
  method?: string
  headers?: Record<string, string>
  body?: string
}
const ask = (path: string, init: Init = {}) =>
  exports.default.fetch(`https://table.test/api/${path}`, {
    ...init,
    headers: { ...init.headers, 'cf-connecting-ip': visitor },
  })
const open = (game: string, cookie = '') =>
  ask('tables', { method: 'POST', headers: { cookie }, body: JSON.stringify({ game }) })
const codeOf = async (response: Response) =>
  z.object({ code: z.string() }).parse(await response.json()).code
const unlock = async (password: string) =>
  (await ask('unlock', { method: 'POST', body: JSON.stringify({ password }) })).status
const cookieOf = async (password: string) => `duels=${await passOf(password)}`

const connect = async (code: string, cookie: string) =>
  (await ask(`tables/${code}/socket`, { headers: { upgrade: 'websocket', cookie } })).webSocket!
/** A busy computer needs more than the usual second. */
const PATIENCE = { interval: 5, timeout: 10_000 }

/** A phone at the table. */
async function phone(code: string, name: string, cookie: string) {
  const socket = await connect(code, cookie)
  const got: unknown[] = []
  socket.addEventListener('message', ({ data }) => {
    got.push(serverMessageSchema.parse(JSON.parse(String(data))))
  })
  socket.accept()
  const send = (message: ClientMessage) => socket.send(JSON.stringify(message))
  const hears = (message: object) =>
    vi.waitFor(() => expect(got.at(-1)).toMatchObject(message), PATIENCE)
  send({ type: 'join', token: crypto.randomUUID(), name })
  await vi.waitFor(() => expect(got).not.toEqual([]), PATIENCE)
  return { send, hears, state: () => got.at(-1) as TableState }
}

test('a table that slept goes on with its game, its phones and their languages', async () => {
  const code = await codeOf(await open('gin'))
  const ada = await phone(code, 'Ada', 'language=de')
  const bo = await phone(code, 'Bo', 'language=de')
  ada.send({ type: 'start' })
  await Promise.all([ada.hears({ rev: 1 }), bo.hears({ rev: 1 })])
  const [mover, other] = ada.state().moves.length > 0 ? [ada, bo] : [bo, ada]
  const { moves, seats } = mover.state()

  await evictDurableObject(exports.RegicideTable.getByName(code))
  mover.send({ type: 'move', rev: 1, action: moves[0] })
  await Promise.all([mover.hears({ rev: 2, seats }), other.hears({ rev: 2, seats })])

  await evictDurableObject(exports.RegicideTable.getByName(code))
  mover.send({ type: 'move', rev: 1, action: moves[0] })
  await mover.hears({ type: 'refused', reason: expect.stringContaining('Am Tisch') })
})

test('after 20 wrong passwords not even the right one is answered, but others get in', async () => {
  for (let i = 0; i < 20; i++) expect(await unlock(`wrong ${i}`)).toBe(403)
  expect([await unlock('wrong'), await unlock('sesame')]).toEqual([429, 429])
  visitor += '9'
  expect(await unlock('sesame')).toBe(204)
})

test('wrong passwords in a cookie count as well, and right ones let a family come back often', async () => {
  const right = await cookieOf('sesame')
  const code = await codeOf(await open('duels', right))
  await Promise.all(Array.from({ length: 30 }, () => connect(code, right)))
  await (await phone(code, 'Ada', right)).hears({ type: 'state' })
  visitor += '9'
  const wrong = await cookieOf('wrong')
  await Promise.all(Array.from({ length: 20 }, () => connect(code, wrong)))
  expect(await unlock('sesame')).toBe(429)
  await (await phone(code, 'Bo', right)).hears({ type: 'locked' })
})

test('after a new password the old one is taken from a browser, so it counts only once', async () => {
  const code = await codeOf(await open('gin'))
  const join = async (password: string) => {
    const headers = { upgrade: 'websocket', cookie: await cookieOf(password) }
    return (await ask(`tables/${code}/socket`, { headers })).headers.get('set-cookie')
  }
  expect([await join('before'), await join('sesame')]).toEqual([
    'duels=; Path=/api; Max-Age=0',
    null,
  ])
})

test('one home is one visitor, however its IPv6 addresses are written', async () => {
  const home = ['2001:db8::1', '2001:db8::2:0:0:1', '2001:db8:0:0:1:2:3:4', '2001:db8::5:6:7:8']
  for (let i = 0; i < 20; i++) {
    visitor = home[i % home.length]!
    expect(await unlock(`wrong ${i}`)).toBe(403)
  }
  expect(await unlock('sesame')).toBe(429)
  visitor = '2001:db8:0:1::1'
  expect(await unlock('sesame')).toBe(204)
})

test('one visitor opens ten tables in a minute and not more', async () => {
  for (let i = 0; i < 10; i++) expect((await open('gin')).status).toBe(200)
  const { status, headers } = await open('gin')
  // The page reads from the header that a minute is enough.
  expect([status, headers.get('retry-after')]).toEqual([429, '60'])
})
