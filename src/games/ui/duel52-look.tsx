import { CardFace } from '#/components/card-face'
import { card } from '#/games/cards'
import { isCupView } from '#/games/cup'
import { outcome } from '#/games/duel'
import { sideOf } from '#/games/duel52'
import { duel52ForAll } from '#/games/duel52-cup'
import { t } from '#/lib/language'

import { CupEnding, tellCup, withCup } from './cup-board'
import { Duel52Board, newsOf } from './duel52-board'
import { teamName } from './gin-teams-board'
import { allScores, cupOutcome, duelLook, lostTo, type NameOf } from './look-parts'
import { DuelEnding } from './table-parts'

/** Whoever plays both sides has a side to bet on, but no seat. */
const nameOfSide: NameOf = (seat) => t(`Side ${seat + 1}`, `Seite ${seat + 1}`)

export const look = duelLook({
  viewSchema: duel52ForAll.viewSchema,
  actionSchema: duel52ForAll.actionSchema,
  outcomeOf: (view, alone) =>
    isCupView(view)
      ? cupOutcome(view, alone)
      : outcome(
          view.phase === 'over',
          view.winner,
          view.options.solo ? (view.bet ?? 0) : sideOf(view, view.me),
        ),
  Board: withCup({
    Board: Duel52Board,
    newsOf,
    score: (n) => `${n} ${n === 1 ? t('lane', 'Bahn') : t('lanes', 'Bahnen')}`,
  }),
  End: ({ view, nameOf, shared: _shared, ...end }) => {
    if (isCupView(view)) return <CupEnding {...end} view={view} nameOf={nameOf} game="duel52" />
    const units = view.winner === null ? [] : view.lanes.flatMap((sides) => sides[view.winner!]!)
    const best = units.find((unit) => unit.open && unit.card)?.card
    const { solo } = view.options
    return (
      <DuelEnding
        {...end}
        team={view.seats === 4}
        title={
          solo && view.winner !== null
            ? end.outcome === 'won'
              ? t('You bet well', 'Gut gewettet')
              : t('You bet on the wrong side', 'Auf die falsche Seite gewettet')
            : undefined
        }
        {...lostTo(end.outcome, view.seats === 3 ? 3 : 2, view.winner, nameOf)}
        scores={allScores(
          view.seats === 3 ? 3 : 2,
          solo ? (view.bet ?? 0) : sideOf(view, view.me),
          (side) =>
            solo
              ? t(`Side ${side + 1}`, `Seite ${side + 1}`)
              : view.seats === 4
                ? teamName(side, view.me, nameOf)
                : nameOf(side),
          (side) => view.won.filter((winner) => winner === side).length,
        )}
        hero={<CardFace card={best ?? card(13, 'spades')} game="duel52" className="shadow-lift" />}
      >
        <p>
          {t(
            `${view.won.length} lanes were fought for.`,
            `Gekämpft wurde um ${view.won.length} Bahnen.`,
          )}
        </p>
      </DuelEnding>
    )
  },
  tell: tellCup((before, view, nameOf) =>
    newsOf(view, view.options.solo ? nameOfSide : nameOf, before),
  ),
  caption: null,
})
