import { cn } from 'cn'
import { X } from 'lucide-react'

import { CardBack, CardFace } from '#/components/card-face'
import { BackToTable } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, suitName, type AnyCard, type AnySuit } from '#/games/cards'
import type { GameId } from '#/games/catalog'
import type { InfernoView } from '#/games/inferno'
import type { RegicideView } from '#/games/regicide'
import { t } from '#/lib/language'
import { travels } from '#/lib/motion'

/** What the boards of Regicide and Inferno have in common. */

const ORDER = { stars: 0, clubs: 1, diamonds: 2, hearts: 3, spades: 4 }
export const sorted = <C extends AnyCard>(cards: readonly C[]) =>
  cards.toSorted(
    (a, b) => a.rank - b.rank || (a.suit && b.suit ? ORDER[a.suit] - ORDER[b.suit] : 0),
  )

/** How far everybody came, for the last scene. */
export const royalsBeaten = (value: number, all: number) => ({
  value,
  label: t(`of ${all} royals defeated`, `von ${all} Adligen besiegt`),
})

/** What hearts bring back, and how many cards there are when they are fewer. Null when not yet sure. */
export function recovers(heal: number, there: number | null) {
  const text = t(
    heal === 1 ? 'recover a card' : `recover up to ${heal} cards`,
    heal === 1 ? 'eine Karte zurückholen' : `bis zu ${heal} Karten zurückholen`,
  )
  if (there === null || there >= heal) return text
  return `${text} ${there === 0 ? t('(none there)', '(keine da)') : t(`(only ${there} there)`, `(nur ${there} da)`)}`
}

/** A cut of light over the card, and scraps of paper in the colours of the attack. */
function Blow({ suits, damage }: { suits: AnySuit[]; damage: number }) {
  const shards = Math.min(5 + Math.floor(damage / 3), 14)
  const glow = (i: number) => SUIT_GLOW[suits[i % suits.length] ?? 'clubs']
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      <span className="absolute top-1/2 left-1/2 w-[150%] -translate-1/2 -rotate-50">
        <span
          className={cn(
            'block h-2 origin-left animate-slash bg-paper shadow-[0_0_1.25rem_0.4rem_currentColor]',
            glow(0),
          )}
        />
      </span>
      {Array.from({ length: shards }, (_, i) => (
        <span
          // oxlint-disable-next-line react/no-array-index-key
          key={i}
          style={{
            '--way': `${(i * 360) / shards + (i % 3) * 14}deg`,
            '--far': `${4 + (i % 4)}rem`,
          }}
          className={cn(
            'absolute top-1/2 left-1/2 h-4 w-3 animate-shard bg-current [clip-path:polygon(0_15%,100%_0,70%_100%)]',
            glow(i),
          )}
        />
      ))}
    </span>
  )
}

const HALVES = [
  { side: -1, cut: '[clip-path:polygon(0_0,100%_0,0_100%)]' },
  { side: 1, cut: '[clip-path:polygon(100%_0,100%_100%,0_100%)]' },
]

/** The enemy. It reels from a hit, leans in when it hits back, and falls in two halves. */
export function RoyalCard({
  game,
  enemy,
  fallen,
  last,
  blow,
  damage,
  moment,
  strikes,
  threatens,
}: {
  game: GameId
  enemy: AnyCard
  /** Who was cut down by the last move. */
  fallen: AnyCard | null
  /** Nobody comes after it. */
  last: boolean
  blow: { suits: AnySuit[]; damage: number } | null
  damage: number
  /** Changes with every move that it answers. */
  moment: string
  strikes: boolean
  threatens: boolean
}) {
  const struck = damage > 0 && blow !== null
  return (
    <div className="relative aspect-[5/7] h-full">
      {fallen && (
        <span
          key={fallen.id}
          data-fallen=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        >
          {HALVES.map(({ side, cut }) => (
            <span
              key={side}
              style={{ '--side': side }}
              className={cn('absolute inset-0 animate-cleave', cut)}
            >
              <CardFace card={fallen} game={game} />
            </span>
          ))}
          {blow && <Blow {...blow} />}
        </span>
      )}
      <div
        className={cn('relative h-full', last && fallen && 'invisible')}
        // The last royal lies on the table in two halves already.
        style={last && fallen ? undefined : travels(enemy.id, 'royal')}
      >
        {struck && !fallen && <Blow key={damage} {...blow} />}
        <div
          key={moment}
          className={cn(
            'h-full',
            struck && (strikes ? 'animate-recoil-lunge' : 'animate-recoil'),
            !struck && strikes && 'animate-lunge',
          )}
        >
          <div className={cn('h-full', threatens && 'animate-loom')}>
            <CardFace card={enemy} game={game} className="shadow-lift" />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Who may come next, and behind it all royals. */
export function Castle({
  game,
  royals,
  all,
  enemy,
  phase,
  description,
  columns = 'max-w-80 grid-cols-4',
}: {
  game: GameId
  /** Who is still to come, in order as far as it is known. */
  royals: readonly AnyCard[]
  all: readonly AnyCard[]
  enemy: AnyCard
  phase: string
  description: string
  columns?: string
}) {
  const same = royals.filter(({ rank }) => rank === royals[0]?.rank)
  // The one of stars always comes last of its rank.
  const others = same.filter(({ suit }) => suit !== 'stars')
  const next = others.length > 0 ? others : same
  return (
    <Drawer>
      <DrawerTrigger className="-mt-4 -mb-2 flex min-h-11 shrink-0 items-center self-start text-left text-sm whitespace-nowrap sm:text-base">
        <span className="flex items-center gap-1 sm:gap-1.5">
          <span className="underline decoration-paper/50 underline-offset-3">
            {next[0] ? nextName(next[0]) : t('Last in the castle', 'Letzte Karte im Schloss')}
            {next.length > 1 && '?'}
          </span>
          {next.map(
            ({ id, suit }) =>
              suit && (
                <SuitShape key={id} suit={suit} className={cn('w-3.5 sm:w-4', SUIT_GLOW[suit])} />
              ),
          )}
          <span className="sr-only">
            {next.map(({ suit }) => suit && suitName(suit)).join(', ')}
          </span>
        </span>
      </DrawerTrigger>
      <DrawerContent
        title={t('The castle', 'Das Schloss')}
        description={description}
        footer={<BackToTable />}
      >
        <ul className={cn('mx-auto mt-4 grid gap-2', columns)}>
          {all.map((card) => {
            const waits = royals.some(({ id }) => id === card.id)
            const fights = card.id === enemy.id && phase !== 'won'
            return (
              <li
                key={card.id}
                className={cn(
                  'relative aspect-[5/7] rounded-card',
                  fights && 'outline-4 outline-light',
                )}
              >
                <span
                  role="img"
                  aria-label={`${cardName(card)}, ${waits ? t('can still come', 'kann noch kommen') : fights ? t('fighting now', 'kämpft gerade') : t('gone', 'weg')}`}
                  className={cn('block size-full', !waits && !fights && 'opacity-30 grayscale')}
                >
                  <CardFace card={card} game={game} />
                </span>
                {!waits && !fights && <X className="absolute inset-0 m-auto size-10" />}
              </li>
            )
          })}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}
const nextName = ({ rank }: AnyCard) =>
  rank === 11
    ? t('Next Jack', 'Nächster Bube')
    : rank === 12
      ? t('Next Queen', 'Nächste Dame')
      : t('Next King', 'Nächster König')

/** What a number becomes with the chosen cards. */
export function After({ value }: { value: number }) {
  return (
    <strong className="text-light lining-nums tabular-nums">
      <span aria-hidden="true"> → </span>
      <span className="sr-only">{t(', then ', ', danach ')}</span>
      {value}
    </strong>
  )
}

/** Cards on their way from the discard pile into the tavern. */
export function PassOn({
  game,
  count,
  from,
  to,
  suit,
}: Record<'from' | 'to', string> & { count: number; suit: AnySuit; game: GameId }) {
  return Array.from({ length: Math.min(count, 4) }, (_, i) => (
    <span
      // oxlint-disable-next-line react/no-array-index-key
      key={i}
      aria-hidden="true"
      style={{ '--from': from, '--to': to, '--nth': i }}
      className={cn(
        'pointer-events-none absolute inset-0 z-10 animate-pass-on rounded-sm outline-2 outline-current',
        SUIT_GLOW[suit],
      )}
    >
      <CardBack game={game} />
    </span>
  ))
}

/** Whose seat the royal hits, and for how much. Without a number the shield stopped all of it. */
export function hitOn(
  { phase, turn, events }: Pick<RegicideView | InfernoView, 'phase' | 'turn' | 'events'>,
  damage: number,
) {
  const last = events.at(-1)?.type
  // Whoever loses after another move had no card left, and nothing hit them.
  const lost = phase === 'lost' && (last === 'attack' || last === 'yield')
  if (phase === 'suffer' || lost) return { seat: turn, n: damage }
  const stopped = events.find(({ type }) => type === 'blocked')
  return stopped ? { seat: stopped.player } : null
}
