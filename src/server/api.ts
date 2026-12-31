import { exports } from 'cloudflare:workers'
import { z } from 'zod'

import { TABLE_GAMES } from '#/games/catalog'
import { codeSchema, createCode } from '#/games/table-protocol'

const VAULT_COOKIE = 'vault'
const MAX_PROFILE = 60_000
const COOKIE_AGE = 400 * 24 * 60 * 60

const problem = (status: number, message: string) => Response.json({ message }, { status })

export async function handleApi(request: Request, url: URL): Promise<Response> {
  // Every caller is a page of this site, for sockets as well.
  const origin = request.headers.get('origin')
  if (origin && origin !== url.origin) return problem(403, 'Wrong origin.')

  if (url.pathname === '/api/vault') return handleVault(request, url)

  if (url.pathname === '/api/tables' && request.method === 'POST') {
    const body: unknown = await request.json().catch(() => null)
    const wanted = z.object({ game: z.enum(TABLE_GAMES) }).safeParse(body).data
    const game = wanted?.game ?? 'regicide'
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
    return exports.RegicideTable.getByName(code.data).fetch(request)
  }
  return problem(404, 'Not found.')
}

async function handleVault(request: Request, url: URL): Promise<Response> {
  const cookie = new RegExp(`(?:^|; )${VAULT_COOKIE}=([^;]+)`).exec(
    request.headers.get('cookie') ?? '',
  )
  const known = z.uuid().safeParse(cookie?.[1]).data

  if (request.method === 'GET') {
    const profile = known ? await exports.Vault.getByName(known).read() : null
    return profile
      ? new Response(profile, {
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        })
      : new Response(null, { status: 204 })
  }

  if (request.method === 'PUT') {
    if (Number(request.headers.get('content-length')) > MAX_PROFILE)
      return problem(413, 'This profile is too large.')
    const profile = await request.text()
    if (profile.length > MAX_PROFILE) return problem(413, 'This profile is too large.')
    const id = known ?? crypto.randomUUID()
    await exports.Vault.getByName(id).write(profile)
    // Set by the server, so Safari keeps it longer than anything a script stores.
    const secure = url.protocol === 'https:' ? '; Secure' : ''
    return new Response(null, {
      status: 204,
      headers: {
        'set-cookie': `${VAULT_COOKIE}=${id}; Path=/api/vault; Max-Age=${COOKIE_AGE}; HttpOnly; SameSite=Lax${secure}`,
      },
    })
  }
  return problem(405, 'Method not allowed.')
}
