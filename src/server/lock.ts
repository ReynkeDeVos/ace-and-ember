import { env } from 'cloudflare:workers'
import { z } from 'zod'

import { tooOften, visitorOf } from './limits'
import { passOf } from './pass'

const COOKIE = 'duels'
const COOKIE_AGE = 400 * 24 * 60 * 60

/** The password is a secret of the Worker. Without one nobody gets in. */
const wanted = async () => (env.DUELS_PASSWORD ? await passOf(env.DUELS_PASSWORD) : null)

/**
 * Counts each try, also one in a cookie, and returns whether this visitor may have an answer. A
 * wrong one weighs five times as much: 20 a minute, and friends can still all come back to a table.
 */
async function mayTry(request: Request, isRight: boolean): Promise<boolean> {
  const { success } = await env.PASSWORD_TRIES.limit({
    key: visitorOf(request),
    delta: isRight ? 1 : 5,
  })
  return success
}

/**
 * Whether this browser has shown the password before. A new password locks everybody out again. The
 * old one is taken from the browser then, or else it would count as a wrong try each time.
 */
export async function checkCookie(
  request: Request,
): Promise<{ unlocked: boolean; headers?: HeadersInit }> {
  const held = new RegExp(`(?:^|; )${COOKIE}=([^;]+)`).exec(
    request.headers.get('cookie') ?? '',
  )?.[1]
  const pass = await wanted()
  if (held === undefined || !pass) return { unlocked: false }
  const isRight = held === pass
  if (!(await mayTry(request, isRight))) return { unlocked: false }
  return isRight
    ? { unlocked: true }
    : { unlocked: false, headers: { 'set-cookie': `${COOKIE}=; Path=/api; Max-Age=0` } }
}

export async function handleUnlock(request: Request, url: URL): Promise<Response> {
  const body = z.object({ password: z.string().max(200) })
  const given = body.safeParse(await request.json().catch(() => null)).data
  const pass = await wanted()
  const isRight = !!given && !!pass && (await passOf(given.password)) === pass
  // A right one gets the same answer, or else it would stand out.
  if (!(await mayTry(request, isRight))) return tooOften()
  if (!isRight) return new Response(null, { status: 403 })
  const secure = url.protocol === 'https:' ? '; Secure' : ''
  return new Response(null, {
    status: 204,
    headers: {
      'set-cookie': `${COOKIE}=${pass}; Path=/api; Max-Age=${COOKIE_AGE}; HttpOnly; SameSite=Lax${secure}`,
    },
  })
}
