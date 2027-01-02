import { cn } from 'cn'
import type { ReactNode } from 'react'
import type { z } from 'zod'

import { CardFace } from '#/components/card-face'
import type { Score } from '#/components/ending'
import { card, range } from '#/games/cards'
import type { TableGame } from '#/games/catalog'
import { collapsiActionSchema, collapsiViewSchema, type CollapsiView } from '#/games/collapsi'
import { crownActionSchema, crownViewSchema, royalCard } from '#/games/crown'
import { isCupView, isOut, type CupView } from '#/games/cup'
import { goalFor, pointsOf } from '#/games/cuttle'
import { cuttleForAll } from '#/games/cuttle-cup'
import { outcome, type Outcome } from '#/games/duel'
import { sideOf } from '#/games/duel52'
import { duel52ForAll } from '#/games/duel52-cup'
import { duelsActionSchema, duelsViewSchema } from '#/games/duels'
import { finalScore, ginActionSchema, type GinAction, type GinView } from '#/games/gin'
import { ginForAll, TEAM_TARGET, teamOf, type GinTeamsView } from '#/games/gin-teams'
import { t } from '#/lib/language'
import type { Seating } from '#/lib/phone-save'

import { CollapsiBoard, placeOf } from './collapsi-board'
import { CrownBoard } from './crown-board'
import { CupEnding, withCup } from './cup-board'
import { CuttleBoard, newsOf as cuttleNews } from './cuttle-board'
import { Duel52Board, newsOf as duel52News } from './duel52-board'
import { DuelsBoard, heroName, lifeOf } from './duels-board'
import { GinBoard, resultText } from './gin-board'
import { GinTeamsBoard, teamName } from './gin-teams-board'
import { DuelEnding, namesOf, tut, type BoardProps, type SeatInfo } from './table-parts'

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
  /** Everybody plays on this device and sits like this. */
  seating?: Seating | undefined
  /** The buttons of the last scene. */
  actions: ReactNode
}
interface EndProps<View> {
  view: View
  outcome: Outcome
  nameOf: (seat: number) => string
  /** Everybody looks at the same last scene, so it names who has won. */
  shared: boolean
  actions: ReactNode
}

/** For a page that was open while a new version came out, and does not know the form of the game. */
export const OldPage = () => (
  <p className="m-auto px-8 text-xl">
    {t(
      'There is a newer version. Load the page again.',
      'Es gibt eine neuere Version. Lade die Seite neu.',
    )}
  </p>
)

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
    if (!view || !moves) return <OldPage />
    const end = (final === undefined ? null : viewSchema.safeParse(final).data) ?? view
    const ended = outcomeOf(end, alone)
    return (
      <Board
        {...props}
        view={view}
        // In the end the table on one device belongs to whoever has won.
        winner={props.seating && ended ? end.me : undefined}
        moves={moves}
        result={
          ended && (
            <End
              view={end}
              outcome={ended}
              nameOf={namesOf(props.seats, props.seating ? -1 : view.me)}
              shared={props.seating !== undefined}
              actions={actions}
            />
          )
        }
      />
    )
  }
}

/** One number for each side of the table, your own first. */
const allScores = (
  sides: number,
  mine: number,
  labelOf: (side: number) => string,
  valueOf: (side: number) => number,
): Score[] =>
  range(0, sides - 1)
    .toSorted((a, b) => Number(b === mine) - Number(a === mine))
    .map((side) => ({ value: valueOf(side), label: labelOf(side) }))

/** A computer plays on for the cup, but a person who is out need not wait for that. */
const cupOutcome = (view: CupView, alone: boolean) =>
  view.phase !== 'over' && alone && isOut(view, view.me)
    ? 'lost'
    : outcome(view.phase === 'over', view.winner, view.me)

const wonBy = (name: string) => ({
  title: t(`${name} wins`, `${name} gewinnt`),
  button: t(`${name} has won`, `${name} hat gewonnen`),
})

/** With more than one other side, “You have lost” does not tell who has won. */
const lostTo = (
  ended: Outcome,
  sides: number,
  winner: number | null,
  nameOf: EndProps<never>['nameOf'],
) => (ended === 'lost' && sides > 2 && winner !== null ? wonBy(nameOf(winner)) : {})

const standing = ({ tiles }: CollapsiView) => tiles.filter(({ down }) => !down).length

export const DUEL_TABLES: Record<
  Exclude<TableGame, 'regicide' | 'inferno'>,
  (props: DuelTableProps) => ReactNode
> = {
  collapsi: duelTable({
    viewSchema: collapsiViewSchema,
    actionSchema: collapsiActionSchema,
    outcomeOf: (view) => outcome(view.phase === 'over', view.winner, view.me),
    Board: CollapsiBoard,
    End: ({ view, nameOf, shared, ...end }) => (
      <DuelEnding
        {...end}
        {...lostTo(end.outcome, view.seats, view.winner, nameOf)}
        {...(shared && wonBy(nameOf(view.winner ?? view.me)))}
        scores={
          view.options.match
            ? allScores(view.scores.length, view.me, nameOf, (seat) => view.scores[seat]!)
            : [{ value: standing(view), label: t('stones still stand', 'Steine stehen noch') }]
        }
        hero={
          <img
            src={`/art/collapsi/pawn-${(view.winner ?? view.me) + 1}.webp`}
            alt=""
            className="size-full rounded-card bg-paper object-contain p-1 shadow-lift"
          />
        }
      >
        {end.outcome === 'lost' && view.seats > 2 && !view.options.match && (
          <p>
            {t(
              `You finish in place ${placeOf(view, view.me)}.`,
              `Du kommst auf Platz ${placeOf(view, view.me)}.`,
            )}
          </p>
        )}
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
            <CardFace
              card={view.hand.top ?? card(1, 'spades')}
              game="gin"
              className="shadow-lift"
            />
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
          hero={
            <CardFace card={view.top ?? card(1, 'spades')} game="gin" className="shadow-lift" />
          }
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
            <p>
              {t('Shutout: everything counts double.', 'Zu null gewonnen: Alles zählt doppelt.')}
            </p>
          )}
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
    End: ({ view, nameOf, shared: _shared, ...end }) => {
      if (isCupView(view)) return <CupEnding {...end} view={view} nameOf={nameOf} game="cuttle" />
      const winner = view.winner === null ? null : view.players[view.winner]!
      const best = winner && [...winner.points].toSorted((a, b) => b.card.rank - a.card.rank)[0]
      return (
        <DuelEnding
          {...end}
          // Four play as two teams.
          {...lostTo(end.outcome, view.seats === 3 ? 3 : 2, view.winner, nameOf)}
          team={view.seats === 4}
          scores={allScores(view.players.length, view.me, nameOf, (seat) =>
            pointsOf(view.players[seat]!),
          )}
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
                  `${nameOf(view.winner!)} needed ${goalFor(winner, view.seats)} points.`,
                  `${tut(nameOf(view.winner!), 'brauchtest', 'brauchte')} ${goalFor(winner, view.seats)} Punkte.`,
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
  }),
  duels: duelTable({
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
    End: ({ view, nameOf, shared: _shared, ...end }) => {
      if (isCupView(view)) return <CupEnding {...end} view={view} nameOf={nameOf} game="duel52" />
      const units = view.winner === null ? [] : view.lanes.flatMap((sides) => sides[view.winner!]!)
      const best = units.find((unit) => unit.open && unit.card)?.card
      const { solo } = view.options
      return (
        <DuelEnding
          {...end}
          team={view.seats === 4}
          title={
            solo && view.winner !== null
              ? end.outcome === 'won'
                ? t('You bet well', 'Gut gewettet')
                : t('You bet on the wrong side', 'Auf die falsche Seite gewettet')
              : undefined
          }
          {...lostTo(end.outcome, view.seats === 3 ? 3 : 2, view.winner, nameOf)}
          scores={allScores(
            view.seats === 3 ? 3 : 2,
            solo ? (view.bet ?? 0) : sideOf(view, view.me),
            (side) =>
              solo
                ? t(`Side ${side + 1}`, `Seite ${side + 1}`)
                : view.seats === 4
                  ? teamName(side, view.me, nameOf)
                  : nameOf(side),
            (side) => view.won.filter((winner) => winner === side).length,
          )}
          hero={
            <CardFace card={best ?? card(13, 'spades')} game="duel52" className="shadow-lift" />
          }
        >
          <p>
            {t(
              `${view.won.length} lanes were fought for.`,
              `Gekämpft wurde um ${view.won.length} Bahnen.`,
            )}
          </p>
        </DuelEnding>
      )
    },
  }),
}
