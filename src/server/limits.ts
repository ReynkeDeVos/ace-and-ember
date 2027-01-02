/**
 * Whom a limit counts. All of a home share one IPv4 address, or the first half of their IPv6
 * addresses. It is never logged or stored.
 */
export function visitorOf(request: Request): string {
  const address = request.headers.get('cf-connecting-ip') ?? ''
  if (!address.includes(':')) return address
  // "::" stands for as many zeros as are missing, and they can lie in the first half.
  const [front = [], back = []] = address.split('::').map((part) => part.split(':'))
  const zeros = Array.from({ length: 8 - front.length - back.length }, () => '0')
  return [...front, ...zeros, ...back].slice(0, 4).join(':')
}

/** The header tells the page that a minute is enough, and not that the free share of the day is gone. */
export const tooOften = () =>
  Response.json({ message: 'Too often.' }, { status: 429, headers: { 'retry-after': '60' } })
