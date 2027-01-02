import { CardFace } from '#/components/card-face'
import { card } from '#/games/cards'
import { isCupView } from '#/games/cup'
import { goalFor, pointsOf } from '#/games/cuttle'
import { cuttleForAll } from '#/games/cuttle-cup'
import { outcome } from '#/games/duel'
import { t } from '#/lib/language'

import { CupEnding, seatOf, tellCup, withCup } from './cup-board'
import { captionOf, CuttleBoard, newsOf } from './cuttle-board'
import { allScores, cupOutcome, duelLook, lostTo } from './look-parts'
import { DuelEnding, tut } from './table-parts'

export const look = duelLook({
  viewSchema: cuttleForAll.viewSchema,
  actionSchema: cuttleForAll.actionSchema,
  outcomeOf: (view, alone) =>
    isCupView(view)
      ? cupOutcome(view, alone)
      : outcome(
          view.phase === 'over',
          view.winner === null || view.seats !== 4 ? view.winner : view.winner % 2,
          view.seats === 4 ? view.me % 2 : view.me,
        ),
  Board: withCup({
    Board: CuttleBoard,
    newsOf,
    score: (n) => `${n} ${n === 1 ? t('point', 'Punkt') : t('points', 'Punkte')}`,
  }),
  End: ({ view, nameOf, shared: _shared, ...end }) => {
    if (isCupView(view)) return <CupEnding {...end} view={view} nameOf={nameOf} game="cuttle" />
    const winner = view.winner === null ? null : view.players[view.winner]!
    const best = winner && [...winner.points].toSorted((a, b) => b.card.rank - a.card.rank)[0]
    return (
      <DuelEnding
        {...end}
        // Four play as two teams.
        {...lostTo(end.outcome, view.seats === 3 ? 3 : 2, view.winner, nameOf)}
        team={view.seats === 4}
        scores={allScores(view.players.length, view.me, nameOf, (seat) =>
          pointsOf(view.players[seat]!),
        )}
        hero={
          <CardFace card={best?.card ?? card(13, 'spades')} game="cuttle" className="shadow-lift" />
        }
      >
        <p>
          {winner
            ? t(
                `${nameOf(view.winner!)} needed ${goalFor(winner, view.seats)} points.`,
                `${tut(nameOf(view.winner!), 'brauchtest', 'brauchte')} ${goalFor(winner, view.seats)} Punkte.`,
              )
            : t(
                'The deck is empty and nobody plays any more.',
                'Das Deck ist leer, und niemand spielt mehr.',
              )}
        </p>
      </DuelEnding>
    )
  },
  tell: tellCup((before, view, nameOf) => newsOf(view, nameOf, before)),
  caption: (_, view, nameOf) =>
    !isCupView(view)
      ? captionOf(view, nameOf)
      : view.mine
        ? captionOf(view.mine.view, seatOf(view.mine, nameOf))
        : [''],
})
