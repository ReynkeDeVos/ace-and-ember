import { createFileRoute } from '@tanstack/react-router'

import { InfernoGame } from '#/games/ui/inferno-game'
import { profileReady } from '#/lib/profile'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/inferno')({
  ssr: false,
  beforeLoad: profileReady,
  head: () => ({ meta: [{ title: 'Regicide: Inferno | Ace & Ember' }] }),
  component: InfernoGame,
})
