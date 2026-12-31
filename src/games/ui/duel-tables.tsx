import type { ReactNode } from 'react'
import type { z } from 'zod'

import { CardFace } from '#/components/card-face'
import { card } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import { collapsiActionSchema, collapsiViewSchema } from '#/games/collapsi'
import { crownActionSchema, crownViewSchema, royalCard } from '#/games/crown'
import { cuttleActionSchema, cuttleViewSchema, goalFor, pointsOf } from '#/games/cuttle'
import { outcome, type Outcome } from '#/games/duel'
import { duel52ActionSchema, duel52ViewSchema, sideOf } from '#/games/duel52'
import { finalScore, ginActionSchema, ginViewSchema } from '#/games/gin'

import { CollapsiBoard } from './collapsi-board'
import { CrownBoard } from './crown-board'
import { CuttleBoard, newsOf as cuttleNews } from './cuttle-board'
import { Duel52Board, newsOf as duel52News } from './duel52-board'
import { GinBoard, resultText } from './gin-board'
import { does, DuelEnding, namesOf, type BoardProps, type SeatInfo } from './table-parts'

/** A board as the table page sees it. It reads the view and the moves with the schemas of its game. */
export interface DuelTableProps {
  view: unknown
  moves: unknown[]
  seats: SeatInfo[]
  notice?: string | null
  onAction: (action: unknown) => void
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
  outcomeOf: (view: View) => Outcome | null
  Board: (props: BoardProps<View, Action>) => ReactNode
  End: (props: EndProps<View>) => ReactNode
}) {
  return function DuelTable({ actions, ...props }: DuelTableProps) {
    const view = viewSchema.safeParse(props.view).data
    const moves = actionSchema.array().safeParse(props.moves).data
    if (!view || !moves)
      return <p className="m-auto px-8 text-xl">There is a newer version. Load the page again.</p>
    const ended = outcomeOf(view)
    return (
      <Board
        {...props}
        view={view}
        moves={moves}
        result={
          ended && (
            <End
              view={view}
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

const winnerText = (nameOf: (seat: number) => string, winner: number | null) =>
  winner === null ? 'Nobody wins.' : `${does(nameOf(winner), 'win')} the game.`

export const DUEL_TABLES: Record<
  Exclude<TableGame, 'regicide'>,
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
            : `${view.tiles.filter((tile) => !tile.down).length} stones still stand.`}
        </p>
      </DuelEnding>
    ),
  }),
  gin: duelTable({
    viewSchema: ginViewSchema,
    actionSchema: ginActionSchema,
    outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
    Board: GinBoard,
    End: ({ view, nameOf, ...end }) => (
      <DuelEnding
        {...end}
        last={resultText(view, nameOf)}
        hero={<CardFace card={view.top ?? card(1, 'spades')} game="gin" className="shadow-lift" />}
      >
        <table className="mx-auto text-left text-lg">
          <thead>
            <tr className="text-base">
              {['', 'Hands', 'Game', 'Boxes', 'Total'].map((head) => (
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
    viewSchema: cuttleViewSchema,
    actionSchema: cuttleActionSchema,
    outcomeOf: (view) =>
      outcome(
        view.phase === 'over',
        view.winner === null || view.seats !== 4 ? view.winner : view.winner % 2,
        view.seats === 4 ? view.me % 2 : view.me,
      ),
    Board: CuttleBoard,
    End: ({ view, nameOf, ...end }) => {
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
              ? `${does(nameOf(view.winner!), 'reach')} ${pointsOf(winner)} points, ${goalFor(winner, view.seats)} were needed.`
              : 'The deck is empty and nobody plays any more.'}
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
            ? 'Both Kings fall in the same moment.'
            : end.outcome === 'won'
              ? `Your house stands after ${view.round} rounds.`
              : `Your King falls in round ${view.round}.`}
        </p>
      </DuelEnding>
    ),
  }),
  duel52: duelTable({
    viewSchema: duel52ViewSchema,
    actionSchema: duel52ActionSchema,
    outcomeOf: (view) =>
      outcome(
        view.phase === 'over',
        view.winner,
        view.options.solo ? (view.bet ?? 0) : sideOf(view, view.me),
      ),
    Board: Duel52Board,
    End: ({ view, nameOf, ...end }) => {
      const units = view.winner === null ? [] : view.lanes.flatMap((sides) => sides[view.winner!]!)
      const best = units.find((unit) => unit.open && unit.card)?.card
      return (
        <DuelEnding
          {...end}
          title={
            view.options.solo && view.winner !== null
              ? end.outcome === 'won'
                ? 'You bet well'
                : 'You bet on the wrong side'
              : undefined
          }
          last={duel52News(view, view.options.solo ? (seat) => `Side ${seat + 1}` : nameOf)}
          hero={
            <CardFace card={best ?? card(13, 'spades')} game="duel52" className="shadow-lift" />
          }
        >
          <p>
            {view.won.filter((side) => side !== null && side === view.winner).length} of{' '}
            {view.won.length} lanes decided it.
          </p>
        </DuelEnding>
      )
    },
  }),
}
