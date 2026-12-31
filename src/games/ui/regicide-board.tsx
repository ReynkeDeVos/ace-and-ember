import { cn } from 'cn'
import { Shield, Swords } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { ActionPanel, ConfirmButton, Meter } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, suitName, type Card } from '#/games/cards'
import {
  attackOf,
  canYield,
  healthOf,
  incomingDamage,
  isImmune,
  playBlocked,
  previewAttack,
  shieldOf,
  SOLO_JESTERS,
  sumOf,
  type AttackPreview,
  type RegicideAction,
  type RegicideEvent,
  type RegicideView,
  type Signal,
} from '#/games/regicide'
import { useCoach } from '#/lib/coach'
import { travels } from '#/lib/motion'
import { useDeal } from '#/lib/use-deal'

export interface SeatInfo {
  name: string
  online: boolean
}

interface BoardProps {
  view: RegicideView
  /** Empty when played alone. */
  seats: SeatInfo[]
  /** A message that matters more than the usual hint, such as a lost connection. */
  notice?: string | null
  onAction: (action: RegicideAction) => void
  onSignal?: (signal: Signal) => void
  /** Replaces the moves once the game is over. */
  result?: ReactNode
}

const ORDER = { clubs: 0, diamonds: 1, hearts: 2, spades: 3 }
const sorted = (cards: readonly Card[]) =>
  cards.toSorted(
    (a, b) => a.rank - b.rank || (a.suit && b.suit ? ORDER[a.suit] - ORDER[b.suit] : 0),
  )

/** What brought the end, while the last blow still lands. */
export function lastWords(view: RegicideView) {
  if (view.phase === 'won') return `The ${cardName(view.enemy)} falls.`
  // Whoever has just paid, or won a round, loses because a turn begins with an empty hand.
  const last = view.events.at(-1)?.type
  const struck =
    last === 'attack' || last === 'yield' || (last === 'refill' && view.handCounts[view.turn])
  return struck
    ? `The ${cardName(view.enemy)} hits for ${incomingDamage(view)}.`
    : 'No card is left to play.'
}

export function RegicideBoard(props: BoardProps) {
  const { view, seats, result } = props
  const dealt = useDeal(view.events.length === 0 && view.played.length === 0)
  const coached = useCoach() !== null
  const suffering = view.phase === 'suffer' && view.turn === view.me
  // A choice only counts for the hand and the question it was made for.
  const moment = `${suffering} ${view.hand.map((card) => card.id).join()}`
  const [choice, setChoice] = useState<{ moment: string; ids: string[] }>({ moment, ids: [] })
  const chosen =
    choice.moment === moment ? view.hand.filter((card) => choice.ids.includes(card.id)) : []
  const blocked = suffering ? null : playBlocked(chosen)
  const preview =
    !suffering && chosen.length > 0 && chosen[0]?.rank !== 0 && !blocked
      ? previewAttack(view, chosen)
      : null

  const fits = (card: Card) =>
    suffering || chosen.length === 0 || chosen.includes(card) || !playBlocked([...chosen, card])

  function toggle(card: Card) {
    const next = chosen.includes(card)
      ? chosen.filter((c) => c !== card)
      : fits(card)
        ? [...chosen, card]
        : [card]
    setChoice({ moment, ids: next.map((c) => c.id) })
  }

  return (
    <>
      {dealt ? (
        <Enemy key={view.enemy.id} view={view} preview={preview} />
      ) : (
        <div className="h-46 shrink-0 short:h-38" />
      )}
      {seats.length > 0 && <Seats view={view} seats={seats} />}
      <Played view={view} dealt={dealt} />

      <div
        className={cn(
          'relative grid min-h-0 flex-1 gap-2 px-3 pt-4 pb-3',
          view.hand.length > 4
            ? 'grid-cols-4 grid-rows-[repeat(2,minmax(0,auto))] content-center'
            : 'max-h-44 grid-cols-4 grid-rows-1',
          // With a coach and other players there is only room for one row on a short screen.
          coached &&
            view.hand.length > 4 &&
            seats.length > 0 &&
            'tight:grid-cols-7 tight:grid-rows-1 tight:gap-1',
        )}
      >
        {!dealt && <Deck game="regicide" />}
        {(dealt ? sorted(view.hand) : []).map((card) => {
          const isChosen = chosen.includes(card)
          return (
            <button
              key={card.id}
              type="button"
              aria-pressed={isChosen}
              aria-label={card.rank === 0 ? 'Jester' : cardName(card)}
              disabled={!!result}
              onClick={() => toggle(card)}
              className={cn(
                'card-place min-h-0 rounded-card transition-[translate] duration-200 ease-paper',
                isChosen && '-translate-y-2 outline-4 outline-offset-0 outline-light',
              )}
            >
              <span
                data-card={card.id}
                style={travels(card.id)}
                className={cn(
                  'block size-full transition-opacity duration-200',
                  !fits(card) && 'opacity-55',
                )}
              >
                <CardFace card={card} game="regicide" />
              </span>
            </button>
          )
        })}
      </div>

      {result || (
        <div inert={!dealt} className="contents">
          {/* A second tap on the button that started the game must not play a move. */}
          <Moves {...props} chosen={chosen} blocked={blocked} preview={preview} />
        </div>
      )}
    </>
  )
}

function Enemy({ view, preview }: { view: RegicideView; preview: AttackPreview | null }) {
  const { enemy, damage } = view
  const health = Math.max(0, healthOf(enemy) - damage)
  const attack = attackOf(enemy)
  const shield = shieldOf(view) + (preview?.shield ?? 0)
  const hit = Math.max(0, attack - shield)
  const suit = enemy.suit ?? 'clubs'
  const left = health - (preview?.damage ?? 0)
  // The royal reels from a hit, and leans in when it hits back.
  const struck = damage > 0 && view.events.some((event) => event.type === 'attack')
  const strikes = view.phase === 'suffer' || view.phase === 'lost'

  return (
    <section aria-label="Enemy" className="flex h-46 shrink-0 gap-4 px-4 short:h-38">
      <div className="aspect-[5/7] h-full" style={travels(enemy.id, 'royal')}>
        <div
          key={`${damage} ${view.phase} ${view.turn}`}
          className={cn(
            'h-full',
            struck && (strikes ? 'animate-recoil-lunge' : 'animate-recoil'),
            !struck && strikes && 'animate-lunge',
          )}
        >
          <CardFace card={enemy} game="regicide" className="shadow-lift" />
        </div>
      </div>
      <div
        style={{
          viewTransitionName: `about-${enemy.id}`,
          viewTransitionClass: 'royal-text',
        }}
        className="flex min-w-0 flex-1 flex-col justify-between py-0.5"
      >
        <h2 className="text-3xl short:text-2xl">{cardName(enemy)}</h2>
        <div>
          <p className="mb-1 flex items-baseline justify-between text-lg">
            <span className="relative">
              <Change value={health} good="down" className="-top-3 left-full ml-2" />
              <strong className="font-display text-3xl leading-none font-normal lining-nums tabular-nums">
                {health}
              </strong>{' '}
              health
            </span>
            {preview && (
              <span className="font-extrabold text-light">
                {left > 0 ? `${left} after this` : left === 0 ? 'Exact kill' : 'Falls'}
              </span>
            )}
          </p>
          <Meter
            label="Enemy health"
            value={health}
            max={healthOf(enemy)}
            preview={preview?.damage ?? 0}
          />
        </div>
        <p className="flex items-center gap-2 text-lg">
          <Swords className="size-5 text-light" aria-hidden="true" />
          <span>
            Hits for <strong className="text-xl lining-nums tabular-nums">{hit}</strong>
          </span>
          <span className="relative">
            <Change value={shieldOf(view)} good="up" className="-top-2 left-full ml-1.5" />
            {shield > 0 && (
              <span className="flex items-center gap-1 text-glow-spades">
                <Shield className="size-5" aria-hidden="true" /> {shield}
                <span className="sr-only">blocked</span>
              </span>
            )}
          </span>
        </p>
        <p className="flex items-center gap-2 text-base">
          <SuitShape suit={suit} className={cn('w-5', SUIT_GLOW[suit])} />
          {isImmune(view, suit) ? `Immune to ${suitName(suit)}` : 'Immunity is broken'}
        </p>
      </div>
    </section>
  )
}

function Seats({ view, seats }: { view: RegicideView; seats: SeatInfo[] }) {
  return (
    <ul className="mt-2 flex shrink-0 gap-2 px-4">
      {seats.map((seat, i) => (
        <li
          // Two friends may share a name, their seat is unique.
          // oxlint-disable-next-line react/no-array-index-key
          key={i}
          aria-current={view.turn === i}
          className={cn(
            'min-w-0 flex-1 rounded-sm px-2 py-1 text-base leading-tight',
            view.turn === i ? 'bg-paper text-ink' : 'bg-panel text-paper',
          )}
        >
          <span className="block truncate font-extrabold">{i === view.me ? 'You' : seat.name}</span>
          <span className="block truncate">
            {!seat.online
              ? 'Offline'
              : view.signals[i] === 'ready'
                ? 'Good play'
                : view.signals[i] === 'pass'
                  ? 'Rather not'
                  : `${view.handCounts[i]} ${view.handCounts[i] === 1 ? 'card' : 'cards'}`}
          </span>
        </li>
      ))}
    </ul>
  )
}

function Played({ view, dealt }: { view: RegicideView; dealt: boolean }) {
  const cards = view.played.flatMap((play) => play.cards)
  return (
    <div className="mt-2 flex h-11 shrink-0 items-center gap-3 px-4">
      <div aria-label="Played against this enemy" className="flex h-full min-w-0 flex-1 gap-0.5">
        {cards.length === 0 && (
          <p className="self-center text-base text-paper-dim">Nothing played yet</p>
        )}
        {cards.map((card) => (
          <span
            key={card.id}
            role="img"
            aria-label={cardName(card)}
            style={travels(card.id, 'played')}
            className="h-full w-8 min-w-5 shrink"
          >
            <CardFace card={card} game="regicide" />
          </span>
        ))}
      </div>
      <Drawer>
        <DrawerTrigger className="min-h-11 shrink-0 text-right text-base leading-tight">
          <span className="grid grid-cols-[auto_auto] items-center gap-x-2.5">
            {dealt ? (
              <Pile
                game="regicide"
                empty={view.tavernCount === 0}
                className="row-span-2 h-10 w-7"
              />
            ) : (
              <span className="row-span-2 h-10 w-7" />
            )}
            <span className="relative block">
              <Change value={view.tavernCount} className="-top-2 right-full mr-1" />
              <strong className="lining-nums tabular-nums">{view.tavernCount}</strong> in the tavern
            </span>
            <span className="relative block underline decoration-paper/50 underline-offset-3">
              <Change value={view.discard.length} className="-top-1 right-full mr-1" />
              <strong className="lining-nums tabular-nums">{view.discard.length}</strong> discarded
            </span>
          </span>
        </DrawerTrigger>
        <DrawerContent
          title="The piles"
          description={`${view.castleCount} more royals wait in the castle. ${view.tavernCount} cards are left to draw.`}
          footer={<DrawerClose render={<Button>Back to the table</Button>} />}
        >
          <h3 className="mt-5 text-2xl">Discarded</h3>
          {view.discard.length === 0 ? (
            <p className="mt-1 text-lg">Nothing yet. Hearts bring cards back from here.</p>
          ) : (
            <ul className="mt-2 grid grid-cols-6 gap-2">
              {sorted(view.discard).map((card) => (
                <li key={card.id} aria-label={cardName(card)} className="aspect-[5/7]">
                  <CardFace card={card} game="regicide" />
                </li>
              ))}
            </ul>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  )
}

function Moves({
  view,
  seats,
  notice,
  onAction,
  onSignal,
  chosen,
  blocked,
  preview,
}: BoardProps & {
  chosen: Card[]
  blocked: string | null
  preview: AttackPreview | null
}) {
  const solo = seats.length === 0
  const myTurn = view.turn === view.me
  const nameOf = (player: number) =>
    player === view.me ? 'You' : (seats[player]?.name ?? 'Someone')
  const news = describe(view.events, nameOf)
  const cardIds = chosen.map((card) => card.id)

  const jester = solo && (
    <ConfirmButton
      label={`Jester (${SOLO_JESTERS - view.jestersUsed})`}
      title="Use a Jester?"
      description="You discard your whole hand and draw 8 new cards. Every Jester costs you a medal."
      confirm="Use it"
      disabled={view.jestersUsed >= SOLO_JESTERS}
      onConfirm={() => onAction({ type: 'refill' })}
    />
  )

  // A computer does not read signals.
  if (view.phase === 'chooseNext' && (myTurn || onSignal)) {
    if (myTurn)
      return (
        <ActionPanel hint={notice ?? 'Immunity is broken. Who goes next?'}>
          {seats.map((seat, player) => (
            <Button
              // oxlint-disable-next-line react/no-array-index-key
              key={player}
              variant={view.signals[player] === 'ready' ? 'primary' : 'quiet'}
              className="min-w-0"
              onClick={() => onAction({ type: 'chooseNext', player })}
            >
              <span className="truncate">{player === view.me ? 'Me' : seat.name}</span>
            </Button>
          ))}
        </ActionPanel>
      )
    return (
      <ActionPanel hint={notice ?? `${nameOf(view.turn)} played a Jester and picks who goes next.`}>
        {(['pass', 'ready'] as const).map((signal) => {
          const sent = view.signals[view.me] === signal
          return (
            <Button
              key={signal}
              aria-pressed={sent}
              variant={sent ? 'primary' : 'quiet'}
              onClick={() => onSignal?.(signal)}
            >
              {signal === 'pass' ? 'Rather not me' : 'I have a good play'}
            </Button>
          )
        })}
      </ActionPanel>
    )
  }

  if (!myTurn)
    return (
      <ActionPanel hint={notice ?? news}>
        <Button disabled>
          {view.phase === 'suffer'
            ? `${nameOf(view.turn)} takes the hit`
            : `${nameOf(view.turn)} is thinking`}
        </Button>
      </ActionPanel>
    )

  if (view.phase === 'suffer') {
    const need = incomingDamage(view)
    const paid = sumOf(chosen)
    return (
      <ActionPanel
        hint={
          notice ??
          (sumOf(view.hand) < need
            ? `You cannot pay ${need}. Only a Jester saves you.`
            : `The ${cardName(view.enemy)} hits for ${need}. Choose cards to discard.`)
        }
      >
        {jester}
        <Button disabled={paid < need} onClick={() => onAction({ type: 'suffer', cardIds })}>
          {paid < need ? `${paid} of ${need}` : `Discard ${paid}`}
        </Button>
      </ActionPanel>
    )
  }

  const jesterChosen = chosen[0]?.rank === 0
  const idle =
    view.hand.length === 0
      ? `Your hand is empty. ${solo ? 'Only a Jester helps now.' : 'You have to yield.'}`
      : news
  return (
    <ActionPanel
      hint={
        notice ??
        (jesterChosen
          ? 'Breaks the enemy’s immunity. You choose who goes next.'
          : preview
            ? effects(preview)
            : chosen.length > 0
              ? blocked
              : idle)
      }
    >
      {jester}
      {!solo && (
        <Button
          variant="quiet"
          disabled={!canYield(view)}
          onClick={() => onAction({ type: 'yield' })}
        >
          Yield
        </Button>
      )}
      <Button
        disabled={chosen.length === 0 || !!blocked}
        onClick={() => onAction({ type: 'attack', cardIds })}
      >
        {jesterChosen
          ? 'Play the Jester'
          : preview
            ? `Attack for ${preview.damage}`
            : 'Choose cards'}
      </Button>
    </ActionPanel>
  )
}

function effects({ damage, draw, heal, shield, blocked, value }: AttackPreview): string {
  const parts = [
    damage > value && 'double damage',
    heal > 0 && `recover up to ${heal} cards`,
    draw > 0 && `draw up to ${draw}`,
    shield > 0 && `block ${shield}`,
    ...blocked.map((suit) => `no power from ${suitName(suit)}`),
  ].filter((part) => part !== false)
  const text = parts.join(', ')
  return text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}.` : `Deals ${damage}.`
}

function describe(events: RegicideEvent[], nameOf: (player: number) => string): string {
  if (events.length === 0) return 'The first royal blocks the way.'
  return events
    .map((event) => {
      const who = nameOf(event.player)
      switch (event.type) {
        case 'attack': {
          const extra = [
            event.healed > 0 && `recovered ${event.healed}`,
            event.drawn > 0 && `drew ${event.drawn}`,
            event.shield > 0 && `blocked ${event.shield}`,
          ].filter((part) => part !== false)
          return `${who} dealt ${[event.damage, ...extra].join(', ')}.`
        }
        case 'defeated':
          return event.exact
            ? `The ${cardName(event.enemy)} joins you!`
            : `The ${cardName(event.enemy)} falls.`
        case 'yield':
          return `${who} yielded.`
        case 'jester':
          return `${who} played a Jester.`
        case 'refill':
          return `${who} drew a new hand.`
        case 'suffered':
          return `${who} took the hit with ${event.cards.length === 1 ? '1 card' : `${event.cards.length} cards`}.`
        case 'blocked':
          return 'The hit is fully blocked.'
      }
    })
    .join(' ')
}
