import { cn } from 'cn'

import { CardFace } from '#/components/card-face'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import type { GinAction, GinResult } from '#/games/gin'
import { TEAM_TARGET, teamOf, type GinTeamsView } from '#/games/gin-teams'
import { capital, t } from '#/lib/language'

import { GinBoard } from './gin-board'
import { does, tut, namesOf, type BoardProps } from './table-parts'

/** The two of a team, you first. */
export const teamName = (team: number, me: number, nameOf: (seat: number) => string) => {
  const pair = [team, team + 2]
  return (pair[1] === me ? pair.toReversed() : pair).map(nameOf).join(t(' and ', ' und '))
}
const handText = (
  { winner, points }: GinResult,
  at: readonly number[],
  nameOf: (seat: number) => string,
) =>
  winner === null
    ? t('this hand doesn’t count', 'diese Runde zählt nicht')
    : t(
        `${does(nameOf(at[winner]!), 'get')} ${points}`,
        `${tut(nameOf(at[winner]!), 'bekommst', 'bekommt')} ${points}`,
      )

/** Your own hand, with the points of the teams above it and news from the other hand. */
export function GinTeamsBoard({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
}: BoardProps<GinTeamsView, GinAction>) {
  const { at, hand, across, me, gain } = view
  const nameOf = namesOf(seats, me)
  const rival = at.find((seat) => seat !== me)!
  const partner = (me + 2) % 4
  /** The two beside you are heard from the line that tells about them. */
  const voice = (seat: number) => <span data-voice={nameOf(seat)}>{nameOf(seat)}</span>
  const other = across.at.find((seat) => seat !== partner)!
  const done = hand.result
  return (
    <GinBoard
      view={hand}
      moves={moves}
      seats={at.map((seat) => seats[seat]!)}
      notice={notice}
      onAction={onAction}
      head={
        <>
          <ul className="flex shrink-0 gap-2 px-3 pb-1.5 mat:px-0 mat:wide:flex-col-reverse">
            {[teamOf(me), 1 - teamOf(me)].map((team) => {
              const place = at.findIndex((seat) => teamOf(seat) === team)
              const plays = !done && hand.turn === place
              const offline = [team, team + 2].filter((seat) => !seats[seat]?.online)
              return (
                <li
                  key={team}
                  aria-current={plays}
                  data-pile={`seat-${place}`}
                  data-holds={place === hand.me ? undefined : hand.handCounts[place]}
                  data-voice={team === teamOf(me) ? undefined : nameOf(rival)}
                  className={cn(
                    'min-w-0 flex-1 rounded-sm px-2 py-1 text-base leading-tight transition-colors duration-200',
                    plays ? 'bg-paper text-ink' : 'bg-panel text-paper',
                  )}
                >
                  <span className="block truncate font-extrabold">
                    {teamName(team, me, nameOf)}
                  </span>
                  <span className="block truncate">
                    {offline.length > 0 ? (
                      t(
                        `${offline.map(nameOf).join(' and ')} offline`,
                        `${offline.map(nameOf).join(' und ')} offline`,
                      )
                    ) : (
                      <>
                        <strong className="lining-nums">{view.scores[team]}</strong>{' '}
                        {t('of', 'von')} {TEAM_TARGET}
                      </>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
          <p
            data-across=""
            className="flex min-h-9 shrink-0 items-center gap-2 px-3 pb-1.5 text-base leading-tight mat:px-0 mat:pb-0"
          >
            {across.top && !across.result && (
              <span className="h-7.5 w-5.5 shrink-0" aria-hidden="true">
                <CardFace card={across.top} game="gin" />
              </span>
            )}
            <span className="min-w-0 wrap-anywhere">
              {t(
                <>
                  {voice(partner)} against {voice(other)}:{' '}
                  {across.result
                    ? handText(across.result, across.at, nameOf)
                    : `${across.stockCount} cards left`}
                </>,
                <>
                  {voice(partner)} gegen {voice(other)}:{' '}
                  {across.result
                    ? handText(across.result, across.at, nameOf)
                    : `noch ${across.stockCount} Karten`}
                </>,
              )}
            </span>
          </p>
        </>
      }
      result={
        result ??
        (done && (
          <ActionPanel
            hint={
              notice ??
              (!gain
                ? t(
                    `${capital(handText(done, at, nameOf))}. ${nameOf(partner)} is still playing.`,
                    `${capital(handText(done, at, nameOf))}. ${nameOf(partner)} spielt noch.`,
                  )
                : gain.team === null
                  ? t(
                      'Both teams are tied. No points this round.',
                      'Gleichstand. Kein Team bekommt Punkte.',
                    )
                  : t(
                      `${done.winner === null ? 'Your hand doesn’t count. ' : ''}${gain.points} ${gain.points === 1 ? 'point' : 'points'} for ${gain.team === teamOf(me) ? `you and ${nameOf(partner)}` : teamName(gain.team, me, nameOf)}.`,
                      `${done.winner === null ? 'Deine Runde zählt nicht. ' : ''}${gain.points} ${gain.points === 1 ? 'Punkt' : 'Punkte'} für ${gain.team === teamOf(me) ? `dich und ${nameOf(partner)}` : teamName(gain.team, me, nameOf)}.`,
                    ))
            }
          >
            {gain && !view.ready[me] ? (
              <Button onClick={() => onAction({ type: 'next' })}>
                {t(
                  <>Next hand against {nameOf((rival + 2) % 4)}</>,
                  <>Nächste Runde gegen {nameOf((rival + 2) % 4)}</>,
                )}
              </Button>
            ) : (
              <Button disabled>
                {gain
                  ? t('Waiting for the others', 'Warten auf die anderen')
                  : t(`Waiting for ${nameOf(partner)}`, `Warten auf ${nameOf(partner)}`)}
              </Button>
            )}
          </ActionPanel>
        ))
      }
    />
  )
}
