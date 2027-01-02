import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

import { expect, test } from 'vitest'

const SITE = 'https://site.test'
const SIGN_IN = 'Please sign in'
const WORKER = readFileSync('src/offline/worker.js', 'utf8')

interface Version {
  page: string
  code: string[]
  pictures: Record<string, string>
}
/** What the server has. A number is a refusal. Null is a phone without a connection. */
type Server = Record<string, string | number> | null

type Asked = string | { url: string }
const address = (asked: Asked) => (typeof asked === 'string' ? asked : asked.url).replace(SITE, '')

/** Node's own needs a whole address. */
function Wish(this: { url: string }, url: string) {
  this.url = url
}

/** A phone with real answers and the storage of a browser, but only as much of it as the worker uses. */
function phone() {
  const stored = new Map<string, Map<string, Response>>()
  let server: Server = null
  /** Every address that was asked for. */
  const asks: string[] = []
  const disk = { full: false }
  const open = (name: string) => {
    const files = stored.get(name) ?? new Map<string, Response>()
    stored.set(name, files)
    const find = (path: string, loose?: boolean) =>
      [...files.keys()].find((key) => key === path || (loose && key.split('?')[0] === path))
    return {
      async put(path: string, file: Response) {
        // Writing takes a moment. Into something removed it also works, as in a browser.
        await new Promise((resolve) => setTimeout(resolve, 1))
        if (disk.full) throw new Error('full')
        files.set(path, file)
      },
      match: async (path: string, how?: { ignoreSearch?: boolean }) =>
        files.get(find(path, how?.ignoreSearch) ?? '')?.clone(),
      delete: async (asked: Asked, how?: { ignoreSearch?: boolean }) =>
        files.delete(find(address(asked), how?.ignoreSearch) ?? ''),
      keys: async (path?: string) =>
        [...files.keys()]
          .filter((key) => !path || key.split('?')[0] === path)
          .map((key) => ({ url: SITE + key })),
    }
  }
  const caches = {
    open: async (name: string) => open(name),
    keys: async () => [...stored.keys()],
    delete: async (name: string) => stored.delete(name),
    match: async (asked: Asked, how?: { cacheName?: string }) =>
      [...stored]
        .filter(([name]) => !how?.cacheName || name === how.cacheName)
        .map(([, files]) => files.get(address(asked)))
        .find(Boolean)
        ?.clone(),
  }
  const fetch = async (asked: Asked) => {
    if (!server) throw new TypeError('offline')
    asks.push(address(asked))
    const file = server[address(asked)] ?? 404
    // Like the sign-in page of a train, which comes in the place of every file.
    const type = file === SIGN_IN ? 'text/html' : 'text/plain'
    return new Response(String(file), {
      status: typeof file === 'number' ? file : 200,
      headers: { 'content-type': type },
    })
  }

  function worker(name: string, { page, code, pictures }: Version) {
    const handlers: Record<string, (event: object) => void> = {}
    const self = {
      addEventListener: (type: string, handler: (event: object) => void) => {
        handlers[type] = handler
      },
      clients: { claim: async () => undefined },
    }
    runInNewContext(WORKER, {
      PAGE: page,
      CODE: code,
      PICTURES: pictures,
      VERSION: name,
      self,
      caches,
      fetch,
      location: { origin: SITE },
      URL,
      Response,
      Request: Wish,
      setTimeout,
    })
    async function send(type: string, more: object = {}) {
      const waits: Promise<unknown>[] = []
      let answer: Promise<Response> | undefined
      handlers[type]!({
        ...more,
        waitUntil: (wait: Promise<unknown>) => waits.push(wait),
        respondWith: (response: Promise<Response>) => (answer = response),
      })
      const response = await answer
      await Promise.all(waits)
      return response?.text()
    }
    return {
      install: () => send('install'),
      activate: () => send('activate'),
      keep: (...paths: string[]) => send('message', { data: { game: null, paths } }),
      /** Undefined when the worker leaves it to the browser. */
      get: (path: string, mode = 'no-cors') =>
        send('fetch', { request: { url: SITE + path, method: 'GET', mode } }),
      visit: (path: string) =>
        send('fetch', { request: { url: SITE + path, method: 'GET', mode: 'navigate' } }),
    }
  }
  return { worker, caches, asks, disk, connect: (next: Server) => (server = next) }
}

const ONE = {
  page: 'page 1',
  code: ['/assets/a-1.js', '/assets/b.js'],
  pictures: { '/art/x.webp': '1' },
}
const TWO = {
  page: 'page 2',
  code: ['/assets/a-2.js', '/assets/b.js'],
  pictures: { '/art/x.webp': '2' },
}
const SERVER_ONE = {
  '/': 'page 1',
  '/assets/a-1.js': 'a1',
  '/assets/b.js': 'b',
  '/art/x.webp': 'x1',
}
const SERVER_TWO = {
  '/': 'page 2',
  '/assets/a-2.js': 'a2',
  '/assets/b.js': 'b',
  '/art/x.webp': 'x2',
}

async function withOne() {
  const all = phone()
  all.connect(SERVER_ONE)
  const one = all.worker('1', ONE)
  await one.install()
  await one.activate()
  return { ...all, one }
}

test('without a connection every address opens the kept page, and its code is there', async () => {
  const { one, connect } = await withOne()
  connect(null)
  expect(await one.visit('/learn/cuttle')).toBe('page 1')
  expect(await one.get('/assets/a-1.js')).toBe('a1')
})

test('a new version is there at once, and an open old page keeps its own code', async () => {
  const { worker, caches, one, connect } = await withOne()
  connect(SERVER_TWO)
  expect(await one.visit('/')).toBe('page 2')
  const two = worker('2', TWO)
  await two.install()
  // The old worker still runs, because an old page is open.
  expect(await one.get('/assets/a-1.js')).toBe('a1')
  connect(null)
  expect(await one.visit('/')).toBe('page 2')
  expect(await one.get('/assets/a-2.js')).toBe('a2')
  await two.activate()
  expect(await caches.keys()).toEqual(['pictures', 'code 2'])
})

test('a version with a missing file is never used', async () => {
  const { worker, one, connect } = await withOne()
  connect({ ...SERVER_TWO, '/assets/a-2.js': undefined! })
  await expect(worker('2', TWO).install()).rejects.toThrow('a-2.js')
  connect(null)
  expect(await one.visit('/')).toBe('page 1')
})

test('a changed picture replaces the old one as soon as there is a connection', async () => {
  const { worker, one, connect } = await withOne()
  expect(await one.get('/art/x.webp')).toBe('x1')
  const two = worker('2', TWO)
  connect(null)
  expect(await two.get('/art/x.webp')).toBe('x1')
  connect(SERVER_TWO)
  expect(await two.get('/art/x.webp')).toBe('x2')
  connect(null)
  expect(await two.get('/art/x.webp')).toBe('x2')
})

test('shared tables, music and rulebooks are left to the browser', async () => {
  const { one } = await withOne()
  expect(await one.get('/api/vault')).toBeUndefined()
  expect(await one.get('/music/home-inn.mp3')).toBeUndefined()
  expect(await one.visit('/rules/collapsi.pdf')).toBeUndefined()
})

test('if the site goes back to an earlier version, that one counts, also while an old page is open', async () => {
  const { worker, one, connect } = await withOne()
  connect(SERVER_TWO)
  await worker('2', TWO).install()
  await new Promise((resolve) => setTimeout(resolve, 5))
  connect(SERVER_ONE)
  await worker('1', ONE).install()
  connect(null)
  expect(await one.visit('/')).toBe('page 1')
})

test('half a version takes no room, and one that is complete stays', async () => {
  const { worker, caches, connect } = await withOne()
  connect({})
  await expect(worker('2', TWO).install()).rejects.toThrow('a-2.js')
  await expect(
    worker('1', { ...ONE, code: [...ONE.code, '/assets/c.js'] }).install(),
  ).rejects.toThrow('c.js')
  expect(await caches.keys()).toContain('code 1')
  expect(await caches.keys()).not.toContain('code 2')
})

test('a broken server is no reason to show nothing, but its answer that a page is gone counts', async () => {
  const { one, connect } = await withOne()
  connect({ '/': 503 })
  expect(await one.visit('/')).toBe('page 1')
  connect({})
  expect(await one.visit('/old')).toBe('404')
})

test('the sign-in page of a train never comes in the place of a picture', async () => {
  const { worker, one, connect } = await withOne()
  await one.keep('/art/x.webp')
  const two = worker('2', TWO)
  connect({ '/art/x.webp': SIGN_IN })
  expect(await two.get('/art/x.webp')).toBe('x1')
})

test('two wishes at once fetch each picture once, and stop where there is no connection', async () => {
  const all = phone()
  const pictures = { '/art/a/pawn-1.webp': '1', '/art/b.webp': '1', '/art/c.webp': '1' }
  const one = all.worker('1', { ...ONE, pictures })
  all.connect(SERVER_ONE)
  await one.install()
  all.asks.length = 0
  all.connect({ '/art/a/pawn-1.webp': 'a', '/art/b.webp': 'b', '/art/c.webp': SIGN_IN })
  await Promise.all([one.keep('/art/b.webp'), one.keep('/art/b.webp')])
  expect(all.asks).toEqual(['/art/a/pawn-1.webp', '/art/b.webp'])
  all.connect({ '/art/c.webp': SIGN_IN })
  await one.keep('/art/c.webp')
  all.connect(null)
  expect(await one.get('/art/a/pawn-1.webp')).toBe('a')
  expect(await one.get('/art/c.webp')).toContain('<svg')
})

test('a version that is removed while it loads is not taken, and the next visit brings back a lost one', async () => {
  const { worker, caches, one, connect } = await withOne()
  connect(SERVER_TWO)
  const loading = worker('2', TWO).install()
  // The last old page closes, and the version that waited takes over.
  await one.activate()
  await expect(loading).rejects.toThrow('removed')
  connect(SERVER_ONE)
  await caches.delete('code 1')
  await one.keep()
  connect(null)
  expect(await one.visit('/')).toBe('page 1')
})

test('a full phone keeps the old picture, and nothing more is fetched for it', async () => {
  const { worker, asks, disk, one, connect } = await withOne()
  await one.keep('/art/x.webp')
  const two = worker('2', { ...TWO, pictures: { '/art/x.webp': '2', '/art/y.webp': '2' } })
  connect({ ...SERVER_TWO, '/art/y.webp': 'y' })
  disk.full = true
  asks.length = 0
  await two.keep('/art/x.webp', '/art/y.webp')
  expect(asks).toEqual(['/art/x.webp'])
  expect(await two.get('/art/x.webp')).toBe('x2')
  connect(null)
  expect(await two.get('/art/x.webp')).toBe('x1')
})
