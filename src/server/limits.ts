/**
 * Whom a limit counts. All of a home share one IPv4 address, or the first half of their IPv6
 * addresses. It is never logged or stored.
 */
export const visitorOf = (request: Request) =>
  (request.headers.get('cf-connecting-ip') ?? '').split(':').slice(0, 4).join(':')

/** The header tells the page that a minute is enough, and not that the free share of the day is gone. */
export const tooOften = () =>
  Response.json({ message: 'Too often.' }, { status: 429, headers: { 'retry-after': '60' } })
