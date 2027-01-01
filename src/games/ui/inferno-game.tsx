import { CardFace } from '#/components/card-face'
import { Ending, Hero, ToAllGames } from '#/components/ending'
import { Button } from '#/components/ui/button'
import { cardName, newSeed } from '#/games/cards'
import { infernoCues } from '#/games/cues'
import {
  createInferno,
  defeatedCount,
  ENEMIES,
  playInferno,
  royalJoins,
  SOLO_JESTERS,
  viewFor,
  type InfernoAction,
  type InfernoView,
} from '#/games/inferno'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { getProfile, recordResult, saveGame, updateProfile, useSavedGame } from '#/lib/profile'
import { useReplay } from '#/lib/replay'
import { playCues } from '#/lib/sound'
import { useRounds } from '#/lib/use-rounds'

import { InfernoBoard, lastWords } from './inferno-board'
import { HelperChoice } from './inferno-choices'
import { SoloFrame } from './solo'
import { you } from './table-parts'
import { looksSame, tableTale } from './table-tale'

const medals = () => [
  t('Gold victory', 'Sieg in Gold'),
  t('Silver victory', 'Sieg in Silber'),
  t('Bronze victory', 'Sieg in Bronze'),
]

/** One number per game, so records compare: enemies defeated, and 15 to 17 for a medal. */
const scoreOf = (view: InfernoView) =>
  defeatedCount(view) + (view.phase === 'won' ? SOLO_JESTERS - view.jestersUsed : 0)
export const describeScore = (score: number) =>
  score >= ENEMIES
    ? (medals()[ENEMIES + SOLO_JESTERS - score] ?? '')
    : t(`${score} of ${ENEMIES} royals defeated`, `${score} von ${ENEMIES} Adligen besiegt`)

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
    if (ended) recordResult('inferno', next.phase === 'won', scoreOf(viewFor(next, 0)))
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
            <Ending
              won={view.phase === 'won'}
              title={
                view.phase === 'won'
                  ? (medals()[view.jestersUsed] ?? t('Victory', 'Sieg'))
                  : t('You have fallen', 'Du bist gefallen')
              }
              last={lastWords(view)}
              hero={
                <Hero won={view.phase === 'won'}>
                  <CardFace card={view.enemy} game="inferno" className="shadow-lift" />
                </Hero>
              }
              actions={
                <>
                  <ToAllGames />
                  <Button size="large" onClick={onRestart}>
                    {t('Play again', 'Noch einmal')}
                  </Button>
                </>
              }
            >
              <p>
                {view.phase === 'won'
                  ? t(
                      'The last King is defeated and the fire goes out.',
                      'Der letzte König ist besiegt und das Feuer erlischt.',
                    )
                  : t(
                      `The ${cardName(view.enemy)} was too strong. ${describeScore(defeatedCount(view))}.`,
                      `${cardName(view.enemy)} war zu stark. ${describeScore(defeatedCount(view))}.`,
                    )}
              </p>
            </Ending>
          )
        }
      />
    </SoloFrame>
  )
}
