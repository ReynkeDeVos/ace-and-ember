import { CardFace } from '#/components/card-face'
import { crownActionSchema, crownViewSchema, royalCard } from '#/games/crown'
import { outcome } from '#/games/duel'
import { t } from '#/lib/language'

import { CrownBoard, newsOf } from './crown-board'
import { duelLook } from './look-parts'
import { DuelEnding } from './table-parts'

export const look = duelLook({
  viewSchema: crownViewSchema,
  actionSchema: crownActionSchema,
  outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
  Board: CrownBoard,
  End: ({ view, nameOf: _nameOf, ...end }) => (
    <DuelEnding
      {...end}
      scores={[
        {
          value: view.round,
          label: view.round === 1 ? t('round', 'Runde') : t('rounds', 'Runden'),
        },
      ]}
      hero={
        <CardFace
          card={royalCard(end.outcome === 'lost' ? view.theirs : view.mine)}
          game="crown"
          foe={end.outcome === 'lost'}
          className="shadow-lift"
        />
      }
    >
      <p>
        {end.outcome === 'draw'
          ? t('Both Kings fall in the same moment.', 'Beide Könige fallen im selben Augenblick.')
          : end.outcome === 'won'
            ? t('Your house still stands.', 'Dein Haus steht noch.')
            : t('Your house has fallen.', 'Dein Haus ist gefallen.')}
      </p>
    </DuelEnding>
  ),
  tell: newsOf,
  caption: null,
})
