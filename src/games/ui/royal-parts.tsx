import { cn } from 'cn'
import { Swords, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { CardBack, CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Pile } from '#/components/deck'
import { Ending, ToAllGames, type Score } from '#/components/ending'
import { BackToTable } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { medals } from '#/games/best-score'
import { cardName, rankLabel, suitName, type AnyCard, type AnySuit } from '#/games/cards'
import type { GameId } from '#/games/catalog'
import type { InfernoView } from '#/games/inferno'
import type { RegicideView } from '#/games/regicide'
import { t } from '#/lib/language'
import type { Mat } from '#/lib/mat'
import { travels } from '#/lib/motion'

import { Field } from './mat-parts'

/** What the boards of Regicide and Inferno have in common. */

const ORDER = { stars: 0, clubs: 1, diamonds: 2, hearts: 3, spades: 4 }
export const sorted = <C extends AnyCard>(cards: readonly C[]) =>
  cards.toSorted(
    (a, b) => a.rank - b.rank || (a.suit && b.suit ? ORDER[a.suit] - ORDER[b.suit] : 0),
  )

type RoyalView = RegicideView | InfernoView

/** Who was cut down by the last move. A royal that is hit exactly changes sides instead. */
export const fallenIn = ({ events, phase }: Pick<RoyalView, 'events' | 'phase'>): AnyCard | null =>
  events.flatMap((event) =>
    event.type === 'defeated' && (!event.exact || phase === 'won') ? [event.enemy] : [],
  )[0] ?? null

/** What an attack brings besides its damage. */
export const gainsOf = ({ healed, drawn, shield }: Record<'healed' | 'drawn' | 'shield', number>) =>
  [
    healed > 0 && t(`recovered ${healed}`, `${healed} zurückgeholt`),
    drawn > 0 && t(`drew ${drawn}`, `${drawn} gezogen`),
    shield > 0 && t(`blocked ${shield}`, `${shield} abgewehrt`),
  ].filter((part) => part !== false)

/** How far everybody came, for the last scene. */
export const royalsBeaten = (value: number, all: number) => ({
  value,
  label: t(`of ${all} royals defeated`, `von ${all} Adligen besiegt`),
})

/** The last scene of a game that all win or lose together. Null while it runs. */
export function teamEnding({
  game,
  view: { phase, enemy },
  beaten,
  last,
  notice,
  actions,
}: {
  game: 'regicide' | 'inferno'
  view: { phase: string; enemy: AnyCard }
  beaten: Score
  last: ReactNode
  notice: string | null | undefined
  actions: ReactNode
}) {
  const won = phase === 'won'
  return (
    (won || phase === 'lost') && (
      <Ending
        won={won}
        team
        title={
          won
            ? t('The realm is free', 'Das Reich ist frei')
            : t('All have fallen', 'Alle sind gefallen')
        }
        last={last}
        scores={[beaten]}
        hero={<CardFace card={enemy} game={game} className="shadow-lift" />}
        actions={actions}
      >
        {won && (
          <p>
            {t(
              'You defeated the last King together.',
              'Ihr habt den letzten König gemeinsam besiegt.',
            )}
          </p>
        )}
        {notice && <p className="font-bold text-light">{notice}</p>}
      </Ending>
    )
  )
}

/** The last scene of a game for one. */
export function RoyalEnding({
  game,
  view: { phase, enemy, jestersUsed },
  beaten,
  last,
  wonText,
  onRestart,
}: {
  game: GameId
  view: Pick<RoyalView, 'phase' | 'enemy' | 'jestersUsed'>
  beaten: Score
  last: ReactNode
  wonText: string
  onRestart: () => void
}) {
  const won = phase === 'won'
  return (
    <Ending
      won={won}
      title={
        won
          ? (medals()[jestersUsed] ?? t('Victory', 'Sieg'))
          : t('You have fallen', 'Du bist gefallen')
      }
      last={last}
      scores={[beaten]}
      hero={<CardFace card={enemy} game={game} className="shadow-lift" />}
      actions={
        <>
          <ToAllGames />
          <Button size="large" onClick={onRestart}>
            {t('Play again', 'Noch einmal')}
          </Button>
        </>
      }
    >
      <p>
        {won
          ? wonText
          : t(`The ${cardName(enemy)} was too strong.`, `${cardName(enemy)} war zu stark.`)}
      </p>
    </Ending>
  )
}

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

/** The edge of the stage glows red while you have to pay for a hit. */
export function ThreatEdge() {
  return (
    <span
      data-threat=""
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 animate-threat shadow-[inset_0_0_2.25rem_var(--color-danger),inset_0_0_0.6rem_var(--color-danger)] wide:shadow-[inset_0_0_5rem_var(--color-danger),inset_0_0_1rem_var(--color-danger)]"
    />
  )
}

/** The places of the hand where no card lies. */
export function FreePlaces({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <span
          // oxlint-disable-next-line react/no-array-index-key
          key={i}
          data-free=""
          aria-hidden="true"
          className="card-place rounded-card border-2 border-dashed border-paper/20"
        />
      ))}
      {count > 0 && (
        <span className="sr-only">{t(`Room for ${count} more`, `Noch Platz für ${count}`)}</span>
      )}
    </>
  )
}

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
  { phase, turn, events }: Pick<RoyalView, 'phase' | 'turn' | 'events'>,
  damage: number,
) {
  const last = events.at(-1)?.type
  // Whoever loses after another move had no card left, and nothing hit them.
  const lost = phase === 'lost' && (last === 'attack' || last === 'yield')
  if (phase === 'suffer' || lost) return { seat: turn, n: damage }
  const stopped = events.find(({ type }) => type === 'blocked')
  return stopped ? { seat: stopped.player } : null
}

/**
 * The play mat of Regicide and Inferno, as the rules lay it out: the castle, the enemy before it with
 * the cards that fight it, and the tavern beside the discard pile. Your hand comes below.
 */
export function RoyalMat({
  mat,
  castle,
  enemy,
  played,
  piles,
  beside,
  roomy = false,
}: Record<'castle' | 'enemy' | 'played' | 'piles' | 'beside', ReactNode> & {
  mat: Mat
  /** There is more than names beside the cards that were played. */
  roomy?: boolean
}) {
  return (
    <div
      className={cn(
        'grid min-h-0 gap-3 px-4 *:min-h-0 *:min-w-0',
        mat === 'wide'
          ? 'flex-[1.55] grid-rows-[minmax(0,1.75fr)_minmax(0,1fr)] [grid-template-areas:"castle_enemy_piles""castle_played_beside"]'
          : 'flex-[3.6] grid-cols-[minmax(0,1fr)_19rem] grid-rows-[minmax(0,1.9fr)_minmax(0,0.9fr)_minmax(0,1.5fr)_auto] [grid-template-areas:"enemy_enemy""castle_castle""played_piles""beside_beside"]',
        mat === 'wide' &&
          (roomy
            ? 'grid-cols-[17rem_minmax(0,1fr)_max(23rem,370px)]'
            : 'grid-cols-[17rem_minmax(0,1fr)_19rem]'),
      )}
    >
      <div className="grid [grid-area:enemy]">{enemy}</div>
      <div className="grid [grid-area:castle]">{castle}</div>
      <div className="grid [grid-area:played]">{played}</div>
      <div className="grid [grid-area:piles]">{piles}</div>
      <div className="grid content-start [grid-area:beside]">{beside}</div>
    </div>
  )
}

/** Who still waits in the castle. A place gets free when its royal comes out to fight. */
export function CastleField({
  mat,
  game,
  royals,
  all,
  enemy,
  phase,
}: {
  mat: Mat
  game: GameId
  royals: readonly AnyCard[]
  all: readonly AnyCard[]
  enemy: AnyCard
  phase: string
}) {
  return (
    <Field
      title={t('The castle', 'Das Schloss')}
      aside={t(`${royals.length} to come`, `noch ${royals.length}`)}
    >
      <ul
        style={
          mat === 'wide'
            ? {
                gridTemplate: `repeat(3, minmax(0, 1fr)) / repeat(${all.length / 3}, minmax(0, 1fr))`,
              }
            : { gridTemplate: `minmax(0, 1fr) / repeat(${all.length}, minmax(0, 1fr))` }
        }
        className="grid min-h-0 flex-1 gap-1.5"
      >
        {all.map((card) => {
          const waits = royals.some(({ id }) => id === card.id)
          const fights = card.id === enemy.id && phase !== 'won'
          return (
            <li
              key={card.id}
              aria-label={`${cardName(card)}, ${waits ? t('can still come', 'kann noch kommen') : fights ? t('fighting now', 'kämpft gerade') : t('gone', 'weg')}`}
              className="card-place min-h-0 min-w-0"
            >
              {waits ? (
                <CardFace card={card} game={game} />
              ) : (
                <span
                  className={cn(
                    'flex size-full flex-col items-center justify-center gap-0.5 rounded-card bg-black/30 font-display text-xl leading-none',
                    fights ? 'text-light' : 'text-paper/25',
                  )}
                >
                  {fights ? (
                    <Swords className="size-6" aria-hidden="true" />
                  ) : (
                    <>
                      {rankLabel(card)}
                      {card.suit && <SuitShape suit={card.suit} className="w-3.5" />}
                    </>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </Field>
  )
}

/** The cards that fight this enemy, so large that everybody can count them again. */
export function PlayedField({
  title,
  cards,
  open,
  game,
  nameOf,
  empty,
}: {
  title: string
  cards: readonly AnyCard[]
  /** These do not count yet. */
  open?: readonly AnyCard[]
  game: GameId
  nameOf: (card: AnyCard) => string
  empty: string
}) {
  const all = open ? [...cards, ...open] : cards
  return (
    <Field title={title} aria-label={title}>
      <div className="flex min-h-0 flex-1 gap-1.5">
        {all.length === 0 && <p className="text-lg leading-tight text-paper-dim">{empty}</p>}
        {all.map((card) => (
          <span
            key={card.id}
            role="img"
            aria-label={nameOf(card)}
            style={travels(card.id, 'played')}
            className={cn(
              'aspect-[5/7] h-full max-h-32 min-w-5 shrink rounded-card',
              open?.includes(card) && 'outline-2 outline-light',
            )}
          >
            <CardFace card={card} game={game} />
          </span>
        ))}
      </div>
    </Field>
  )
}

/** The tavern and the discard pile beside each other. The discard pile can be looked through. */
export function PilesField({
  game,
  dealt,
  tavern,
  discard,
  fallen,
  next,
  back,
  children,
}: {
  game: GameId
  dealt: boolean
  tavern: number
  discard: readonly AnyCard[]
  /** Who was just cut down. It lies here once its two halves are gone. */
  fallen: AnyCard | null
  /** What both become with the chosen cards. Null where that is not sure yet. */
  next: { tavern: number; discard: number | null } | null | undefined
  /** How many cards hearts have just brought back. The key starts it again. */
  back: { key: string; count: number } | null
  /** The drawer with everything that lies there. */
  children: ReactNode
}) {
  const top = discard.at(-1)
  const place = 'relative mx-auto block aspect-[5/7] min-h-0 max-w-full flex-1'
  return (
    <div className="grid min-h-0 grid-cols-2 gap-3">
      <Field title={t('Tavern', 'Taverne')}>
        <span className={place}>
          {dealt && <Pile game={game} empty={tavern === 0} className="size-full" />}
          {back && (
            <PassOn
              key={back.key}
              game={game}
              count={back.count}
              suit="hearts"
              from="10rem 0"
              to="0 0"
            />
          )}
        </span>
        <span className="relative shrink-0 text-center text-base leading-tight">
          <Change value={tavern} className="-top-2 right-2" />
          <strong className="text-xl lining-nums tabular-nums">{tavern}</strong>
          {next && next.tavern !== tavern && <After value={next.tavern} />}{' '}
          {t(tavern === 1 ? 'card' : 'cards', tavern === 1 ? 'Karte' : 'Karten')}
        </span>
      </Field>
      <Drawer>
        <DrawerTrigger className="grid min-h-0 text-left">
          <Field
            title={t('Discard', 'Ablage')}
            className="transition-[filter] duration-150 hover:brightness-125"
          >
            <span
              data-pile="discard"
              className={cn(place, 'rounded-card border-2 border-dashed border-paper/20')}
            >
              {top && (
                <span
                  key={top.id}
                  style={top.id === fallen?.id ? undefined : travels(top.id, 'still')}
                  className={cn('absolute -inset-0.5', top.id === fallen?.id && 'animate-after')}
                >
                  <CardFace card={top} game={game} />
                </span>
              )}
            </span>
            <span className="relative shrink-0 text-center text-base leading-tight">
              <Change value={discard.length} className="-top-2 right-2" />
              <span className="underline decoration-paper/50 underline-offset-3">
                <strong className="text-xl lining-nums tabular-nums">{discard.length}</strong>
                {next?.discard != null && next.discard !== discard.length && (
                  <After value={next.discard} />
                )}{' '}
                {t(
                  discard.length === 1 ? 'card' : 'cards',
                  discard.length === 1 ? 'Karte' : 'Karten',
                )}
              </span>
            </span>
          </Field>
        </DrawerTrigger>
        {children}
      </Drawer>
    </div>
  )
}

/** The same on a phone: a strip of small cards, and both piles beside it. */
export function PlayedStrip({
  game,
  cards,
  open,
  nameOf,
  view,
  dealt,
  next,
  children,
}: {
  game: GameId
  cards: readonly AnyCard[]
  /** They do not count yet, so they stand out. */
  open?: readonly AnyCard[]
  nameOf: (card: AnyCard) => string
  view: Pick<RoyalView, 'events' | 'tavernCount' | 'discard'>
  dealt: boolean
  /** What both piles become with the chosen cards. Null where that is not sure yet. */
  next: { tavern: number; discard: number | null } | null
  /** The drawer with everything that lies there. */
  children: ReactNode
}) {
  const all = open ? [...cards, ...open] : cards
  const blow = view.events.find((event) => event.type === 'attack')
  return (
    <div className="mt-2 flex h-11 shrink-0 items-center gap-3 px-4">
      <div
        role="group"
        aria-label={t('Played against this enemy', 'Gegen diesen Gegner gespielt')}
        className="flex h-full min-w-0 flex-1 gap-0.5"
      >
        {all.length === 0 && (
          <p className="self-center text-base leading-tight text-paper-dim">
            {t('No cards played', 'Nichts gespielt')}
          </p>
        )}
        {all.map((card) => (
          <span
            key={card.id}
            role="img"
            aria-label={nameOf(card)}
            style={travels(card.id, 'played')}
            className={cn(
              'h-full w-8 shrink rounded-card',
              // Mages and friends bring more cards into one attack.
              game === 'inferno' ? 'min-w-4' : 'min-w-5',
              open?.includes(card) && 'outline-2 outline-light',
            )}
          >
            <CardFace card={card} game={game} />
          </span>
        ))}
      </div>
      <Drawer>
        <DrawerTrigger className="min-h-11 shrink-0 text-right text-base leading-tight">
          <span className="grid grid-cols-[auto_auto] items-center gap-x-2.5">
            <span className="relative row-span-2 h-10 w-7">
              {dealt && <Pile game={game} empty={view.tavernCount === 0} className="size-full" />}
              {blow && blow.healed > 0 && (
                <PassOn
                  key={`back ${JSON.stringify(view.events)}`}
                  game={game}
                  count={blow.healed}
                  suit="hearts"
                  from="6rem 2rem"
                  to="0 0"
                />
              )}
            </span>
            <span className="relative block">
              <Change value={view.tavernCount} className="-top-2 right-full mr-1" />
              <strong className="lining-nums tabular-nums">{view.tavernCount}</strong>
              {next && next.tavern !== view.tavernCount && <After value={next.tavern} />}{' '}
              {t('in the tavern', 'in der Taverne')}
            </span>
            <span
              data-pile="discard"
              className="relative block underline decoration-paper/50 underline-offset-3"
            >
              <Change value={view.discard.length} className="-top-1 right-full mr-1" />
              <strong className="lining-nums tabular-nums">{view.discard.length}</strong>
              {next?.discard != null && next.discard !== view.discard.length && (
                <After value={next.discard} />
              )}{' '}
              {t('discarded', 'abgelegt')}
            </span>
          </span>
        </DrawerTrigger>
        {children}
      </Drawer>
    </div>
  )
}

/** The drawer of the discard pile. */
export function PilesDrawer({
  game,
  view: { castleCount, tavernCount, discard },
  nameOf,
  top,
  children,
}: Pick<Parameters<typeof PileList>[0], 'game' | 'nameOf' | 'top'> & {
  view: Pick<RoyalView, 'castleCount' | 'tavernCount' | 'discard'>
  /** More piles of this game. */
  children?: ReactNode
}) {
  return (
    <DrawerContent
      title={t('The piles', 'Die Stapel')}
      description={t(
        `${castleCount} in the castle, ${tavernCount} in the tavern.`,
        `${castleCount} im Schloss, ${tavernCount} in der Taverne.`,
      )}
      footer={<BackToTable />}
    >
      <PileList
        game={game}
        title={t('Discarded', 'Abgelegt')}
        empty={t(
          'Nothing yet. Hearts bring cards back from here.',
          'Noch nichts. Herz holt Karten von hier zurück.',
        )}
        cards={discard}
        nameOf={nameOf}
        top={top}
      />
      {children}
    </DrawerContent>
  )
}

export function PileList({
  game,
  title,
  empty,
  cards,
  nameOf,
  top = false,
}: {
  game: GameId
  title: string
  empty: string
  cards: readonly AnyCard[]
  nameOf: (card: AnyCard) => string
  /** Says which card lies on top, because the enemy takes that one. */
  top?: boolean | undefined
}) {
  const first = cards.at(-1)
  return (
    <>
      <h3 className="mt-5 text-2xl">{title}</h3>
      {first ? (
        <>
          {top && (
            <p className="text-lg">
              {t(`On top: ${nameOf(first)}`, `Oben liegt: ${nameOf(first)}`)}
            </p>
          )}
          <ul className="mt-2 grid grid-cols-6 gap-2">
            {sorted(cards).map((card) => (
              <li key={card.id} aria-label={nameOf(card)} className="aspect-[5/7]">
                <CardFace card={card} game={game} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-1 text-lg">{empty}</p>
      )}
    </>
  )
}
