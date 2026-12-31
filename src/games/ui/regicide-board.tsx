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
import { t } from '#/lib/language'
import { travels } from '#/lib/motion'
import { useDeal } from '#/lib/use-deal'

import { cardsText, tut, you } from './table-parts'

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
  if (view.phase === 'won')
    return t(`The ${cardName(view.enemy)} falls.`, `${cardName(view.enemy)} fällt.`)
  // Whoever has just paid, or won a round, loses because a turn begins with an empty hand.
  const last = view.events.at(-1)?.type
  const struck =
    last === 'attack' || last === 'yield' || (last === 'refill' && view.handCounts[view.turn])
  return struck
    ? t(
        `The ${cardName(view.enemy)} hits for ${incomingDamage(view)}.`,
        `${cardName(view.enemy)} trifft für ${incomingDamage(view)}.`,
      )
    : t('No card is left to play.', 'Keine Karte ist mehr zum Spielen da.')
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
        <div className="h-46 shrink-0 short:h-38 wide:h-56" />
      )}
      {seats.length > 0 && <Seats view={view} seats={seats} />}
      <Played view={view} dealt={dealt} />

      <div
        className={cn(
          'relative grid min-h-0 flex-1 card-row gap-2 px-3 pt-4 pb-3 [--fit:8.5rem]',
          view.hand.length > 4
            ? 'grid-cols-4 grid-rows-[repeat(2,minmax(0,auto))] content-center'
            : 'grid-cols-4 grid-rows-1',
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
              aria-label={card.rank === 0 ? t('Jester', 'Narr') : cardName(card)}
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
    <section
      aria-label={t('Enemy', 'Gegner')}
      className="flex h-46 shrink-0 gap-4 px-4 short:h-38 wide:h-56"
    >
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
          <p className="mb-1 flex items-baseline justify-between gap-2 text-lg">
            <span className="relative">
              <Change value={health} good="down" className="-top-3 left-full ml-2" />
              <strong className="font-display text-3xl leading-none font-normal lining-nums tabular-nums">
                {health}
              </strong>{' '}
              {t('health', 'Leben')}
            </span>
            {preview && (
              <span className="font-extrabold text-light">
                {left > 0
                  ? t(`${left} after this`, `danach ${left}`)
                  : left === 0
                    ? t('Exact kill', 'Genau getroffen')
                    : t('Falls', 'Fällt')}
              </span>
            )}
          </p>
          <Meter
            label={t('Enemy health', 'Leben des Gegners')}
            value={health}
            max={healthOf(enemy)}
            preview={preview?.damage ?? 0}
          />
        </div>
        <p className="flex items-center gap-2 text-lg">
          <Swords className="size-5 text-light" aria-hidden="true" />
          <span>
            {t('Hits for', 'Trifft für')}{' '}
            <strong className="text-xl lining-nums tabular-nums">{hit}</strong>
          </span>
          <span className="relative">
            <Change value={shieldOf(view)} good="up" className="-top-2 left-full ml-1.5" />
            {shield > 0 && (
              <span className="flex items-center gap-1 text-glow-spades">
                <Shield className="size-5" aria-hidden="true" /> {shield}
                <span className="sr-only">{t('blocked', 'abgewehrt')}</span>
              </span>
            )}
          </span>
        </p>
        <p className="flex items-center gap-2 text-base">
          <SuitShape suit={suit} className={cn('w-5', SUIT_GLOW[suit])} />
          {isImmune(view, suit)
            ? t(`Immune to ${suitName(suit)}`, `Immun gegen ${suitName(suit)}`)
            : t('Immunity is broken', 'Immunität gebrochen')}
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
          data-voice={seat.name}
          className={cn(
            'min-w-0 flex-1 rounded-sm px-2 py-1 text-base leading-tight',
            view.turn === i ? 'bg-paper text-ink' : 'bg-panel text-paper',
          )}
        >
          <span className="block truncate font-extrabold">{i === view.me ? you() : seat.name}</span>
          <span className="block truncate">
            {!seat.online
              ? 'Offline'
              : view.signals[i] === 'ready'
                ? t('Good play', 'Guter Zug da')
                : view.signals[i] === 'pass'
                  ? t('Rather not', 'Lieber nicht')
                  : cardsText(view.handCounts[i])}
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
      <div
        aria-label={t('Played against this enemy', 'Gegen diesen Gegner gespielt')}
        className="flex h-full min-w-0 flex-1 gap-0.5"
      >
        {cards.length === 0 && (
          <p className="self-center text-base text-paper-dim">
            {t('Nothing played yet', 'Noch nichts gespielt')}
          </p>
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
              {t(
                <>
                  <Change value={view.tavernCount} className="-top-2 right-full mr-1" />
                  <strong className="lining-nums tabular-nums">{view.tavernCount}</strong> in the
                  tavern
                </>,
                <>
                  <Change value={view.tavernCount} className="-top-2 right-full mr-1" />{' '}
                  <strong className="lining-nums tabular-nums">{view.tavernCount}</strong> in der
                  Taverne
                </>,
              )}
            </span>
            <span className="relative block underline decoration-paper/50 underline-offset-3">
              {t(
                <>
                  <Change value={view.discard.length} className="-top-1 right-full mr-1" />
                  <strong className="lining-nums tabular-nums">{view.discard.length}</strong>{' '}
                  discarded
                </>,
                <>
                  <Change value={view.discard.length} className="-top-1 right-full mr-1" />{' '}
                  <strong className="lining-nums tabular-nums">{view.discard.length}</strong>{' '}
                  abgelegt
                </>,
              )}
            </span>
          </span>
        </DrawerTrigger>
        <DrawerContent
          title={t('The piles', 'Die Stapel')}
          description={t(
            `${view.castleCount} more royals wait in the castle. ${view.tavernCount} cards are left to draw.`,
            `Im Schloss warten noch ${view.castleCount} Adlige. ${view.tavernCount} Karten sind noch zu ziehen.`,
          )}
          footer={
            <DrawerClose
              render={<Button>{t('Back to the table', 'Zurück an den Tisch')}</Button>}
            />
          }
        >
          <h3 className="mt-5 text-2xl">{t('Discarded', 'Abgelegt')}</h3>
          {view.discard.length === 0 ? (
            <p className="mt-1 text-lg">
              {t(
                'Nothing yet. Hearts bring cards back from here.',
                'Noch nichts. Herz holt Karten von hier zurück.',
              )}
            </p>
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
    player === view.me ? you() : (seats[player]?.name ?? t('Someone', 'Jemand'))
  const news = describe(view.events, nameOf)
  const cardIds = chosen.map((card) => card.id)

  const jester = solo && (
    <ConfirmButton
      label={t(
        `Jester (${SOLO_JESTERS - view.jestersUsed})`,
        `Narr (${SOLO_JESTERS - view.jestersUsed})`,
      )}
      title={t('Use a Jester?', 'Einen Narren einsetzen?')}
      description={t(
        'You discard your whole hand and draw 8 new cards. Every Jester costs you a medal.',
        'Du legst deine ganze Hand ab und ziehst 8 neue Karten. Jeder Narr kostet dich eine Medaille.',
      )}
      confirm={t('Use it', 'Einsetzen')}
      disabled={view.jestersUsed >= SOLO_JESTERS}
      onConfirm={() => onAction({ type: 'refill' })}
    />
  )

  if (view.phase === 'chooseNext' && (myTurn || onSignal)) {
    if (myTurn)
      return (
        <ActionPanel
          hint={
            notice ??
            t(
              'Immunity is broken. Who goes next?',
              'Die Immunität ist gebrochen. Wer ist als Nächstes dran?',
            )
          }
        >
          {seats.map((seat, player) => (
            <Button
              // oxlint-disable-next-line react/no-array-index-key
              key={player}
              variant={view.signals[player] === 'ready' ? 'primary' : 'quiet'}
              className="min-w-0"
              onClick={() => onAction({ type: 'chooseNext', player })}
            >
              <span className="truncate">{player === view.me ? t('Me', 'Ich') : seat.name}</span>
            </Button>
          ))}
        </ActionPanel>
      )
    return (
      <ActionPanel
        hint={
          notice ??
          t(
            `${nameOf(view.turn)} played a Jester and picks who goes next.`,
            `${nameOf(view.turn)} hat einen Narren gespielt und bestimmt, wer als Nächstes dran ist.`,
          )
        }
      >
        {(['pass', 'ready'] as const).map((signal) => {
          const sent = view.signals[view.me] === signal
          return (
            <Button
              key={signal}
              aria-pressed={sent}
              variant={sent ? 'primary' : 'quiet'}
              onClick={() => onSignal?.(signal)}
            >
              {signal === 'pass'
                ? t('Rather not me', 'Lieber nicht ich')
                : t('I have a good play', 'Ich habe einen guten Zug')}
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
            ? t(`${nameOf(view.turn)} takes the hit`, `${nameOf(view.turn)} steckt den Treffer ein`)
            : t(`${nameOf(view.turn)} is thinking`, `Warten auf ${nameOf(view.turn)}`)}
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
            ? t(
                `You cannot pay ${need}. Only a Jester saves you.`,
                `Du kannst ${need} nicht bezahlen. Nur ein Narr rettet dich.`,
              )
            : t(
                `The ${cardName(view.enemy)} hits for ${need}. Choose cards to discard.`,
                `${cardName(view.enemy)} trifft für ${need}. Wähle Karten zum Ablegen.`,
              ))
        }
      >
        {jester}
        <Button disabled={paid < need} onClick={() => onAction({ type: 'suffer', cardIds })}>
          {paid < need
            ? t(`${paid} of ${need}`, `${paid} von ${need}`)
            : t(`Discard ${paid}`, `${paid} ablegen`)}
        </Button>
      </ActionPanel>
    )
  }

  const jesterChosen = chosen[0]?.rank === 0
  const idle =
    view.hand.length === 0
      ? t(
          `Your hand is empty. ${solo ? 'Only a Jester helps now.' : 'You have to yield.'}`,
          `Deine Hand ist leer. ${solo ? 'Jetzt hilft nur noch ein Narr.' : 'Du musst passen.'}`,
        )
      : news
  return (
    <ActionPanel
      hint={
        notice ??
        (jesterChosen
          ? t(
              'Breaks the enemy’s immunity. You choose who goes next.',
              'Bricht die Immunität des Gegners. Du bestimmst, wer als Nächstes dran ist.',
            )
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
          {t('Yield', 'Passen')}
        </Button>
      )}
      <Button
        disabled={chosen.length === 0 || !!blocked}
        onClick={() => onAction({ type: 'attack', cardIds })}
      >
        {jesterChosen
          ? t('Play the Jester', 'Narren spielen')
          : preview
            ? t(`Attack for ${preview.damage}`, `Angriff mit ${preview.damage}`)
            : t('Choose cards', 'Karten wählen')}
      </Button>
    </ActionPanel>
  )
}

function effects({ damage, draw, heal, shield, blocked, value }: AttackPreview): string {
  const parts = [
    damage > value && t('double damage', 'doppelter Schaden'),
    heal > 0 && t(`recover up to ${heal} cards`, `bis zu ${heal} Karten zurückholen`),
    draw > 0 && t(`draw up to ${draw}`, `bis zu ${draw} ziehen`),
    shield > 0 && t(`block ${shield}`, `${shield} abwehren`),
    ...blocked.map((suit) =>
      t(`no power from ${suitName(suit)}`, `keine Kraft von ${suitName(suit)}`),
    ),
  ].filter((part) => part !== false)
  const text = parts.join(', ')
  return text
    ? `${text.charAt(0).toUpperCase()}${text.slice(1)}.`
    : t(`Deals ${damage}.`, `Macht ${damage} Schaden.`)
}

function describe(events: RegicideEvent[], nameOf: (player: number) => string): string {
  if (events.length === 0)
    return t('The first royal blocks the way.', 'Der erste Adlige versperrt den Weg.')
  return events
    .map((event) => {
      const who = nameOf(event.player)
      switch (event.type) {
        case 'attack': {
          const extra = [
            event.healed > 0 && t(`recovered ${event.healed}`, `${event.healed} zurückgeholt`),
            event.drawn > 0 && t(`drew ${event.drawn}`, `${event.drawn} gezogen`),
            event.shield > 0 && t(`blocked ${event.shield}`, `${event.shield} abgewehrt`),
          ].filter((part) => part !== false)
          return t(
            `${who} dealt ${[event.damage, ...extra].join(', ')}.`,
            `${who}: ${event.damage} Schaden${extra.map((part) => `, ${part}`).join('')}.`,
          )
        }
        case 'defeated':
          return event.exact
            ? t(
                `The ${cardName(event.enemy)} joins you!`,
                `${cardName(event.enemy)} wechselt die Seite!`,
              )
            : t(`The ${cardName(event.enemy)} falls.`, `${cardName(event.enemy)} fällt.`)
        case 'yield':
          return t(`${who} yielded.`, `${tut(who, 'hast', 'hat')} gepasst.`)
        case 'jester':
          return t(`${who} played a Jester.`, `${tut(who, 'hast', 'hat')} einen Narren gespielt.`)
        case 'refill':
          return t(`${who} drew a new hand.`, `${tut(who, 'hast', 'hat')} eine neue Hand gezogen.`)
        case 'suffered':
          return t(
            `${who} took the hit with ${event.cards.length === 1 ? '1 card' : `${event.cards.length} cards`}.`,
            `${tut(who, 'hast', 'hat')} den Treffer mit ${event.cards.length === 1 ? '1 Karte' : `${event.cards.length} Karten`} eingesteckt.`,
          )
        case 'blocked':
          return t('The hit is fully blocked.', 'Der Treffer ist ganz abgewehrt.')
      }
    })
    .join(' ')
}
