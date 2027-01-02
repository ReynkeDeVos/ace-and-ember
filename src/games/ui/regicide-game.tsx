import { scoreOf } from '#/games/best-score'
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
} from '#/games/regicide'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { recordResult, saveGame, useSavedGame } from '#/lib/profile'
import { useReplay } from '#/lib/replay'
import { playCues } from '#/lib/sound'
import { useRounds } from '#/lib/use-rounds'

import { lastWords, RegicideBoard } from './regicide-board'
import { RoyalEnding, royalsBeaten } from './royal-parts'
import { SoloFrame } from './solo'
import { you } from './table-parts'
import { looksSame, tableTale } from './table-tale'

export function RegicideGame() {
  const [round, restart] = useRounds('regicide')
  return <Game key={round} onRestart={restart} />
}

function Game({ onRestart }: { onRestart: () => void }) {
  const [state, setState] = useSavedGame('regicide', () => createRegicide(newSeed()))
  const view = viewFor(state, 0)
  const replay = useReplay(
    view,
    (before, after) => tableTale('regicide', before, after, you),
    looksSame,
  )
  const over = view.phase === 'won' || view.phase === 'lost'

  function play(action: RegicideAction) {
    if (changeWaits()) return
    const result = playRegicide(state, action)
    if (!result.ok) return
    const next = result.state
    playCues(regicideCues(next))
    const ended = next.phase === 'won' || next.phase === 'lost'
    saveGame('regicide', ended ? null : next)
    if (ended)
      recordResult('regicide', next.phase === 'won', scoreOf(next, defeatedCount(viewFor(next, 0))))
    withCardMotion(() => setState(next), { beat: royalJoins(next.events) ? 'exact' : undefined })
  }

  return (
    <SoloFrame game="regicide" what="game" over={over} replay={replay} onRestart={onRestart}>
      <RegicideBoard
        view={replay.shown}
        seats={[]}
        onAction={play}
        result={
          over && (
            <RoyalEnding
              game="regicide"
              view={view}
              beaten={royalsBeaten(defeatedCount(view), ENEMIES)}
              last={lastWords(view)}
              wonText={t(
                'The last King is defeated and the realm is free.',
                'Der letzte König ist besiegt und das Reich ist frei.',
              )}
              onRestart={onRestart}
            />
          )
        }
      />
    </SoloFrame>
  )
}
