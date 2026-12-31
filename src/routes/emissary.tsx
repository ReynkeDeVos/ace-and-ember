import { createFileRoute } from '@tanstack/react-router'

import { EmissaryGame } from '#/games/ui/emissary-game'
import { profileReady } from '#/lib/profile'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/emissary')({
  ssr: false,
  beforeLoad: profileReady,
  head: () => ({ meta: [{ title: 'The Emissary | Ace & Ember' }] }),
  component: EmissaryGame,
})
