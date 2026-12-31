import { createFileRoute } from '@tanstack/react-router'

import { TreasureGame } from '#/games/ui/treasure-game'
import { profileReady } from '#/lib/profile'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/treasure')({
  ssr: false,
  beforeLoad: profileReady,
  head: () => ({ meta: [{ title: 'Treasure, in Spades | Ace & Ember' }] }),
  component: TreasureGame,
})
