import { cn } from 'cn'

import { outcome } from '#/games/duel'
import { duelsActionSchema, duelsViewSchema } from '#/games/duels'
import { t } from '#/lib/language'

import { DuelsBoard, heroName, lifeOf, newsOf } from './duels-board'
import { duelLook } from './look-parts'
import { does, DuelEnding, tut } from './table-parts'

export const look = duelLook({
  viewSchema: duelsViewSchema,
  actionSchema: duelsActionSchema,
  outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
  Board: DuelsBoard,
  End: ({ view, nameOf: _nameOf, ...end }) => {
    const won = view.winner === view.me
    const { hero } = won ? view.mine : view.theirs
    return (
      <DuelEnding
        {...end}
        scores={[
          { value: lifeOf(view.mine), label: heroName(view.mine) },
          { value: lifeOf(view.theirs), label: heroName(view.theirs) },
        ]}
        hero={
          <img
            src={`/art/duels/${hero}${won ? '' : '-dark'}.webp`}
            alt=""
            className={cn(
              'size-full rounded-card shadow-lift',
              won ? 'bg-paper object-contain p-1' : 'object-cover',
            )}
          />
        }
      >
        <p>
          {won
            ? t(
                `${heroName(view.theirs)} has no card left.`,
                `${heroName(view.theirs)} hat keine Karte mehr.`,
              )
            : t('You have no card left.', 'Du hast keine Karte mehr.')}
        </p>
      </DuelEnding>
    )
  },
  tell: (before, view, nameOf) => {
    const turn = before?.turn
    return (
      newsOf(view, nameOf) ||
      (turn !== undefined && turn !== view.turn
        ? t(
            `${does(nameOf(turn), 'end')} the turn.`,
            `${tut(nameOf(turn), 'beendest', 'beendet')} den Zug.`,
          )
        : t('The duel goes on.', 'Das Duell geht weiter.'))
    )
  },
  caption: null,
})
