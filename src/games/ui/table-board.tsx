import { CardFace } from '#/components/card-face'
import { Ending, Hero } from '#/components/ending'
import type { TableGame } from '#/games/catalog'
import { defeatedCount, ENEMIES, regicideViewSchema, type Signal } from '#/games/regicide'
import { t } from '#/lib/language'

import { DUEL_TABLES, type DuelTableProps } from './duel-tables'
import { lastWords, RegicideBoard } from './regicide-board'

/** The board of any game for a table, with its last scene. */
export function TableBoard({
  game,
  onSignal,
  ...props
}: DuelTableProps & { game: TableGame; onSignal?: (signal: Signal) => void }) {
  if (game === 'regicide') return <RegicideTable {...props} onSignal={onSignal} />
  const Duel = DUEL_TABLES[game]
  return <Duel {...props} />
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
