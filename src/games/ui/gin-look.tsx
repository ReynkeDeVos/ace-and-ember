import { CardFace } from '#/components/card-face'
import { card } from '#/games/cards'
import { outcome } from '#/games/duel'
import { finalScore, ginActionSchema, type GinAction, type GinView } from '#/games/gin'
import { ginForAll, TEAM_TARGET, teamOf, type GinTeamsView } from '#/games/gin-teams'
import { t } from '#/lib/language'

import { GinBoard, newsOf, resultText } from './gin-board'
import { GinTeamsBoard, teamName } from './gin-teams-board'
import { allScores, duelLook, lostTo } from './look-parts'
import { DuelEnding, type BoardProps } from './table-parts'

export const look = duelLook({
  viewSchema: ginForAll.viewSchema,
  actionSchema: ginActionSchema,
  outcomeOf: (view) =>
    outcome(view.phase === 'over', view.winner, 'teams' in view ? teamOf(view.me) : view.me),
  Board: ({ view, ...props }: BoardProps<GinView | GinTeamsView, GinAction>) =>
    'teams' in view ? (
      <GinTeamsBoard {...props} view={view} />
    ) : (
      <GinBoard {...props} view={view} />
    ),
  End: ({ view, nameOf, shared: _shared, ...end }) =>
    'teams' in view ? (
      <DuelEnding
        {...end}
        team
        last={t(`${TEAM_TARGET} points were the goal.`, `${TEAM_TARGET} Punkte waren das Ziel.`)}
        scores={allScores(
          2,
          teamOf(view.me),
          (team) => teamName(team, view.me, nameOf),
          (team) => view.scores[team]!,
        )}
        hero={
          <CardFace card={view.hand.top ?? card(1, 'spades')} game="gin" className="shadow-lift" />
        }
      />
    ) : (
      <DuelEnding
        {...end}
        {...lostTo(end.outcome, view.scores.length, view.winner, nameOf)}
        last={resultText(view, nameOf)}
        scores={allScores(
          view.scores.length,
          view.me,
          nameOf,
          (seat) => finalScore(view, seat).total,
        )}
        hero={<CardFace card={view.top ?? card(1, 'spades')} game="gin" className="shadow-lift" />}
      >
        <table className="mx-auto text-left text-lg">
          <thead>
            <tr className="text-base">
              {['', t('Hands', 'Hände'), t('Game', 'Spiel'), t('Boxes', 'Boxen')].map((head) => (
                <th key={head} className="px-2.5 font-medium">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.scores.map((_, seat) => {
              const sum = finalScore(view, seat)
              return (
                // oxlint-disable-next-line react/no-array-index-key
                <tr key={seat} className="lining-nums tabular-nums">
                  <th className="max-w-28 truncate px-2.5">{nameOf(seat)}</th>
                  <td className="px-2.5">{sum.hands}</td>
                  <td className="px-2.5">{sum.game}</td>
                  <td className="px-2.5">{sum.box}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {view.scores.some((_, seat) => finalScore(view, seat).double) && (
          <p>{t('Shutout: everything counts double.', 'Zu null gewonnen: Alles zählt doppelt.')}</p>
        )}
      </DuelEnding>
    ),
  tell: (before, view, nameOf) =>
    'teams' in view
      ? newsOf(
          view.hand,
          (seat) => nameOf(view.at[seat] ?? seat),
          before && 'teams' in before ? before.hand : null,
        )
      : newsOf(view, nameOf, before && !('teams' in before) ? before : null),
  caption: null,
})
