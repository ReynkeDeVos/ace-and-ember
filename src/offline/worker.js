/**
 * Keeps a copy of the site on the phone, so games start without a connection. The build puts what
 * there is to keep above this file (see build.ts): PAGE, the one page that opens at every address.
 * CODE, the files it needs, whose names change with their content. PICTURES, each picture and sound
 * with a number that changes with its content. VERSION is another one for every build.
 *
 * The rules against an old version that stays:
 * - Online the page always comes from the network, and code never comes under a wrong name.
 * - A version is complete or it is not used: its page is stored last.
 * - A new version waits until no old page is open. Only then the old copies are removed.
 * - Shared tables (/api), music and rulebooks are left alone.
 */
const CODE_CACHE = `code ${VERSION}`
/** Shared by all versions. Each picture lies under its address with its number. */
const PICTURE_CACHE = 'pictures'
/** How long the network may take to bring the page when there is a copy. */
const PATIENCE = 3000
/** What the start page shows, all sounds, and the cards that only their picture explains. */
const BASIC = /\/(?:back|table|stage-wide|jester|pawn-\d|skull|trap|exit)\.webp$|^\/sfx\//

self.addEventListener('install', (event) => event.waitUntil(keepCode()))
self.addEventListener('activate', (event) => event.waitUntil(removeOld()))
/** One after the other, or two would fetch the same pictures. */
let keeping = Promise.resolve()
self.addEventListener('message', (event) => {
  keeping = keeping.then(() => keepPictures(event)).catch(() => undefined)
  event.waitUntil(keeping)
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== location.origin) return
  if (request.mode === 'navigate') {
    // A rulebook is a file and not a page.
    if (!pathname.startsWith('/api/') && !/\.\w+$/.test(pathname)) event.respondWith(page(request))
  } else if (pathname.startsWith('/assets/')) event.respondWith(code(request))
  else if (pathname in PICTURES) event.respondWith(picture(event, pathname, request))
})

async function keepCode() {
  const cache = await caches.open(CODE_CACHE)
  try {
    await Promise.all(
      CODE.map(async (path) => {
        const kept = await caches.match(path)
        await cache.put(path, kept ?? (await load(path)))
      }),
    )
    const headers = { 'content-type': 'text/html; charset=utf-8', kept: String(Date.now()) }
    await cache.put('/', new Response(PAGE, { headers }))
    // A version that took over meanwhile has removed this one. The browser tries again later.
    if (!(await caches.match('/', { cacheName: CODE_CACHE }))) throw new Error('removed')
  } catch (error) {
    // Half a version only takes room. A complete one can be here if the site went back to it.
    if (!(await cache.match('/'))) await caches.delete(CODE_CACHE)
    throw error
  }
}

/** A page in the place of a file means that the file is gone. */
const isFile = ({ ok, headers }) => ok && !headers.get('content-type')?.includes('text/html')

async function load(path) {
  const response = await fetch(path, { priority: 'low' })
  if (!isFile(response)) throw new Error(`${path} is gone`)
  return response
}

async function removeOld() {
  const old = (await caches.keys()).filter((name) => name !== CODE_CACHE && name !== PICTURE_CACHE)
  await Promise.all(old.map((name) => caches.delete(name)))
  const pictures = await caches.open(PICTURE_CACHE)
  const gone = (await pictures.keys()).filter(({ url }) => !(new URL(url).pathname in PICTURES))
  await Promise.all(gone.map((kept) => pictures.delete(kept)))
  // The first visit counts already.
  await self.clients.claim()
}

async function page(request) {
  const fresh = fetch(request).catch(() => null)
  const copy = await newestPage()
  if (!copy) return (await fresh) ?? Response.error()
  const answer = await Promise.race([
    fresh,
    new Promise((resolve) => setTimeout(resolve, PATIENCE)),
  ])
  // A redirect has the status 0 here.
  return answer && answer.status < 500 ? answer : copy
}

/** Also of the version that waits: an older one may not understand newer saved games. */
async function newestPage() {
  const names = await caches.keys()
  const copies = await Promise.all(names.map((cacheName) => caches.match('/', { cacheName })))
  return copies.filter(Boolean).toSorted((a, b) => keptAt(b) - keptAt(a))[0]
}
const keptAt = (copy) => Number(copy.headers.get('kept'))

/** From any version, because an open page may be older or newer than this file. */
const code = async (request) =>
  (await caches.match(request, { ignoreVary: true })) ?? fetch(request)

/** An empty picture, or else the browser would draw a broken one on the card. */
const nothing = () =>
  new Response('<svg xmlns="http://www.w3.org/2000/svg"/>', {
    headers: { 'content-type': 'image/svg+xml' },
  })

async function picture(event, path, request) {
  const pictures = await caches.open(PICTURE_CACHE)
  const kept = await pictures.match(`${path}?${PICTURES[path]}`)
  if (kept) return kept
  const fresh = await freshPicture(request)
  // Without a connection one from before a change is better than none.
  if (!fresh) return (await pictures.match(path, { ignoreSearch: true })) ?? nothing()
  // A full phone shows the picture all the same.
  event.waitUntil(keepPicture(path, fresh.clone()).catch(() => undefined))
  return fresh
}

/** From the network. Null if it brings no picture, like the sign-in page of a train. */
async function freshPicture(request) {
  // The browser may still hold the picture from before a change.
  const fresh = await fetch(request, { cache: 'no-cache' }).catch(() => null)
  return fresh && isFile(fresh) ? fresh : null
}

/** In the place of the one from before a change, which goes only once this one is there. */
async function keepPicture(path, response) {
  const pictures = await caches.open(PICTURE_CACHE)
  const old = await pictures.keys(path, { ignoreSearch: true })
  const name = `${path}?${PICTURES[path]}`
  await pictures.put(name, response)
  await Promise.all(
    old.filter(({ url }) => !url.endsWith(name)).map((kept) => pictures.delete(kept)),
  )
}

/**
 * Fetches quietly: what the start page shows and every game needs to be playable, what the page has
 * loaded already, and everything of the game that was opened.
 */
async function keepPictures({ data: { game, paths } }) {
  // Whatever took all versions away, the next visit brings this one back.
  if (!(await newestPage())) await keepCode()
  const wanted = new Set(paths)
  const own = `/art/${game}/`
  const pictures = await caches.open(PICTURE_CACHE)
  const kept = new Set((await pictures.keys()).map(({ url }) => url.slice(location.origin.length)))
  // One at a time, so what the player needs right now comes first.
  /* oxlint-disable no-await-in-loop */
  for (const [path, number] of Object.entries(PICTURES)) {
    const isBasic = BASIC.test(path)
    const isWanted = isBasic || path.startsWith(own) || wanted.has(path)
    if (!isWanted || kept.has(`${path}?${number}`)) continue
    const fresh = await freshPicture(new Request(path, { priority: 'low' }))
    // The connection is gone. The next page asks again. A full phone ends this too, with an error.
    if (!fresh) return
    await keepPicture(path, fresh)
  }
}
