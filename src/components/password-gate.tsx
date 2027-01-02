import type { ReactNode } from 'react'

import { GameFrame } from '#/components/game-frame'
import { PaperEdge } from '#/components/paper-edge'
import { PasswordForm, whyLocked } from '#/components/password'
import { GAME_INFO, type GameId } from '#/games/catalog'
import { useLock } from '#/lib/lock'

/** Stands before the table of a locked game, also for a friend who comes by a link. */
export function PasswordGate({ game, children }: { game: GameId; children: ReactNode }) {
  if (!useLock(game)) return children
  return (
    <GameFrame game={game} scrolls>
      <main className="mt-auto">
        <div className="px-5 pb-5 short:pb-3">
          <h2 className="text-5xl short:text-4xl">{GAME_INFO[game].name}</h2>
          <p className="mt-2 text-lg">{whyLocked()}</p>
        </div>
        <PaperEdge className="text-panel" />
        <div className="bg-panel px-5 pt-3 pb-safe">
          <PasswordForm />
        </div>
      </main>
    </GameFrame>
  )
}
