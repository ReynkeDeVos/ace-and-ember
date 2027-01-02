import { cn } from 'cn'
import type { ReactNode } from 'react'

import { SeatGlow } from '#/components/change'
import { Ending, type Score } from '#/components/ending'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import type { Outcome } from '#/games/duel'
import { t } from '#/lib/language'
import type { Seating } from '#/lib/phone-save'

export interface SeatInfo {
  name: string
  online: boolean
}

/** What every board for more than one player gets. */
export interface BoardProps<View, Action> {
  view: View
  /** Everything you can do now. Empty while somebody else decides. */
  moves: Action[]
  seats: SeatInfo[]
  /** A message that matters more than the usual hint, such as a lost connection. */
  notice?: string | null
  onAction: (action: Action) => void
  /** Everybody plays on this device and sits like this. Then nobody is "you". */
  seating?: Seating | undefined
  /** Who has won on this device, also while `view` shows an earlier move. */
  winner?: number | undefined
  /** Replaces the moves once the game is over. */
  result?: ReactNode
}

/** How a board calls whoever holds the phone. */
export const you = () => t('You', 'Du')
export const namesOf = (seats: readonly SeatInfo[], me: number) => (seat: number) =>
  seat === me ? you() : (seats[seat]?.name ?? t('Someone', 'Jemand'))
/** "You take" and "Anna takes". */
export const does = (name: string, verb: string) =>
  `${name} ${name === you() ? verb : /(?:s|sh|ch|x|o)$/.test(verb) ? `${verb}es` : `${verb}s`}`
/** The same in German, where both forms are given: "Du nimmst" and "Anna nimmt". */
export const tut = (name: string, du: string, er: string) => `${name} ${name === you() ? du : er}`

export const cardsText = (count = 0) =>
  `${count} ${count === 1 ? t('card', 'Karte') : t('cards', 'Karten')}`

/** Everyone at the table. Whoever decides now, or has won in the end, stands on light paper. */
export function Players({
  seats,
  me,
  turn,
  holds,
  hit,
  stacked = false,
  className,
  children,
}: {
  seats: readonly SeatInfo[]
  me: number
  turn: number | null
  /** How many cards each seat holds. New ones are seen on their way to the others. */
  holds?: readonly number[]
  /** Who is hit, and for how much until it is paid. Without a number the hit was stopped. */
  hit?: { seat: number; n?: number } | null
  /** They sit beside the play mat, the next one on top and you at the bottom, near your hand. */
  stacked?: boolean
  className?: string
  /** The line below the name. */
  children: (seat: number) => ReactNode
}) {
  // Alone you play both sides, and the first one lies below.
  const own = Math.max(me, 0)
  return (
    <ul
      className={cn(
        'flex shrink-0 gap-2 px-3 pb-2',
        stacked && (seats.length > 2 ? 'grid grid-cols-2' : 'flex-col *:flex-none'),
        className,
      )}
    >
      {seats.map((seat, i) => (
        <li
          // Two friends may share a name, their seat is unique.
          // oxlint-disable-next-line react/no-array-index-key
          key={i}
          aria-current={turn === i}
          style={stacked ? { order: (i - own - 1 + seats.length) % seats.length } : undefined}
          data-pile={`seat-${i}`}
          data-holds={i === me ? undefined : holds?.[i]}
          data-voice={seat.name}
          className={cn(
            'relative min-w-0 flex-1 rounded-sm px-2 py-1 text-base leading-tight transition-colors duration-200',
            turn === i ? 'bg-paper text-ink' : 'bg-panel text-paper',
          )}
        >
          <span className="block truncate font-extrabold">{i === me ? you() : seat.name}</span>
          <span className="block truncate">{seat.online ? children(i) : 'Offline'}</span>
          {hit?.seat === i &&
            (hit.n === undefined ? (
              <SeatGlow key="stopped" stopped className="animate-held" />
            ) : (
              <SeatGlow key="owed" n={hit.n} className="animate-owed" />
            ))}
        </li>
      ))}
    </ul>
  )
}

export function Waiting({ hint, who }: { hint: ReactNode; who: string }) {
  return (
    <ActionPanel hint={hint}>
      <Button disabled>{t(<>{who} is thinking</>, <>Warten auf {who}</>)}</Button>
    </ActionPanel>
  )
}

/** The last scene of a game against each other. */
export function DuelEnding({
  outcome,
  team,
  button,
  title,
  last,
  scores,
  hero,
  actions,
  children,
}: {
  outcome: Outcome
  team?: boolean
  /** Who has won, on the button below the finished table. */
  button?: string | undefined
  /** Said instead of the plain "You win". */
  title?: string | undefined
  last?: ReactNode
  scores?: Score[]
  hero: ReactNode
  actions: ReactNode
  children?: ReactNode
}) {
  const won = outcome === 'won'
  return (
    <Ending
      won={won}
      draw={outcome === 'draw'}
      team={team ?? false}
      button={button}
      title={
        title ??
        {
          won: team ? t('You win', 'Ihr gewinnt') : t('You win', 'Du gewinnst'),
          lost: team ? t('You lose', 'Ihr verliert') : t('You lose', 'Du verlierst'),
          draw: t('A draw', 'Unentschieden'),
        }[outcome]
      }
      last={last}
      scores={scores}
      hero={hero}
      actions={actions}
    >
      {children}
    </Ending>
  )
}
