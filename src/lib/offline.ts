import { FIVE_SUITS, joker, range, SUITS, type AnyCard } from '#/games/cards'
import { artFor, figureFor, type GameId } from '#/games/catalog'

const isPossible = () => import.meta.env.PROD && 'serviceWorker' in navigator

/** Asks the worker in `src/offline` to keep pictures. It knows itself which ones exist. */
async function keep(game: GameId | null, paths: () => (string | null)[]) {
  if (!isPossible()) return
  // Private windows can refuse it. Then the site needs a connection, as before.
  const worker = await navigator.serviceWorker.ready.catch(() => null)
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- only a window has one
  worker?.active?.postMessage({ game, paths: paths() })
}

/** What the page has loaded, also before the worker was there. */
const seen = () =>
  performance.getEntriesByType('resource').map(({ name }) => new URL(name).pathname)

/** Runs once in the browser. It waits until the page stands, so it does not make the page slower. */
export function startOffline() {
  const timer = setTimeout(() => {
    if (!isPossible()) return
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    void keep(null, seen)
  }, 3000)
  return () => clearTimeout(timer)
}

/** Keeps all pictures of an open game. Whoever only looks in for a moment loads nothing more. */
export function keepGame(game: GameId) {
  const timer = setTimeout(() => {
    const suits = game === 'inferno' ? FIVE_SUITS : SUITS
    const cards: AnyCard[] = suits.flatMap((suit) =>
      range(1, 13).map((rank) => ({ id: `${suit}-${rank}`, rank, suit })),
    )
    void keep(game, () =>
      // Many games borrow figures from others.
      [...cards, joker()].flatMap((card) =>
        [false, true].flatMap((foe) => [figureFor(game, card, foe), artFor(game, card, foe)]),
      ),
    )
  }, 5000)
  return () => clearTimeout(timer)
}
