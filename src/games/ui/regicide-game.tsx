import { useState } from 'react'

import { ConfirmButton, GameFrame, ResultPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { newSeed } from '#/games/cards'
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
import { getProfile, recordResult, saveGame } from '#/lib/profile'
import { playCues } from '#/lib/sound'

import { RegicideBoard } from './regicide-board'

const MEDALS = ['Gold victory', 'Silver victory', 'Bronze victory']

/** One number per game, so records compare: enemies defeated, and 12 to 14 for a medal. */
const scoreOf = (view: RegicideView) =>
  defeatedCount(view) + (view.phase === 'won' ? 2 - view.jestersUsed : 0)
export const describeScore = (score: number) =>
  score >= ENEMIES ? (MEDALS[ENEMIES + 2 - score] ?? '') : `${score} of ${ENEMIES} royals defeated`

export function RegicideGame() {
  const [state, setState] = useState(() => getProfile().saves.regicide ?? createRegicide(newSeed()))
  const [round, setRound] = useState(0)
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
  function restart() {
    saveGame('regicide', null)
    withCardMotion(() => {
      setState(createRegicide(newSeed()))
      setRound(round + 1)
    })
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
            onConfirm={restart}
          />
        )
      }
    >
      <RegicideBoard
        key={round}
        view={view}
        seats={[]}
        onAction={play}
        result={
          over && (
            <ResultPanel
              won={view.phase === 'won'}
              title={
                view.phase === 'won' ? (MEDALS[view.jestersUsed] ?? 'Victory') : 'You have fallen'
              }
              actions={<Button onClick={restart}>Play again</Button>}
            >
              <p>
                {view.phase === 'won'
                  ? 'The last King is defeated and the realm is free.'
                  : `You could not pay for the hit. ${describeScore(defeatedCount(view))}.`}
              </p>
            </ResultPanel>
          )
        }
      />
    </GameFrame>
  )
}
