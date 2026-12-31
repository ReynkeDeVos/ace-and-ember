import { createFileRoute } from '@tanstack/react-router'

import { DeadGame } from '#/games/ui/dead-game'
import { profileReady } from '#/lib/profile'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/dead')({
  ssr: false,
  beforeLoad: profileReady,
  head: () => ({ meta: [{ title: 'Dead Center | Ace & Ember' }] }),
  component: DeadGame,
})
