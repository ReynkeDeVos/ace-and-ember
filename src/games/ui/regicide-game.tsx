import { useState } from 'react'

import { CardFace } from '#/components/card-face'
import { Ending, Hero } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, newSeed } from '#/games/cards'
import { regicideCues } from '#/games/cues'
import {
  createRegicide,
  defeatedCount,
  ENEMIES,
  playRegicide,
  royalJoins,
  viewFor,
  type RegicideAction,
  type RegicideView,
} from '#/games/regicide'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { recordResult, saveGame, useSavedGame } from '#/lib/profile'
import { playCues } from '#/lib/sound'

import { lastWords, RegicideBoard } from './regicide-board'

const MEDALS = ['Gold victory', 'Silver victory', 'Bronze victory']

/** One number per game, so records compare: enemies defeated, and 12 to 14 for a medal. */
const scoreOf = (view: RegicideView) =>
  defeatedCount(view) + (view.phase === 'won' ? 2 - view.jestersUsed : 0)
export const describeScore = (score: number) =>
  score >= ENEMIES ? (MEDALS[ENEMIES + 2 - score] ?? '') : `${score} of ${ENEMIES} royals defeated`

export function RegicideGame() {
  const [round, setRound] = useState(0)
  return (
    <Game
      key={round}
      onRestart={() => {
        saveGame('regicide', null)
        withCardMotion(() => setRound(round + 1))
      }}
    />
  )
}

function Game({ onRestart }: { onRestart: () => void }) {
  const [state, setState] = useSavedGame('regicide', () => createRegicide(newSeed()))
  const view = viewFor(state, 0)
  const over = view.phase === 'won' || view.phase === 'lost'

  function play(action: RegicideAction) {
    if (changeWaits()) return
    const result = playRegicide(state, action)
    if (!result.ok) return
    const next = result.state
    playCues(regicideCues(next))
    const ended = next.phase === 'won' || next.phase === 'lost'
    saveGame('regicide', ended ? null : next)
    if (ended) recordResult('regicide', next.phase === 'won', scoreOf(viewFor(next, 0)))
    withCardMotion(() => setState(next), royalJoins(next.events) ? 'exact' : undefined)
  }

  return (
    <GameFrame
      game="regicide"
      menu={
        !over && (
          <ConfirmButton
            label="Start a new game"
            title="Leave this game?"
            description="The current game is lost and does not count for your record."
            confirm="Start over"
            onConfirm={onRestart}
          />
        )
      }
    >
      <RegicideBoard
        view={view}
        seats={[]}
        onAction={play}
        result={
          over && (
            <Ending
              won={view.phase === 'won'}
              title={
                view.phase === 'won' ? (MEDALS[view.jestersUsed] ?? 'Victory') : 'You have fallen'
              }
              last={lastWords(view)}
              hero={
                <Hero won={view.phase === 'won'}>
                  <CardFace card={view.enemy} game="regicide" className="shadow-lift" />
                </Hero>
              }
              actions={
                <Button size="large" onClick={onRestart}>
                  Play again
                </Button>
              }
            >
              <p>
                {view.phase === 'won'
                  ? 'The last King is defeated and the realm is free.'
                  : `The ${cardName(view.enemy)} was too strong. ${describeScore(defeatedCount(view))}.`}
              </p>
            </Ending>
          )
        }
      />
    </GameFrame>
  )
}
