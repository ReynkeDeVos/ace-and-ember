import type { ReactNode } from 'react'
import type { z } from 'zod'

import { CardFace } from '#/components/card-face'
import { card } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import { collapsiActionSchema, collapsiViewSchema } from '#/games/collapsi'
import { crownActionSchema, crownViewSchema, royalCard } from '#/games/crown'
import { isCupView, isOut, type CupView } from '#/games/cup'
import { goalFor, pointsOf } from '#/games/cuttle'
import { cuttleForAll } from '#/games/cuttle-cup'
import { outcome, type Outcome } from '#/games/duel'
import { sideOf } from '#/games/duel52'
import { duel52ForAll } from '#/games/duel52-cup'
import { duelsActionSchema, duelsViewSchema } from '#/games/duels'
import { finalScore, ginActionSchema, type GinAction, type GinView } from '#/games/gin'
import { ginForAll, teamOf, type GinTeamsView } from '#/games/gin-teams'
import { t } from '#/lib/language'

import { CollapsiBoard } from './collapsi-board'
import { CrownBoard } from './crown-board'
import { CupEnding, withCup } from './cup-board'
import { CuttleBoard, newsOf as cuttleNews } from './cuttle-board'
import { Duel52Board, newsOf as duel52News } from './duel52-board'
import { DuelsBoard, heroName, lifeOf } from './duels-board'
import { GinBoard, resultText } from './gin-board'
import { GinTeamsBoard, teamName } from './gin-teams-board'
import { does, tut, DuelEnding, namesOf, type BoardProps, type SeatInfo } from './table-parts'

/** A board as the table page sees it. It reads the view and the moves with the schemas of its game. */
export interface DuelTableProps {
  view: unknown
  /** How the game ended, when `view` shows an earlier move of it. */
  final?: unknown
  moves: unknown[]
  seats: SeatInfo[]
  notice?: string | null
  onAction: (action: unknown) => void
  /** Only computers play on once you are out of a tournament, so nobody has to wait for them. */
  alone?: boolean
  /** The buttons of the last scene. */
  actions: ReactNode
}
interface EndProps<View> {
  view: View
  outcome: Outcome
  nameOf: (seat: number) => string
  actions: ReactNode
}

function duelTable<View extends { me: number }, Action>({
  viewSchema,
  actionSchema,
  outcomeOf,
  Board,
  End,
}: {
  viewSchema: z.ZodType<View>
  actionSchema: z.ZodType<Action>
  outcomeOf: (view: View, alone: boolean) => Outcome | null
  Board: (props: BoardProps<View, Action>) => ReactNode
  End: (props: EndProps<View>) => ReactNode
}) {
  return function DuelTable({ actions, alone = false, final, ...props }: DuelTableProps) {
    const view = viewSchema.safeParse(props.view).data
    const moves = actionSchema.array().safeParse(props.moves).data
    if (!view || !moves)
      return (
        <p className="m-auto px-8 text-xl">
          {t(
            'There is a newer version. Load the page again.',
            'Es gibt eine neuere Version. Lade die Seite neu.',
          )}
        </p>
      )
    const end = (final === undefined ? null : viewSchema.safeParse(final).data) ?? view
    const ended = outcomeOf(end, alone)
    return (
      <Board
        {...props}
        view={view}
        moves={moves}
        result={
          ended && (
            <End
              view={end}
              outcome={ended}
              nameOf={namesOf(props.seats, view.me)}
              actions={actions}
            />
          )
        }
      />
    )
  }
}

/** A computer plays on for the cup, but a person who is out need not wait for that. */
const cupOutcome = (view: CupView, alone: boolean) =>
  view.phase !== 'over' && alone && isOut(view, view.me)
    ? 'lost'
    : outcome(view.phase === 'over', view.winner, view.me)

const winnerText = (nameOf: (seat: number) => string, winner: number | null) =>
  winner === null
    ? t('Nobody wins.', 'Niemand gewinnt.')
    : t(
        `${does(nameOf(winner), 'win')} the game.`,
        `${tut(nameOf(winner), 'gewinnst', 'gewinnt')} das Spiel.`,
      )

export const DUEL_TABLES: Record<
  Exclude<TableGame, 'regicide' | 'inferno'>,
  (props: DuelTableProps) => ReactNode
> = {
  collapsi: duelTable({
    viewSchema: collapsiViewSchema,
    actionSchema: collapsiActionSchema,
    outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
    Board: CollapsiBoard,
    End: ({ view, nameOf, ...end }) => (
      <DuelEnding
        {...end}
        last={winnerText(nameOf, view.winner)}
        hero={
          <img
            src={`/art/collapsi/pawn-${(view.winner ?? view.me) + 1}.webp`}
            alt=""
            className="size-full object-contain"
          />
        }
      >
        <p>
          {view.options.match
            ? view.scores.map((score, seat) => `${nameOf(seat)} ${score}`).join(', ')
            : t(
                `${view.tiles.filter((tile) => !tile.down).length} stones still stand.`,
                `${view.tiles.filter((tile) => !tile.down).length} Steine stehen noch.`,
              )}
        </p>
      </DuelEnding>
    ),
  }),
  gin: duelTable({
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
    End: ({ view, nameOf, ...end }) =>
      'teams' in view ? (
        <DuelEnding
          {...end}
          last={t(
            `${teamName(view.winner ?? 0, view.me, nameOf)} reach ${view.scores[view.winner ?? 0]} points.`,
            `${teamName(view.winner ?? 0, view.me, nameOf)}: ${view.scores[view.winner ?? 0]} Punkte.`,
          )}
          hero={
            <CardFace
              card={view.hand.top ?? card(1, 'spades')}
              game="gin"
              className="shadow-lift"
            />
          }
        >
          {[teamOf(view.me), 1 - teamOf(view.me)].map((team) => (
            <p key={team} className="lining-nums">
              {teamName(team, view.me, nameOf)}: <strong>{view.scores[team]}</strong>
            </p>
          ))}
        </DuelEnding>
      ) : (
        <DuelEnding
          {...end}
          last={resultText(view, nameOf)}
          hero={
            <CardFace card={view.top ?? card(1, 'spades')} game="gin" className="shadow-lift" />
          }
        >
          <table className="mx-auto text-left text-lg">
            <thead>
              <tr className="text-base">
                {[
                  '',
                  t('Hands', 'Hände'),
                  t('Game', 'Spiel'),
                  t('Boxes', 'Boxen'),
                  t('Total', 'Summe'),
                ].map((head) => (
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
                    <td className="px-2.5 font-extrabold">{sum.total}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </DuelEnding>
      ),
  }),
  cuttle: duelTable({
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
      newsOf: cuttleNews,
      score: (n) => `${n} ${n === 1 ? t('point', 'Punkt') : t('points', 'Punkte')}`,
    }),
    End: ({ view, nameOf, ...end }) => {
      if (isCupView(view)) return <CupEnding {...end} view={view} nameOf={nameOf} game="cuttle" />
      const winner = view.winner === null ? null : view.players[view.winner]!
      const best = winner && [...winner.points].toSorted((a, b) => b.card.rank - a.card.rank)[0]
      return (
        <DuelEnding
          {...end}
          last={cuttleNews(view, nameOf)}
          hero={
            <CardFace
              card={best?.card ?? card(13, 'spades')}
              game="cuttle"
              className="shadow-lift"
            />
          }
        >
          <p>
            {winner
              ? t(
                  `${does(nameOf(view.winner!), 'reach')} ${pointsOf(winner)} points, ${goalFor(winner, view.seats)} were needed.`,
                  `${tut(nameOf(view.winner!), 'erreichst', 'erreicht')} ${pointsOf(winner)} Punkte, ${goalFor(winner, view.seats)} waren nötig.`,
                )
              : t(
                  'The deck is empty and nobody plays any more.',
                  'Das Deck ist leer, und niemand spielt mehr.',
                )}
          </p>
        </DuelEnding>
      )
    },
  }),
  crown: duelTable({
    viewSchema: crownViewSchema,
    actionSchema: crownActionSchema,
    outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
    Board: CrownBoard,
    End: ({ view, nameOf, ...end }) => (
      <DuelEnding
        {...end}
        last={winnerText(nameOf, view.winner)}
        hero={
          <CardFace
            card={royalCard(end.outcome === 'lost' ? view.theirs : view.mine)}
            game={end.outcome === 'lost' ? 'regicide' : 'crown'}
            className="shadow-lift"
          />
        }
      >
        <p>
          {end.outcome === 'draw'
            ? t('Both Kings fall in the same moment.', 'Beide Könige fallen im selben Augenblick.')
            : end.outcome === 'won'
              ? t(
                  `Your house stands after ${view.round} rounds.`,
                  `Dein Haus steht nach ${view.round} Runden.`,
                )
              : t(
                  `Your King falls in round ${view.round}.`,
                  `Dein König fällt in Runde ${view.round}.`,
                )}
        </p>
      </DuelEnding>
    ),
  }),
  duels: duelTable({
    viewSchema: duelsViewSchema,
    actionSchema: duelsActionSchema,
    outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
    Board: DuelsBoard,
    End: ({ view, nameOf, ...end }) => {
      const won = view.winner === view.me
      const { hero } = won ? view.mine : view.theirs
      return (
        <DuelEnding
          {...end}
          last={winnerText(nameOf, view.winner)}
          hero={
            <img
              src={`/art/duels/${hero}${won ? '' : '-dark'}.webp`}
              alt=""
              className={won ? 'size-full object-contain' : 'size-full rounded-card object-cover'}
            />
          }
        >
          <p>
            {won
              ? t(
                  `${heroName(view.theirs)} has no card left. You still had ${lifeOf(view.mine)}.`,
                  `${heroName(view.theirs)} hat keine Karte mehr. Du hattest noch ${lifeOf(view.mine)}.`,
                )
              : t(
                  `You have no card left. ${heroName(view.theirs)} still had ${lifeOf(view.theirs)}.`,
                  `Du hast keine Karte mehr. ${heroName(view.theirs)} hatte noch ${lifeOf(view.theirs)}.`,
                )}
          </p>
        </DuelEnding>
      )
    },
  }),
  duel52: duelTable({
    viewSchema: duel52ForAll.viewSchema,
    actionSchema: duel52ForAll.actionSchema,
    outcomeOf: (view, alone) =>
      isCupView(view)
        ? cupOutcome(view, alone)
        : outcome(
            view.phase === 'over',
            view.winner,
            view.options.solo ? (view.bet ?? 0) : sideOf(view, view.me),
          ),
    Board: withCup({
      Board: Duel52Board,
      newsOf: duel52News,
      score: (n) => `${n} ${n === 1 ? t('lane', 'Bahn') : t('lanes', 'Bahnen')}`,
    }),
    End: ({ view, nameOf, ...end }) => {
      if (isCupView(view)) return <CupEnding {...end} view={view} nameOf={nameOf} game="duel52" />
      const units = view.winner === null ? [] : view.lanes.flatMap((sides) => sides[view.winner!]!)
      const best = units.find((unit) => unit.open && unit.card)?.card
      return (
        <DuelEnding
          {...end}
          title={
            view.options.solo && view.winner !== null
              ? end.outcome === 'won'
                ? t('You bet well', 'Gut gewettet')
                : t('You bet on the wrong side', 'Auf die falsche Seite gewettet')
              : undefined
          }
          last={duel52News(
            view,
            view.options.solo ? (seat) => t(`Side ${seat + 1}`, `Seite ${seat + 1}`) : nameOf,
          )}
          hero={
            <CardFace card={best ?? card(13, 'spades')} game="duel52" className="shadow-lift" />
          }
        >
          <p>
            {t(
              <>
                {view.won.filter((side) => side !== null && side === view.winner).length} of{' '}
                {view.won.length} lanes decided it.
              </>,
              <>
                {view.won.filter((side) => side !== null && side === view.winner).length} von{' '}
                {view.won.length} Bahnen haben es entschieden.
              </>,
            )}
          </p>
        </DuelEnding>
      )
    },
  }),
}
