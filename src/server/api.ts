import { env, exports } from 'cloudflare:workers'
import { z } from 'zod'

import { isLocked, TABLE_GAMES } from '#/games/catalog'
import { codeSchema, createCode, noTablesToday, type ServerMessage } from '#/games/table-protocol'
import { languageOf } from '#/lib/language'

import { speaking } from './language'
import { tooOften, visitorOf } from './limits'
import { checkCookie, handleUnlock } from './lock'
import { isUsedUp } from './used-up'

const VAULT_COOKIE = 'vault'
/** Browsers refuse a cookie of more than 4096 bytes, with its name and its attributes. */
const MAX_COOKIE = 3800
const COOKIE_AGE = 400 * 24 * 60 * 60

const problem = (status: number, message: string) => Response.json({ message }, { status })

export async function handleApi(request: Request, url: URL): Promise<Response> {
  try {
    return await answer(request, url)
  } catch (error) {
    if (!isUsedUp(error)) throw error
    const reason = speaking(languageOf(request.headers), noTablesToday)
    if (request.headers.get('upgrade') !== 'websocket') return problem(429, reason)
    // A browser does not tell a page why a socket was refused, so the socket says it.
    const { 0: client, 1: server } = new WebSocketPair()
    server.accept()
    server.send(JSON.stringify({ type: 'closed', reason } satisfies ServerMessage))
    server.close(1000, 'turned away')
    return new Response(null, { status: 101, webSocket: client })
  }
}

async function answer(request: Request, url: URL): Promise<Response> {
  // Every caller is a page of this site, for sockets as well.
  const origin = request.headers.get('origin')
  if (origin && origin !== url.origin) return problem(403, 'Wrong origin.')

  if (url.pathname === '/api/vault') return handleVault(request, url)
  if (url.pathname === '/api/unlock' && request.method === 'POST') return handleUnlock(request, url)

  if (url.pathname === '/api/tables' && request.method === 'POST') {
    if (!(await env.NEW_TABLES.limit({ key: visitorOf(request) })).success) return tooOften()
    const body: unknown = await request.json().catch(() => null)
    const wanted = z.object({ game: z.enum(TABLE_GAMES) }).safeParse(body).data
    const game = wanted?.game ?? 'regicide'
    if (isLocked(game) && !(await checkCookie(request)).unlocked)
      return problem(403, 'This game is locked.')
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = createCode()
      // The next code is only tried when this one is taken.
      // oxlint-disable-next-line no-await-in-loop
      if (await exports.RegicideTable.getByName(code).open(game)) return Response.json({ code })
    }
    return problem(503, 'No free table was found. Try again.')
  }

  const socket = /^\/api\/tables\/([^/]+)\/socket$/.exec(url.pathname)
  if (socket) {
    if (request.headers.get('upgrade') !== 'websocket') return problem(426, 'Expected a websocket.')
    const code = codeSchema.safeParse(socket[1])
    if (!code.success) return problem(404, 'This is not a table code.')
    return await exports.RegicideTable.getByName(code.data).fetch(request)
  }
  return problem(404, 'Not found.')
}

async function handleVault(request: Request, url: URL): Promise<Response> {
  const cookie = new RegExp(`(?:^|; )${VAULT_COOKIE}=([^;]+)`).exec(
    request.headers.get('cookie') ?? '',
  )
  const held = cookie?.[1]

  if (request.method === 'GET') {
    // The first vaults held only a number, and the profile lay on the server.
    const number = z.uuid().safeParse(held).data
    const profile = number ? await exports.Vault.getByName(number).read() : held && decode(held)
    return profile
      ? new Response(profile, {
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        })
      : new Response(null, { status: 204 })
  }

  if (request.method === 'PUT') {
    if (Number(request.headers.get('content-length')) > MAX_COOKIE)
      return problem(413, 'This profile is too large.')
    const profile = encodeURIComponent(await request.text())
    if (profile.length > MAX_COOKIE) return problem(413, 'This profile is too large.')
    // Set by the server, so Safari keeps it longer than anything a script stores.
    const secure = url.protocol === 'https:' ? '; Secure' : ''
    return new Response(null, {
      status: 204,
      headers: {
        'set-cookie': `${VAULT_COOKIE}=${profile}; Path=/api/vault; Max-Age=${COOKIE_AGE}; HttpOnly; SameSite=Lax${secure}`,
      },
    })
  }
  return problem(405, 'Method not allowed.')
}

function decode(text: string) {
  try {
    return decodeURIComponent(text)
  } catch {
    return null
  }
}
