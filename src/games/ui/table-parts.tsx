import { cn } from 'cn'
import type { ReactNode } from 'react'

import { Ending, Hero } from '#/components/ending'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import type { Outcome } from '#/games/duel'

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
  /** Replaces the moves once the game is over. */
  result?: ReactNode
}

export const namesOf = (seats: readonly SeatInfo[], me: number) => (seat: number) =>
  seat === me ? 'You' : (seats[seat]?.name ?? 'Someone')
/** "You take" and "Anna takes". */
export const does = (name: string, verb: string) =>
  `${name} ${name === 'You' ? verb : /(?:s|sh|ch|x)$/.test(verb) ? `${verb}es` : `${verb}s`}`

export const cardsText = (count = 0) => `${count} ${count === 1 ? 'card' : 'cards'}`

/** Everyone at the table. Whoever decides now stands on light paper. */
export function Players({
  seats,
  me,
  turn,
  children,
}: {
  seats: readonly SeatInfo[]
  me: number
  turn: number | null
  /** The line below the name. */
  children: (seat: number) => ReactNode
}) {
  return (
    <ul className="flex shrink-0 gap-2 px-3 pb-2">
      {seats.map((seat, i) => (
        <li
          // Two friends may share a name, their seat is unique.
          // oxlint-disable-next-line react/no-array-index-key
          key={i}
          aria-current={turn === i}
          data-pile={`seat-${i}`}
          className={cn(
            'relative min-w-0 flex-1 rounded-sm px-2 py-1 text-base leading-tight transition-colors duration-200',
            turn === i ? 'bg-paper text-ink' : 'bg-panel text-paper',
          )}
        >
          <span className="block truncate font-extrabold">{i === me ? 'You' : seat.name}</span>
          <span className="block truncate">{seat.online ? children(i) : 'Offline'}</span>
        </li>
      ))}
    </ul>
  )
}

export function Waiting({ hint, who }: { hint: ReactNode; who: string }) {
  return (
    <ActionPanel hint={hint}>
      <Button disabled>{who} is thinking</Button>
    </ActionPanel>
  )
}

/** The last scene of a game against each other. */
export function DuelEnding({
  outcome,
  title,
  last,
  hero,
  actions,
  children,
}: {
  outcome: Outcome
  /** Said instead of the plain "You win". */
  title?: string
  last: ReactNode
  hero: ReactNode
  actions: ReactNode
  children: ReactNode
}) {
  const won = outcome === 'won'
  return (
    <Ending
      won={won}
      title={title ?? { won: 'You win', lost: 'You lose', draw: 'A draw' }[outcome]}
      last={last}
      hero={<Hero won={won}>{hero}</Hero>}
      actions={actions}
    >
      {children}
    </Ending>
  )
}
