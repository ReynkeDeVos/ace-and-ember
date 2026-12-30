import { createFileRoute } from '@tanstack/react-router'

import { LoopGame } from '#/games/ui/loop-game'
import { profileReady } from '#/lib/profile'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/loop')({
  ssr: false,
  beforeLoad: profileReady,
  head: () => ({ meta: [{ title: 'Loot the Loop | Ace & Ember' }] }),
  component: LoopGame,
})
