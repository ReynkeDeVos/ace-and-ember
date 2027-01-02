import { env } from 'cloudflare:workers'
import { z } from 'zod'

import { passOf } from './pass'

const COOKIE = 'duels'
const COOKIE_AGE = 400 * 24 * 60 * 60

/** The password is a secret of the Worker. Without one nobody gets in. */
const wanted = async () => (env.DUELS_PASSWORD ? await passOf(env.DUELS_PASSWORD) : null)

/** Whether this browser has shown the password before. A new password locks everybody out again. */
export async function isUnlocked(request: Request): Promise<boolean> {
  const held = new RegExp(`(?:^|; )${COOKIE}=([^;]+)`).exec(
    request.headers.get('cookie') ?? '',
  )?.[1]
  return held !== undefined && held === (await wanted())
}

export async function handleUnlock(request: Request, url: URL): Promise<Response> {
  const body = z.object({ password: z.string().max(200) })
  const given = body.safeParse(await request.json().catch(() => null)).data
  const pass = await wanted()
  if (!given || !pass || (await passOf(given.password)) !== pass)
    return new Response(null, { status: 403 })
  const secure = url.protocol === 'https:' ? '; Secure' : ''
  return new Response(null, {
    status: 204,
    headers: {
      'set-cookie': `${COOKIE}=${pass}; Path=/api; Max-Age=${COOKIE_AGE}; HttpOnly; SameSite=Lax${secure}`,
    },
  })
}
