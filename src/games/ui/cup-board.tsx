import { cn } from 'cn'
import { ChevronDown, Trophy } from 'lucide-react'
import { useState } from 'react'

import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import {
  isOut,
  nextUp,
  playersOf,
  type CupAction,
  type CupView,
  type Fixture,
} from '#/games/duel52-cup'

import { Duel52Board, newsOf } from './duel52-board'
import { does, namesOf, type BoardProps } from './table-parts'

type NameOf = (seat: number) => string

/** By round from top to bottom: the number of each duel, and who meets in it. */
const SHEET = {
  single: [
    [
      { n: 1, name: 'Duel 1', from: ['', ''] },
      { n: 2, name: 'Duel 2', from: ['', ''] },
    ],
    [{ n: 3, name: 'Final', from: ['Winner of 1', 'Winner of 2'] }],
  ],
  double: [
    [
      { n: 1, name: 'Duel 1', from: ['', ''] },
      { n: 2, name: 'Duel 2', from: ['', ''] },
    ],
    [
      { n: 3, name: 'Duel 3, winners', from: ['Winner of 1', 'Winner of 2'] },
      { n: 4, name: 'Duel 4, losers', from: ['Loser of 1', 'Loser of 2'] },
    ],
    [{ n: 5, name: 'Duel 5, losers', from: ['Loser of 3', 'Winner of 4'] }],
    [{ n: 6, name: 'Final', from: ['Winner of 3', 'Winner of 5'] }],
    [{ n: 7, name: 'Last duel, if this was the first loss of both', from: ['', ''] }],
  ],
}
const nameOfDuel = ({ cup }: CupView, n: number) =>
  SHEET[cup]
    .flat()
    .find((duel) => duel.n === n)
    ?.name.split(',')[0] ?? `Duel ${n}`

/** A tournament: your own duel, and the sheet between two duels. */
export function CupBoard({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
}: BoardProps<CupView, CupAction>) {
  const { mine, me } = view
  const nameOf = namesOf(seats, me)
  const over = mine?.view.phase === 'over'
  /** The last look at a duel is over, and the sheet is open. */
  const [left, setLeft] = useState(false)
  if (left && mine && !over) setLeft(false)

  if (mine && !(over && (left || result))) {
    const names = mine.at.map((seat) => seats[seat]!)
    return (
      <>
        <Drawer>
          <DrawerTrigger className="relative mb-1.5 h-7 shrink-0 text-left text-base after:absolute after:inset-x-0 after:top-0 after:-bottom-4">
            <span className="flex h-full items-center gap-2 px-3">
              <Trophy className="size-4.5 shrink-0 text-light" aria-hidden="true" />
              <span className="min-w-0 truncate">
                {nameOfDuel(view, mine.n)}
                {view.across.map((duel) => `. ${newsOfDuel(duel, nameOf)}`)}
              </span>
              <ChevronDown className="ml-auto size-5 shrink-0" aria-hidden="true" />
            </span>
          </DrawerTrigger>
          <DrawerContent
            title="The tournament"
            footer={<DrawerClose render={<Button>Back to the duel</Button>} />}
          >
            <div className="mt-4">
              <Sheet view={view} nameOf={nameOf} />
            </div>
          </DrawerContent>
        </Drawer>
        <Duel52Board
          key={mine.n}
          view={mine.view}
          moves={moves.filter((move) => move.type !== 'onward')}
          seats={names}
          notice={notice}
          onAction={onAction}
          result={
            over && (
              <ActionPanel hint={notice ?? newsOf(mine.view, (place) => nameOf(mine.at[place]!))}>
                <Button onClick={() => setLeft(true)}>
                  {mine.view.winner === null
                    ? 'A draw. Go on'
                    : `${does(nameOf(mine.at[mine.view.winner]!), 'win')}. Go on`}
                </Button>
              </ActionPanel>
            )
          }
        />
      </>
    )
  }

  const running = view.across.some(({ turn }) => turn !== null)
  const next = running ? [] : nextUp(view)
  const own = next.find(({ at }) => at.includes(me))
  const rival = own?.at.find((seat) => seat !== me)
  const ready = moves.some((move) => move.type === 'onward')
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        <Sheet view={view} nameOf={nameOf} />
      </div>
      {result ?? (
        <ActionPanel
          hint={
            notice ??
            (own && rival !== undefined
              ? `${nameOfDuel(view, own.n)}: you against ${nameOf(rival)}.`
              : isOut(view, me)
                ? 'You are out. Watch who wins the cup.'
                : 'The others decide who you play next.')
          }
        >
          {ready && own ? (
            <Button onClick={() => onAction({ type: 'onward' })}>
              Play {nameOfDuel(view, own.n).toLowerCase()}
            </Button>
          ) : (
            <Button disabled>
              {rival === undefined || view.ready.includes(rival)
                ? 'Waiting for the others'
                : `Waiting for ${nameOf(rival)}`}
            </Button>
          )}
        </ActionPanel>
      )}
    </>
  )
}

const newsOfDuel = ({ at, turn, won, left }: CupView['across'][number], nameOf: NameOf) =>
  turn === null
    ? `${nameOf(at[0])} and ${nameOf(at[1])} are done`
    : `${nameOf(at[0])} ${won[0]}:${won[1]} ${nameOf(at[1])}, ${left} cards left`

/** All duels of the tournament from the first round to the final. */
function Sheet({ view, nameOf }: { view: CupView; nameOf: NameOf }) {
  return (
    <ol className="grid gap-2">
      {SHEET[view.cup].map((round) => (
        <li key={round[0]!.n} className="grid auto-cols-fr grid-flow-col gap-2">
          {round.map(({ n, name, from }) => (
            <Duel key={n} n={n} name={name} from={from} view={view} nameOf={nameOf} />
          ))}
        </li>
      ))}
    </ol>
  )
}

function Duel({
  n,
  name,
  from,
  view,
  nameOf,
}: {
  n: number
  name: string
  from: string[]
  view: CupView
  nameOf: NameOf
}) {
  const at: Fixture['at'] | null = playersOf(view, n)
  const done = view.done.find((duel) => duel.n === n)
  const live = view.across.find((duel) => duel.n === n && duel.turn !== null)
  // The last duel is only on the sheet once somebody has to play it.
  if (n === 7 && !at) return null
  return (
    <section
      aria-label={name}
      className={cn(
        'rounded-md px-3 py-1.5 text-base leading-tight',
        live || (at && !done) ? 'bg-panel outline-2 outline-light' : 'bg-panel/70',
      )}
    >
      <h3 className="flex justify-between font-sans text-sm font-medium text-paper-dim">
        {name}
        {live && <span className="lining-nums">{live.left} left</span>}
      </h3>
      {[0, 1].map((place) => {
        const seat = at?.[place]
        const won = done && done.winner === seat
        const lanes = live && live.won[live.at.indexOf(seat ?? -1)]
        return (
          <p
            key={place}
            className={cn(
              'flex items-center gap-1.5',
              seat === undefined && 'text-paper-dim',
              won && 'font-extrabold text-light',
              done && !won && 'opacity-60',
            )}
          >
            <span className="min-w-0 truncate">
              {seat === undefined ? from[place] : nameOf(seat)}
            </span>
            {won && <Trophy className="size-4 shrink-0" aria-label="won" />}
            {lanes !== undefined && (
              <span className="ml-auto lining-nums">
                {lanes} {lanes === 1 ? 'lane' : 'lanes'}
              </span>
            )}
          </p>
        )
      })}
    </section>
  )
}

/** Who has beaten whom, in short. */
export function Results({ view, nameOf }: { view: CupView; nameOf: NameOf }) {
  return (
    <ol className="text-base">
      {view.done.map(({ n, winner, loser }) => (
        <li key={n}>
          {nameOfDuel(view, n)}: {does(nameOf(winner), 'beat')}{' '}
          {loser === view.me ? 'you' : nameOf(loser)}
        </li>
      ))}
    </ol>
  )
}
