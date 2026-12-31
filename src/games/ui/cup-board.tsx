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
import { spoken, t } from '#/lib/language'

import { Duel52Board, newsOf } from './duel52-board'
import { does, tut, namesOf, type BoardProps } from './table-parts'

type NameOf = (seat: number) => string

/** By round from top to bottom: the number of each duel, and who meets in it. */
const SHEET = spoken(() => ({
  single: [
    [
      { n: 1, name: t('Duel 1', 'Duell 1'), from: ['', ''] },
      { n: 2, name: t('Duel 2', 'Duell 2'), from: ['', ''] },
    ],
    [
      {
        n: 3,
        name: t('Final', 'Finale'),
        from: [t('Winner of 1', 'Sieger aus 1'), t('Winner of 2', 'Sieger aus 2')],
      },
    ],
  ],
  double: [
    [
      { n: 1, name: t('Duel 1', 'Duell 1'), from: ['', ''] },
      { n: 2, name: t('Duel 2', 'Duell 2'), from: ['', ''] },
    ],
    [
      {
        n: 3,
        name: t('Duel 3, winners', 'Duell 3, Sieger'),
        from: [t('Winner of 1', 'Sieger aus 1'), t('Winner of 2', 'Sieger aus 2')],
      },
      {
        n: 4,
        name: t('Duel 4, losers', 'Duell 4, Verlierer'),
        from: [t('Loser of 1', 'Verlierer aus 1'), t('Loser of 2', 'Verlierer aus 2')],
      },
    ],
    [
      {
        n: 5,
        name: t('Duel 5, losers', 'Duell 5, Verlierer'),
        from: [t('Loser of 3', 'Verlierer aus 3'), t('Winner of 4', 'Sieger aus 4')],
      },
    ],
    [
      {
        n: 6,
        name: t('Final', 'Finale'),
        from: [t('Winner of 3', 'Sieger aus 3'), t('Winner of 5', 'Sieger aus 5')],
      },
    ],
    [
      {
        n: 7,
        name: t(
          'Last duel, if this was the first loss of both',
          'Letztes Duell, falls es für beide die erste Niederlage war',
        ),
        from: ['', ''],
      },
    ],
  ],
}))
const nameOfDuel = ({ cup }: CupView, n: number) => {
  const rounds = SHEET()[cup]
  const duel = rounds.flat().find((each) => each.n === n)
  return duel?.name.split(',')[0] ?? t(`Duel ${n}`, `Duell ${n}`)
}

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
            title={t('The tournament', 'Das Turnier')}
            footer={
              <DrawerClose render={<Button>{t('Back to the duel', 'Zurück zum Duell')}</Button>} />
            }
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
                    ? t('A draw. Go on', 'Unentschieden. Weiter')
                    : t(
                        `${does(nameOf(mine.at[mine.view.winner]!), 'win')}. Go on`,
                        `${tut(nameOf(mine.at[mine.view.winner]!), 'gewinnst', 'gewinnt')}. Weiter`,
                      )}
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
              ? t(
                  `${nameOfDuel(view, own.n)}: you against ${nameOf(rival)}.`,
                  `${nameOfDuel(view, own.n)}: du gegen ${nameOf(rival)}.`,
                )
              : isOut(view, me)
                ? t(
                    'You are out. Watch who wins the cup.',
                    'Du bist ausgeschieden. Sieh zu, wer den Pokal gewinnt.',
                  )
                : t(
                    'The others decide who you play next.',
                    'Die anderen entscheiden, gegen wen du als Nächstes spielst.',
                  ))
          }
        >
          {ready && own ? (
            <Button onClick={() => onAction({ type: 'onward' })}>
              {t(
                <>Play {nameOfDuel(view, own.n).toLowerCase()}</>,
                <>{nameOfDuel(view, own.n)} spielen</>,
              )}
            </Button>
          ) : (
            <Button disabled>
              {rival === undefined || view.ready.includes(rival)
                ? t('Waiting for the others', 'Warten auf die anderen')
                : t(`Waiting for ${nameOf(rival)}`, `Warten auf ${nameOf(rival)}`)}
            </Button>
          )}
        </ActionPanel>
      )}
    </>
  )
}

const newsOfDuel = ({ at, turn, won, left }: CupView['across'][number], nameOf: NameOf) =>
  turn === null
    ? t(
        `${nameOf(at[0])} and ${nameOf(at[1])} are done`,
        `${nameOf(at[0])} und ${nameOf(at[1])} sind fertig`,
      )
    : t(
        `${nameOf(at[0])} ${won[0]}:${won[1]} ${nameOf(at[1])}, ${left} cards left`,
        `${nameOf(at[0])} ${won[0]}:${won[1]} ${nameOf(at[1])}, noch ${left} Karten`,
      )

/** All duels of the tournament from the first round to the final. */
function Sheet({ view, nameOf }: { view: CupView; nameOf: NameOf }) {
  return (
    <ol className="grid gap-2">
      {SHEET()[view.cup].map((round) => (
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
        {live && (
          <span className="lining-nums">{t(<>{live.left} left</>, <>noch {live.left}</>)}</span>
        )}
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
            {won && <Trophy className="size-4 shrink-0" aria-label={t('won', 'gewonnen')} />}
            {lanes !== undefined && (
              <span className="ml-auto lining-nums">
                {lanes} {lanes === 1 ? t('lane', 'Bahn') : t('lanes', 'Bahnen')}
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
          {nameOfDuel(view, n)}:{' '}
          {t(does(nameOf(winner), 'beat'), tut(nameOf(winner), 'schlägst', 'schlägt'))}{' '}
          {loser === view.me ? t('you', 'dich') : nameOf(loser)}
        </li>
      ))}
    </ol>
  )
}
