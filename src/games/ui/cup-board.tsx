import { cn } from 'cn'
import { ChevronDown, Trophy } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'

import { CardFace } from '#/components/card-face'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { card } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import {
  isCupView,
  isOut,
  nextUp,
  playersOf,
  winsOf,
  type CupView,
  type Fixture,
  type Onward,
} from '#/games/cup'
import type { Outcome } from '#/games/duel'
import { spoken, t } from '#/lib/language'
import { useReplayed } from '#/lib/replay'

import { cardsText, does, DuelEnding, tut, namesOf, type BoardProps } from './table-parts'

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
        from: [t('Winner of 1', 'Wer 1 gewinnt'), t('Winner of 2', 'Wer 2 gewinnt')],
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
        name: t('Duel 3, unbeaten', 'Duell 3, unbesiegt'),
        from: [t('Winner of 1', 'Wer 1 gewinnt'), t('Winner of 2', 'Wer 2 gewinnt')],
      },
      {
        n: 4,
        name: t('Duel 4, last chance', 'Duell 4, letzte Chance'),
        from: [t('Loser of 1', 'Wer 1 verliert'), t('Loser of 2', 'Wer 2 verliert')],
      },
    ],
    [
      {
        n: 5,
        name: t('Duel 5, last chance', 'Duell 5, letzte Chance'),
        from: [t('Loser of 3', 'Wer 3 verliert'), t('Winner of 4', 'Wer 4 gewinnt')],
      },
    ],
    [
      {
        n: 6,
        name: t('Final', 'Finale'),
        from: [t('Winner of 3', 'Wer 3 gewinnt'), t('Winner of 5', 'Wer 5 gewinnt')],
      },
    ],
    [
      {
        n: 7,
        name: t(
          'Duel 7, both sides now have one loss',
          'Duell 7, beide Seiten haben jetzt einmal verloren',
        ),
        from: ['', ''],
      },
    ],
  ],
}))
const nameOfDuel = ({ cup }: CupView, n: number) => {
  if (cup === 'match') return t(`Game ${n}`, `Spiel ${n}`)
  const rounds = SHEET()[cup]
  const duel = rounds.flat().find((each) => each.n === n)
  return duel?.name.split(',')[0] ?? t(`Duel ${n}`, `Duell ${n}`)
}

/** What is different in each game that is played for a cup. */
interface CupGame<View, Action> {
  Board: (props: BoardProps<View, Action>) => ReactNode
  newsOf: (view: View, nameOf: NameOf) => string
  /** How far somebody is, such as "2 lanes". */
  score: (n: number) => string
}

/** The table of a game whose duels can belong to a cup. */
export function withCup<View extends { phase: string; winner: number | null }, Action>(
  game: CupGame<View, Action>,
) {
  return function Table({
    view,
    moves,
    onAction,
    ...props
  }: BoardProps<View | CupView<View>, Action | Onward>) {
    const isOwn = (move: Action | Onward): move is Action =>
      !(typeof move === 'object' && move && 'type' in move && move.type === 'onward')
    const own = moves.filter(isOwn)
    return isCupView(view) ? (
      <CupBoard
        {...props}
        game={game}
        view={view}
        moves={own}
        onAction={onAction}
        onOnward={own.length < moves.length ? () => onAction({ type: 'onward' }) : null}
      />
    ) : (
      <game.Board {...props} view={view} moves={own} onAction={onAction} />
    )
  }
}

/** A duel counts its two players as 0 and 1. */
export const seatOf =
  ({ at }: Fixture, nameOf: NameOf): NameOf =>
  (place) =>
    nameOf(at[place] ?? place)

/** What led to this table, in the words of its board. In a cup that is your own duel. */
export const tellCup =
  <View extends { phase: string }>(
    tell: (before: View | undefined, view: View, nameOf: NameOf) => string,
  ) =>
  (before: View | CupView<View> | undefined, view: View | CupView<View>, nameOf: NameOf) => {
    if (!isCupView(view))
      return tell(before && !isCupView(before) ? before : undefined, view, nameOf)
    const { mine } = view
    if (!mine) return t('Your duel is over.', 'Dein Duell ist vorbei.')
    const old = before && isCupView(before) ? before.mine : null
    // A new duel does not go on from how the last one ended.
    const goesOn = old?.n === mine.n && old.view.phase !== 'over'
    return tell(goesOn ? old.view : undefined, mine.view, seatOf(mine, nameOf))
  }

/** Your own duel, and the sheet of the tournament between two duels. A match needs no sheet. */
function CupBoard<View extends { phase: string; winner: number | null }, Action>({
  game: { Board, newsOf, score },
  view,
  moves,
  seats,
  notice,
  onAction,
  onOnward,
  result,
}: BoardProps<CupView<View>, Action> & {
  game: CupGame<View, Action>
  /** Ready for the next duel. Null while there is nothing to be ready for. */
  onOnward: (() => void) | null
}) {
  const { mine, me } = view
  const nameOf = namesOf(seats, me)
  const isMatch = view.cup === 'match'
  const over = mine?.view.phase === 'over'
  /** The last look at a duel is over, and the sheet is open. */
  const [left, setLeft] = useState(false)
  if (left && mine && !over) setLeft(false)

  /** Whoever looks back wants to see the own duel, not the sheet. */
  const looks = useReplayed()?.scene === 'away'

  if (mine && !(over && !isMatch && left && !looks)) {
    const names = mine.at.map((seat) => seats[seat]!)
    const rival = mine.at.find((seat) => seat !== me) ?? me
    const onGo = isMatch ? onOnward : () => setLeft(true)
    const next = isMatch ? t('Next game', 'Nächstes Spiel') : t('Show bracket', 'Zum Turnierplan')
    const { winner } = mine.view
    return (
      <>
        {isMatch ? (
          <p className="mb-1.5 flex h-7 shrink-0 items-center gap-2 px-3 text-base lining-nums">
            <Trophy className="size-4.5 shrink-0 text-light" aria-hidden="true" />
            <span className="min-w-0 truncate">
              {nameOfDuel(view, mine.n)}. {nameOf(me)} {winsOf(view, me)}:{winsOf(view, rival)}{' '}
              {nameOf(rival)}
            </span>
          </p>
        ) : (
          <Drawer>
            <DrawerTrigger className="min-h-[44px] shrink-0 text-left text-base leading-tight">
              <span className="flex items-center gap-2 px-3">
                <Trophy className="size-4.5 shrink-0 text-light" aria-hidden="true" />
                <span className="min-w-0 wrap-anywhere">
                  {nameOfDuel(view, mine.n)}
                  {view.across.map((duel) => (
                    <Fragment key={duel.n}>. {newsOfDuel(duel, nameOf)}</Fragment>
                  ))}
                </span>
                <ChevronDown className="ml-auto size-5 shrink-0" aria-hidden="true" />
              </span>
            </DrawerTrigger>
            <DrawerContent
              title={t('The tournament', 'Das Turnier')}
              footer={
                <DrawerClose
                  render={<Button>{t('Back to the duel', 'Zurück zum Duell')}</Button>}
                />
              }
            >
              <div className="mt-4">
                <Sheet view={view} nameOf={nameOf} score={score} />
              </div>
            </DrawerContent>
          </Drawer>
        )}
        <Board
          key={mine.n}
          view={mine.view}
          moves={moves}
          seats={names}
          notice={notice}
          onAction={onAction}
          result={
            result ||
            (over ? (
              <ActionPanel hint={notice ?? newsOf(mine.view, (place) => nameOf(mine.at[place]!))}>
                {onGo ? (
                  <Button onClick={onGo}>
                    {winner === null
                      ? t('A draw.', 'Unentschieden.')
                      : t(
                          `${does(nameOf(mine.at[winner]!), 'win')}.`,
                          `${tut(nameOf(mine.at[winner]!), 'gewinnst', 'gewinnt')}.`,
                        )}{' '}
                    {next}
                  </Button>
                ) : (
                  <Button disabled>
                    {t(`Waiting for ${nameOf(rival)}`, `Warten auf ${nameOf(rival)}`)}
                  </Button>
                )}
              </ActionPanel>
            ) : null)
          }
        />
      </>
    )
  }

  const running = view.across.some(({ turn }) => turn !== null)
  const next = running ? [] : nextUp(view)
  const own = next.find(({ at }) => at.includes(me))
  const rival = own?.at.find((seat) => seat !== me)
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        <Sheet view={view} nameOf={nameOf} score={score} />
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
                    'It’s still open who you face next.',
                    'Noch ist offen, gegen wen du als Nächstes spielst.',
                  ))
          }
        >
          {onOnward && own ? (
            <Button onClick={onOnward}>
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

/** How a duel beside your own goes. Its computers are heard from their names. */
function newsOfDuel({ at, turn, score, left }: CupView['across'][number], nameOf: NameOf) {
  const [one, two] = at.map((seat) => (
    <span key={seat} data-voice={nameOf(seat)}>
      {nameOf(seat)}
    </span>
  ))
  return turn === null
    ? t(
        <>
          {one} and {two} are done
        </>,
        <>
          {one} und {two} sind fertig
        </>,
      )
    : t(
        <>
          {one} {score[0]}:{score[1]} {two}, {cardsText(left)} left
        </>,
        <>
          {one} {score[0]}:{score[1]} {two}, noch {cardsText(left)}
        </>,
      )
}

/** All duels of the tournament from the first round to the final. */
function Sheet({
  view,
  nameOf,
  score,
}: {
  view: CupView
  nameOf: NameOf
  score: (n: number) => string
}) {
  if (view.cup === 'match') return null
  return (
    <ol className="grid gap-2">
      {SHEET()[view.cup].map((round) => (
        <li key={round[0]!.n} className="grid auto-cols-fr grid-flow-col gap-2">
          {round.map(({ n, name, from }) => (
            <Duel key={n} n={n} name={name} from={from} view={view} nameOf={nameOf} score={score} />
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
  score,
}: {
  n: number
  name: string
  from: string[]
  view: CupView
  nameOf: NameOf
  score: (n: number) => string
}) {
  const at: Fixture['at'] | null = playersOf(view, n)
  const done = view.done.find((duel) => duel.n === n)
  const live = view.across.find((duel) => duel.n === n && duel.turn !== null)
  /** Somebody stands on this sheet more than once, but speaks from the duel of this round. */
  const isNow = [view.mine, ...view.across].some((duel) => duel?.n === n)
  // The last duel is only on the sheet once somebody has to play it.
  if (n === 7 && !at) return null
  return (
    <section
      aria-label={name}
      className={cn(
        'min-w-0 rounded-md px-2 py-1.5 text-base leading-tight sm:px-3',
        live || (at && !done) ? 'bg-panel outline-2 outline-light' : 'bg-panel/70',
      )}
    >
      <h3 className="mb-1 flex flex-wrap justify-between gap-x-1 font-sans text-sm leading-tight font-bold text-paper-dim">
        {name}
        {live && (
          <span className="lining-nums">{t(<>{live.left} left</>, <>noch {live.left}</>)}</span>
        )}
      </h3>
      {[0, 1].map((place) => {
        const seat = at?.[place]
        const won = done && done.winner === seat
        const reached = live && live.score[live.at.indexOf(seat ?? -1)]
        return (
          <p
            key={place}
            className={cn(
              'flex items-center gap-1.5',
              seat === undefined && 'text-paper-dim',
              won && 'font-extrabold text-light',
              done && !won && 'text-paper-dim',
            )}
          >
            <span
              className="min-w-0 wrap-anywhere"
              data-voice={isNow && seat !== undefined ? nameOf(seat) : undefined}
            >
              {seat === undefined ? from[place] : nameOf(seat)}
            </span>
            {won && <Trophy className="size-4 shrink-0" aria-label={t('won', 'gewonnen')} />}
            {reached !== undefined && (
              <span className="ml-auto shrink-0 lining-nums tabular-nums">{score(reached)}</span>
            )}
          </p>
        )
      })}
    </section>
  )
}

/** Who has beaten whom, in short. */
function Results({ view, nameOf }: { view: CupView; nameOf: NameOf }) {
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

/** The last scene of a cup or a match. */
export function CupEnding({
  view,
  game,
  outcome,
  nameOf,
  actions,
}: {
  view: CupView
  game: TableGame
  outcome: Outcome
  nameOf: NameOf
  actions: ReactNode
}) {
  const { winner } = view
  const isMatch = view.cup === 'match'
  return (
    <DuelEnding
      outcome={outcome}
      actions={actions}
      title={
        outcome === 'won'
          ? isMatch
            ? t('You win the match', 'Du gewinnst die Partie')
            : t('You win the cup', 'Du gewinnst den Pokal')
          : view.phase === 'over'
            ? undefined
            : t('You are out', 'Du bist ausgeschieden')
      }
      last={
        winner === null
          ? t(
              'The others play for the cup without you.',
              'Die anderen spielen ohne dich um den Pokal.',
            )
          : isMatch
            ? t(
                `${does(nameOf(winner), 'win')} the match.`,
                `${tut(nameOf(winner), 'gewinnst', 'gewinnt')} die Partie.`,
              )
            : t(
                `${does(nameOf(winner), 'win')} the tournament.`,
                `${tut(nameOf(winner), 'gewinnst', 'gewinnt')} das Turnier.`,
              )
      }
      scores={(isMatch
        ? [view.me, ...view.order.filter((seat) => seat !== view.me)]
        : [view.me]
      ).map((seat) => ({
        value: winsOf(view, seat),
        label: isMatch
          ? nameOf(seat)
          : winsOf(view, seat) === 1
            ? t('duel won', 'Duell gewonnen')
            : t('duels won', 'Duelle gewonnen'),
      }))}
      hero={<CardFace card={card(13, 'spades')} game={game} className="shadow-lift" />}
    >
      <Results view={view} nameOf={nameOf} />
    </DuelEnding>
  )
}
