import { scoreOf } from '#/games/best-score'
import { newSeed } from '#/games/cards'
import { infernoCues } from '#/games/cues'
import {
  createInferno,
  defeatedCount,
  ENEMIES,
  playInferno,
  royalJoins,
  viewFor,
  type InfernoAction,
} from '#/games/inferno'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { getProfile, recordResult, saveGame, updateProfile, useSavedGame } from '#/lib/profile'
import { useReplay } from '#/lib/replay'
import { playCues } from '#/lib/sound'
import { useRounds } from '#/lib/use-rounds'

import { InfernoBoard, lastWords } from './inferno-board'
import { HelperChoice } from './inferno-choices'
import { RoyalEnding, royalsBeaten } from './royal-parts'
import { SoloFrame } from './solo'
import { you } from './table-parts'
import { looksSame, tableTale } from './table-tale'

export function InfernoGame() {
  const [round, restart] = useRounds('inferno')
  return <Game key={round} onRestart={restart} />
}

function Game({ onRestart }: { onRestart: () => void }) {
  const [state, setState] = useSavedGame('inferno', () =>
    createInferno(newSeed(), 1, getProfile().helpers),
  )
  const view = viewFor(state, 0)
  const replay = useReplay(
    view,
    (before, after) => tableTale('inferno', before, after, you),
    looksSame,
  )
  const over = view.phase === 'won' || view.phase === 'lost'

  function play(action: InfernoAction) {
    if (changeWaits()) return
    const result = playInferno(state, 0, action)
    if (!result.ok) return
    const next = result.state
    playCues(infernoCues(null, next))
    const ended = next.phase === 'won' || next.phase === 'lost'
    saveGame('inferno', ended ? null : next)
    if (ended)
      recordResult('inferno', next.phase === 'won', scoreOf(next, defeatedCount(viewFor(next, 0))))
    withCardMotion(() => setState(next), { beat: royalJoins(next.events) ? 'exact' : undefined })
  }

  return (
    <SoloFrame game="inferno" what="game" over={over} replay={replay} onRestart={onRestart}>
      <InfernoBoard
        view={replay.shown}
        seats={[]}
        onAction={play}
        setup={
          // Every move leaves a trace, so without one nobody has played yet.
          view.events.length === 0 && (
            <HelperChoice
              suits={view.helpers.flatMap(({ suit }) => suit ?? [])}
              onDeal={(helpers) => {
                updateProfile({ helpers })
                onRestart()
              }}
            />
          )
        }
        result={
          over && (
            <RoyalEnding
              game="inferno"
              view={view}
              beaten={royalsBeaten(defeatedCount(view), ENEMIES)}
              last={lastWords(view)}
              wonText={t(
                'The last King is defeated and the fire goes out.',
                'Der letzte König ist besiegt und das Feuer erlischt.',
              )}
              onRestart={onRestart}
            />
          )
        }
      />
    </SoloFrame>
  )
}
