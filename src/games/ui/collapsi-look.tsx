import { collapsiActionSchema, collapsiViewSchema, type CollapsiView } from '#/games/collapsi'
import { outcome } from '#/games/duel'
import { t } from '#/lib/language'

import { CollapsiBoard, newsOf, placeOf } from './collapsi-board'
import { allScores, duelLook, lostTo, wonBy } from './look-parts'
import { DuelEnding } from './table-parts'

const standing = ({ tiles }: CollapsiView) => tiles.filter(({ down }) => !down).length

export const look = duelLook({
  viewSchema: collapsiViewSchema,
  actionSchema: collapsiActionSchema,
  outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
  Board: CollapsiBoard,
  End: ({ view, nameOf, shared, ...end }) => (
    <DuelEnding
      {...end}
      {...lostTo(end.outcome, view.seats, view.winner, nameOf)}
      {...(shared && wonBy(nameOf(view.winner ?? view.me)))}
      scores={
        view.options.match
          ? allScores(view.scores.length, view.me, nameOf, (seat) => view.scores[seat]!)
          : [{ value: standing(view), label: t('stones still stand', 'Steine stehen noch') }]
      }
      hero={
        <img
          src={`/art/collapsi/pawn-${(view.winner ?? view.me) + 1}.webp`}
          alt=""
          className="size-full rounded-card bg-paper object-contain p-1 shadow-lift"
        />
      }
    >
      {end.outcome === 'lost' && view.seats > 2 && !view.options.match && (
        <p>
          {t(
            `You finish in place ${placeOf(view, view.me)}.`,
            `Du kommst auf Platz ${placeOf(view, view.me)}.`,
          )}
        </p>
      )}
    </DuelEnding>
  ),
  tell: (before, view, nameOf) => newsOf(view, nameOf, before),
  caption: null,
})
