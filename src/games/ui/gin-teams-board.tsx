import { cn } from 'cn'

import { CardFace } from '#/components/card-face'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import type { GinAction, GinResult } from '#/games/gin'
import { TEAM_TARGET, teamOf, type GinTeamsView } from '#/games/gin-teams'

import { GinBoard } from './gin-board'
import { does, namesOf, type BoardProps } from './table-parts'

/** The two of a team, you first. */
export const teamName = (team: number, me: number, nameOf: (seat: number) => string) => {
  const pair = [team, team + 2]
  return (pair[1] === me ? pair.toReversed() : pair).map(nameOf).join(' and ')
}
const handText = (
  { winner, points }: GinResult,
  at: readonly number[],
  nameOf: (seat: number) => string,
) => (winner === null ? 'nobody won' : `${does(nameOf(at[winner]!), 'get')} ${points}`)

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
          <ul className="flex shrink-0 gap-2 px-3 pb-1.5">
            {[teamOf(me), 1 - teamOf(me)].map((team) => {
              const place = at.findIndex((seat) => teamOf(seat) === team)
              const plays = !done && hand.turn === place
              const offline = [team, team + 2].filter((seat) => !seats[seat]?.online)
              return (
                <li
                  key={team}
                  aria-current={plays}
                  data-pile={`seat-${place}`}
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
                      `${offline.map(nameOf).join(' and ')} offline`
                    ) : (
                      <>
                        <strong className="lining-nums">{view.scores[team]}</strong> of{' '}
                        {TEAM_TARGET}
                      </>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
          <p
            data-across=""
            className="flex h-9 shrink-0 items-center gap-2 px-3 pb-1.5 text-base leading-tight"
          >
            {across.top && !across.result && (
              <span className="h-full w-5.5 shrink-0" aria-hidden="true">
                <CardFace card={across.top} game="gin" />
              </span>
            )}
            <span className="min-w-0 truncate">
              {nameOf(partner)} against {nameOf(across.at.find((seat) => seat !== partner)!)}:{' '}
              {across.result
                ? handText(across.result, across.at, nameOf)
                : `${across.stockCount} cards left`}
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
                ? `${sentence(handText(done, at, nameOf))}. ${nameOf(partner)} still plays.`
                : gain.team === null
                  ? 'Both teams have won the same, so nobody gets points.'
                  : `${sentence(handText(done, at, nameOf))}, ${handText(across.result!, across.at, nameOf)}. That makes ${gain.points} for ${teamName(gain.team, me, nameOf)}.`)
            }
          >
            {gain && !view.ready[me] ? (
              <Button onClick={() => onAction({ type: 'next' })}>
                Next hand against {nameOf((rival + 2) % 4)}
              </Button>
            ) : (
              <Button disabled>
                {gain ? 'Waiting for the others' : `Waiting for ${nameOf(partner)}`}
              </Button>
            )}
          </ActionPanel>
        ))
      }
    />
  )
}
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
