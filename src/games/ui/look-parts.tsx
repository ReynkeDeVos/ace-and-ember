import type { ReactNode } from 'react'
import { z } from 'zod'

import type { Score } from '#/components/ending'
import { range } from '#/games/cards'
import { isOut, type CupView } from '#/games/cup'
import { outcome, type Outcome } from '#/games/duel'
import type { Signal } from '#/games/regicide'
import { t } from '#/lib/language'
import type { Seating } from '#/lib/phone-save'

import { namesOf, type BoardProps, type SeatInfo } from './table-parts'

/** A board as the table page sees it. It reads the view and the moves with the schemas of its game. */
export interface DuelTableProps {
  view: unknown
  /** How the game ended, when `view` shows an earlier move of it. */
  final?: unknown
  moves: unknown[]
  seats: SeatInfo[]
  notice?: string | null
  onAction: (action: unknown) => void
  /** Answers the question after a Jester. */
  onSignal?: ((signal: Signal) => void) | undefined
  /** Only computers play on once you are out of a tournament, so nobody has to wait for them. */
  alone?: boolean
  /** Everybody plays on this device and sits like this. */
  seating?: Seating | undefined
  /** The buttons of the last scene. */
  actions: ReactNode
}
export type NameOf = (seat: number) => string
/** The words below cards that somebody else plays, while they lie large in the middle. */
export type Caption = [title: string, detail?: string]

/** What a game for a table looks like on a phone. It reads every view with the schema of its game. */
export interface TableLook {
  /** The board with its last scene. */
  Table: (props: DuelTableProps) => ReactNode
  /** What led from one view to the next, in the words of the board. */
  tell: (before: unknown, after: unknown, nameOf: NameOf) => string | null
  /** What the cards do that `TABLES` shows large. Null for a game that shows none. */
  caption: ((before: unknown, after: unknown, nameOf: NameOf) => Caption) | null
}
/** The words of a game, from views of its own. The one before is missing at the start. */
interface Words<View> {
  viewSchema: z.ZodType<View>
  tell: (before: View | undefined, view: View, nameOf: NameOf) => string | null
  caption: ((before: View | undefined, view: View, nameOf: NameOf) => Caption) | null
}

export function lookOf<View>({
  viewSchema,
  tell,
  caption,
  Table,
}: Words<View> & Pick<TableLook, 'Table'>): TableLook {
  const read = (view: unknown) => viewSchema.safeParse(view).data
  return {
    Table,
    tell(before, after, nameOf) {
      const view = read(after)
      return view ? tell(read(before), view, nameOf) : null
    },
    caption:
      caption &&
      ((before, after, nameOf) => {
        const view = read(after)
        return view ? caption(read(before), view, nameOf) : ['']
      }),
  }
}

interface EndProps<View> {
  view: View
  outcome: Outcome
  nameOf: NameOf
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

/** The look of a game in which one side beats the other. */
export function duelLook<View extends { me: number }, Action>({
  actionSchema,
  outcomeOf,
  Board,
  End,
  ...words
}: Words<View> & {
  actionSchema: z.ZodType<Action>
  outcomeOf: (view: View, alone: boolean) => Outcome | null
  Board: (props: BoardProps<View, Action>) => ReactNode
  End: (props: EndProps<View>) => ReactNode
}) {
  const { viewSchema } = words
  return lookOf({ ...words, Table: DuelTable })

  function DuelTable({ actions, alone = false, final, ...props }: DuelTableProps) {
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
export const allScores = (
  sides: number,
  mine: number,
  labelOf: (side: number) => string,
  valueOf: (side: number) => number,
): Score[] =>
  range(0, sides - 1)
    .toSorted((a, b) => Number(b === mine) - Number(a === mine))
    .map((side) => ({ value: valueOf(side), label: labelOf(side) }))

/** A computer plays on for the cup, but a person who is out need not wait for that. */
export const cupOutcome = (view: CupView, alone: boolean) =>
  view.phase !== 'over' && alone && isOut(view, view.me)
    ? 'lost'
    : outcome(view.phase === 'over', view.winner, view.me)

export const wonBy = (name: string) => ({
  title: t(`${name} wins`, `${name} gewinnt`),
  button: t(`${name} has won`, `${name} hat gewonnen`),
})

/** With more than one other side, “You have lost” does not tell who has won. */
export const lostTo = (
  ended: Outcome,
  sides: number,
  winner: number | null,
  nameOf: EndProps<never>['nameOf'],
) => (ended === 'lost' && sides > 2 && winner !== null ? wonBy(nameOf(winner)) : {})

const inCupSchema = z.object({ mine: z.object({ view: z.looseObject({}) }) })
/** The duel or the hand of whoever looks, without the other table. */
function ownPart(view: unknown) {
  if (isCup(view)) return inCupSchema.safeParse(view).data?.mine.view ?? null
  return typeof view === 'object' && view !== null && 'teams' in view && 'hand' in view
    ? view.hand
    : view
}
const isCup = (view: unknown) => typeof view === 'object' && view !== null && 'cup' in view
/** Who has answered a question. */
const ASIDE = new Set(['signals', 'ready', 'waiting'])
/** What of a table is looked at again: the own duel, without answers to a question. */
const essence = (view: unknown) =>
  JSON.stringify(ownPart(view), (key, value: unknown) => (ASIDE.has(key) ? undefined : value))
/** An answer to a question, or a move in another duel, is no move here. */
export const looksSame = (a: unknown, b: unknown) => essence(a) === essence(b)
