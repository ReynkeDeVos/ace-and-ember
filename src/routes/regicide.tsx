import { createFileRoute } from '@tanstack/react-router'

import { RegicideGame } from '#/games/ui/regicide-game'

// The running game lives on the phone, so only the phone can draw it.
export const Route = createFileRoute('/regicide')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Regicide | Ace & Ember' }] }),
  component: RegicideGame,
})
