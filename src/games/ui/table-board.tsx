import { CardFace } from '#/components/card-face'
import { Ending, Hero } from '#/components/ending'
import type { TableGame } from '#/games/catalog'
import { defeatedCount, ENEMIES, regicideViewSchema, type Signal } from '#/games/regicide'
import { t } from '#/lib/language'

import { DUEL_TABLES, type DuelTableProps } from './duel-tables'
import { lastWords, RegicideBoard } from './regicide-board'
import { Spotlight, type Spot } from './spotlight'
import { namesOf } from './table-parts'

/** The board of any game for a table, with its last scene, and the cards somebody else plays now. */
export function TableBoard({
  game,
  onSignal,
  spot,
  onSkip,
  ...props
}: DuelTableProps & {
  game: TableGame
  onSignal?: (signal: Signal) => void
  spot?: Spot | null
  onSkip?: () => void
}) {
  const Duel = game === 'regicide' ? null : DUEL_TABLES[game]
  return (
    <>
      {Duel ? <Duel {...props} /> : <RegicideTable {...props} onSignal={onSignal} />}
      {spot && (
        // It is never your own move, so the seat of the player does not matter.
        <Spotlight game={game} spot={spot} nameOf={namesOf(props.seats, -1)} onSkip={onSkip} />
      )}
    </>
  )
}

function RegicideTable({
  view: seen,
  moves: _moves,
  actions,
  ...props
}: DuelTableProps & { onSignal?: (signal: Signal) => void }) {
  const view = regicideViewSchema.safeParse(seen).data
  if (!view) return null
  const won = view.phase === 'won'
  return (
    <RegicideBoard
      {...props}
      view={view}
      result={
        (won || view.phase === 'lost') && (
          <Ending
            won={won}
            title={
              won
                ? t('The realm is free', 'Das Reich ist frei')
                : t('All have fallen', 'Alle sind gefallen')
            }
            last={lastWords(view)}
            hero={
              <Hero won={won}>
                <CardFace card={view.enemy} game="regicide" className="shadow-lift" />
              </Hero>
            }
            actions={actions}
          >
            <p>
              {won
                ? t(
                    'You defeated the last King together.',
                    'Ihr habt den letzten König gemeinsam besiegt.',
                  )
                : t(
                    `${defeatedCount(view)} of ${ENEMIES} royals defeated.`,
                    `${defeatedCount(view)} von ${ENEMIES} Adligen besiegt.`,
                  )}
            </p>
            {props.notice && <p className="font-bold text-light">{props.notice}</p>}
          </Ending>
        )
      }
    />
  )
}
