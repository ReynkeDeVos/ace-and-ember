import { createFileRoute } from '@tanstack/react-router'

import { Duel52Game } from '#/games/ui/duel52-game'
import { profileReady } from '#/lib/profile'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/duel52')({
  ssr: false,
  beforeLoad: profileReady,
  head: () => ({ meta: [{ title: 'Duel 52 | Ace & Ember' }] }),
  component: Duel52Game,
})
