import { createFileRoute } from '@tanstack/react-router'

import { CaptureGame } from '#/games/ui/capture-game'
import { profileReady } from '#/lib/profile'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/capture')({
  ssr: false,
  beforeLoad: profileReady,
  head: () => ({ meta: [{ title: 'Card Capture | Ace & Ember' }] }),
  component: CaptureGame,
})
