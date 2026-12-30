import { createFileRoute } from '@tanstack/react-router'

import { ScoundrelGame } from '#/games/ui/scoundrel-game'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/scoundrel')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Scoundrel | Ace & Ember' }] }),
  component: ScoundrelGame,
})
