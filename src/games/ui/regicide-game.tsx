import { CardFace } from '#/components/card-face'
import { Ending, Hero, ToAllGames } from '#/components/ending'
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
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { recordResult, saveGame, useSavedGame } from '#/lib/profile'
import { playCues } from '#/lib/sound'
import { useRounds } from '#/lib/use-rounds'

import { lastWords, RegicideBoard } from './regicide-board'

const medals = () => [
  t('Gold victory', 'Sieg in Gold'),
  t('Silver victory', 'Sieg in Silber'),
  t('Bronze victory', 'Sieg in Bronze'),
]

/** One number per game, so records compare: enemies defeated, and 12 to 14 for a medal. */
const scoreOf = (view: RegicideView) =>
  defeatedCount(view) + (view.phase === 'won' ? 2 - view.jestersUsed : 0)
export const describeScore = (score: number) =>
  score >= ENEMIES
    ? (medals()[ENEMIES + 2 - score] ?? '')
    : t(`${score} of ${ENEMIES} royals defeated`, `${score} von ${ENEMIES} Adligen besiegt`)

export function RegicideGame() {
  const [round, restart] = useRounds('regicide')
  return <Game key={round} onRestart={restart} />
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
            label={t('Start a new game', 'Neues Spiel beginnen')}
            title={t('Leave this game?', 'Dieses Spiel verlassen?')}
            description={t(
              'The current game is lost and does not count for your record.',
              'Das laufende Spiel ist verloren und zählt nicht für deine Rekorde.',
            )}
            confirm={t('Start over', 'Neu beginnen')}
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
                view.phase === 'won'
                  ? (medals()[view.jestersUsed] ?? t('Victory', 'Sieg'))
                  : t('You have fallen', 'Du bist gefallen')
              }
              last={lastWords(view)}
              hero={
                <Hero won={view.phase === 'won'}>
                  <CardFace card={view.enemy} game="regicide" className="shadow-lift" />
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
                      'The last King is defeated and the realm is free.',
                      'Der letzte König ist besiegt und das Reich ist frei.',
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
    </GameFrame>
  )
}
