import { cn } from 'cn'
import { Shield, Swords, X } from 'lucide-react'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { ActionPanel, BackToTable, ConfirmButton, Meter } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, suitName, type Card, type Suit } from '#/games/cards'
import {
  attackOf,
  canYield,
  healthOf,
  incomingDamage,
  isImmune,
  maxHand,
  playBlocked,
  previewAttack,
  previewPiles,
  regicideViewSchema,
  ROYALS,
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
import { capital, t } from '#/lib/language'
import { travels } from '#/lib/motion'
import { useDeal } from '#/lib/use-deal'

import { cardsText, namesOf, Players, tut, type BoardProps } from './table-parts'

type RegicideProps = Omit<BoardProps<RegicideView, RegicideAction>, 'moves'> & {
  onSignal?: (signal: Signal) => void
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

export function RegicideBoard(props: RegicideProps) {
  const { view, seats, result } = props
  const dealt = useDeal(view.events.length === 0 && view.played.length === 0)
  const coached = useCoach() !== null
  /** A royal that fell before this page was opened does not fall again. */
  const [first] = useState(view.enemy.id)
  /** The hand keeps its places, so everybody sees how many cards they could still draw. */
  const places = Math.max(maxHand(view.handCounts.length), view.hand.length)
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
      {suffering && (
        <span
          data-threat=""
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 animate-threat shadow-[inset_0_0_2.25rem_var(--color-danger),inset_0_0_0.6rem_var(--color-danger)] wide:shadow-[inset_0_0_5rem_var(--color-danger),inset_0_0_1rem_var(--color-danger)]"
        />
      )}
      {dealt ? (
        <Enemy
          key={view.enemy.id}
          view={view}
          preview={preview}
          fallen={view.enemy.id === first && view.phase !== 'won' ? null : fallenIn(view)}
        />
      ) : (
        <div className="h-46 shrink-0 short:h-38 wide:h-56" />
      )}
      {seats.length > 0 && (
        <Players seats={seats} me={view.me} turn={view.turn} className="mt-2 px-4 pb-0">
          {(seat) =>
            view.signals[seat] === 'ready'
              ? t('Good play', 'Guter Zug da')
              : view.signals[seat] === 'pass'
                ? t('Rather not', 'Lieber nicht')
                : cardsText(view.handCounts[seat])
          }
        </Players>
      )}
      <Played view={view} dealt={dealt} chosen={chosen} preview={preview} />

      <div
        className={cn(
          'relative grid min-h-0 flex-1 card-row gap-2 px-3 pt-4 pb-3 [--fit:8.5rem]',
          'grid-cols-4 grid-rows-[repeat(2,minmax(0,auto))] content-center',
          // With a coach and other players there is only room for one row on a short screen.
          coached && seats.length > 0 && 'tight:grid-cols-7 tight:grid-rows-1 tight:gap-1',
        )}
      >
        {!dealt && <Deck game="regicide" />}
        {(dealt ? sorted(view.hand) : []).map((card) => (
          <CardButton
            key={card.id}
            card={card}
            game="regicide"
            chosen={chosen.includes(card)}
            dim={!fits(card)}
            label={card.rank === 0 ? t('Jester', 'Narr') : undefined}
            disabled={!!result}
            onClick={() => toggle(card)}
            className="card-place"
          />
        ))}
        {dealt &&
          Array.from({ length: places - view.hand.length }, (_, i) => (
            <span
              key={`free-${i}`}
              data-free=""
              aria-hidden="true"
              className="card-place rounded-card border-2 border-dashed border-paper/20"
            />
          ))}
        {dealt && view.hand.length < places && (
          <span className="sr-only">
            {t(
              `Room for ${places - view.hand.length} more`,
              `Noch Platz für ${places - view.hand.length}`,
            )}
          </span>
        )}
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

/** Who was cut down by the last move. A royal that is hit exactly changes sides instead. */
const fallenIn = ({ events, phase }: RegicideView) =>
  events.flatMap((event) =>
    event.type === 'defeated' && (!event.exact || phase === 'won') ? [event.enemy] : [],
  )[0] ?? null

const suitsIn = ({ events }: RegicideView) =>
  events.flatMap((event) =>
    event.type === 'attack' ? event.cards.flatMap(({ suit }) => suit ?? []) : [],
  )

/** A cut of light over the card, and scraps of paper in the colours of the attack. */
function Blow({ suits, damage }: { suits: Suit[]; damage: number }) {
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

function Enemy({
  view,
  preview,
  fallen,
}: {
  view: RegicideView
  preview: AttackPreview | null
  fallen: Card | null
}) {
  const { enemy, damage } = view
  const health = Math.max(0, healthOf(enemy) - damage)
  const attack = attackOf(enemy)
  const shield = shieldOf(view) + (preview?.shield ?? 0)
  const hit = Math.max(0, attack - shieldOf(view))
  const hitAfter = Math.max(0, attack - shield)
  const suit = enemy.suit ?? 'clubs'
  const left = health - (preview?.damage ?? 0)
  // The royal reels from a hit, and leans in when it hits back.
  const blow = view.events.find((event) => event.type === 'attack')
  const struck = damage > 0 && blow !== undefined
  const strikes = view.phase === 'suffer' || view.phase === 'lost'
  const threatens = view.phase === 'suffer' && view.turn === view.me

  return (
    <section
      aria-label={t('Enemy', 'Gegner')}
      className="flex h-46 shrink-0 gap-4 px-4 short:h-38 wide:h-56"
    >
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
                <CardFace card={fallen} game="regicide" />
              </span>
            ))}
            {blow && <Blow suits={suitsIn(view)} damage={blow.damage} />}
          </span>
        )}
        <div
          className={cn('relative h-full', view.phase === 'won' && fallen && 'invisible')}
          // The last royal lies on the table in two halves already.
          style={view.phase === 'won' && fallen ? undefined : travels(enemy.id, 'royal')}
        >
          {struck && !fallen && <Blow key={damage} suits={suitsIn(view)} damage={blow.damage} />}
          <div
            key={`${damage} ${view.phase} ${view.turn}`}
            className={cn(
              'h-full',
              struck && (strikes ? 'animate-recoil-lunge' : 'animate-recoil'),
              !struck && strikes && 'animate-lunge',
            )}
          >
            <div className={cn('h-full', threatens && 'animate-loom')}>
              <CardFace card={enemy} game="regicide" className="shadow-lift" />
            </div>
          </div>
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
              <span className="text-base font-extrabold whitespace-nowrap text-light">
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
            {hitAfter !== hit && <After value={hitAfter} />}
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
        <p
          className={cn(
            'flex items-center gap-2 text-base short:text-sm',
            // This is why the chosen card does not do what it does elsewhere.
            preview?.blocked.includes(suit) && 'font-extrabold text-light',
          )}
        >
          <SuitShape suit={suit} className={cn('w-5', SUIT_GLOW[suit])} />
          {isImmune(view, suit)
            ? t(`Immune to ${suitName(suit)}`, `Immun gegen ${suitName(suit)}`)
            : t('Immunity is broken', 'Immunität gebrochen')}
        </p>
        <Castle view={view} />
      </div>
    </section>
  )
}

/** Who may come next, and behind it all twelve royals. */
function Castle({ view: { royals, enemy, phase } }: { view: RegicideView }) {
  const next = royals.filter(({ rank }) => rank === royals[0]?.rank)
  return (
    <Drawer>
      <DrawerTrigger className="relative text-left text-sm whitespace-nowrap after:absolute after:inset-x-0 after:-top-4 after:-bottom-2 sm:text-base">
        <span className="flex items-center gap-1 sm:gap-1.5">
          <span className="underline decoration-paper/50 underline-offset-3">
            {next[0] ? nextName(next[0]) : t('The last royal', 'Der letzte Adlige')}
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
        description={t(
          'Bright cards can still come: first the Jacks, then the Queens, then the Kings. Nobody knows in which order the suits come.',
          'Helle Karten können noch kommen: erst die Buben, dann die Damen, dann die Könige. In welcher Reihenfolge die Farben kommen, weiß niemand.',
        )}
        footer={<BackToTable />}
      >
        <ul className="mx-auto mt-4 grid max-w-80 grid-cols-4 gap-2">
          {ROYALS.map((card) => {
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
                  <CardFace card={card} game="regicide" />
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
const nextName = ({ rank }: Card) =>
  rank === 11
    ? t('Next Jack', 'Nächster Bube')
    : rank === 12
      ? t('Next Queen', 'Nächste Dame')
      : t('Next King', 'Nächster König')

/** What a number becomes with the chosen cards. */
function After({ value }: { value: number }) {
  return (
    <strong className="text-light lining-nums tabular-nums">
      <span aria-hidden="true"> → </span>
      <span className="sr-only">{t(', then ', ', danach ')}</span>
      {value}
    </strong>
  )
}

/** Cards on their way from the discard pile into the tavern, or from the tavern to the players. */
function PassOn({
  count,
  from,
  to,
  suit,
}: Record<'from' | 'to', string> & { count: number; suit: Suit }) {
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
      <CardBack game="regicide" />
    </span>
  ))
}

function Played({
  view,
  dealt,
  chosen,
  preview,
}: {
  view: RegicideView
  dealt: boolean
  chosen: Card[]
  preview: AttackPreview | null
}) {
  const cards = view.played.flatMap((play) => play.cards)
  const next = preview && previewPiles(view, chosen, preview)
  const blow = view.events.find((event) => event.type === 'attack')
  const moment = JSON.stringify(view.events)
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
            <span className="relative row-span-2 h-10 w-7">
              {dealt && (
                <Pile game="regicide" empty={view.tavernCount === 0} className="size-full" />
              )}
              {blow && blow.healed > 0 && (
                <PassOn
                  key={`back ${moment}`}
                  count={blow.healed}
                  suit="hearts"
                  from="6rem 2rem"
                  to="0 0"
                />
              )}
              {blow && blow.drawn > 0 && blow.player !== view.me && (
                <PassOn
                  key={`drawn ${moment}`}
                  count={blow.drawn}
                  suit="diamonds"
                  from="0 0"
                  to="-5rem -3.5rem"
                />
              )}
            </span>
            <span className="relative block">
              <Change value={view.tavernCount} className="-top-2 right-full mr-1" />
              <strong className="lining-nums tabular-nums">{view.tavernCount}</strong>
              {next && next.tavern !== view.tavernCount && <After value={next.tavern} />}{' '}
              {t('in the tavern', 'in der Taverne')}
            </span>
            <span className="relative block underline decoration-paper/50 underline-offset-3">
              <Change value={view.discard.length} className="-top-1 right-full mr-1" />
              <strong className="lining-nums tabular-nums">{view.discard.length}</strong>
              {next && next.discard !== view.discard.length && <After value={next.discard} />}{' '}
              {t('discarded', 'abgelegt')}
            </span>
          </span>
        </DrawerTrigger>
        <DrawerContent
          title={t('The piles', 'Die Stapel')}
          description={t(
            `More royals in the castle: ${view.castleCount}. Cards left to draw: ${view.tavernCount}.`,
            `Adlige im Schloss: ${view.castleCount}. Karten zum Ziehen: ${view.tavernCount}.`,
          )}
          footer={<BackToTable />}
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
}: RegicideProps & {
  chosen: Card[]
  blocked: string | null
  preview: AttackPreview | null
}) {
  const solo = seats.length === 0
  const myTurn = view.turn === view.me
  const nameOf = namesOf(seats, view.me)
  const news = describe(useTurn(view), nameOf)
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
            `${nameOf(view.turn)} played a Jester. Would you like to go next?`,
            `${nameOf(view.turn)} hat einen Narren gespielt. Möchtest du als Nächstes dran sein?`,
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
    heal > 0 &&
      t(
        heal === 1 ? 'recover a card' : `recover up to ${heal} cards`,
        heal === 1 ? 'eine Karte zurückholen' : `bis zu ${heal} Karten zurückholen`,
      ),
    draw > 0 && t(`draw up to ${draw}`, `bis zu ${draw} ziehen`),
    shield > 0 && t(`block ${shield}`, `${shield} abwehren`),
    ...blocked.map((suit) =>
      t(`${suitName(suit)} have no power here`, `${suitName(suit)} wirkt hier nicht`),
    ),
  ].filter((part) => part !== false)
  const text = parts.join(', ')
  return text ? `${capital(text)}.` : t(`Deals ${damage}.`, `Macht ${damage} Schaden.`)
}

/** What an attack brings besides its damage. */
const gainsOf = ({ healed, drawn, shield }: RegicideEvent & { type: 'attack' }) =>
  [
    healed > 0 && t(`recovered ${healed}`, `${healed} zurückgeholt`),
    drawn > 0 && t(`drew ${drawn}`, `${drawn} gezogen`),
    shield > 0 && t(`blocked ${shield}`, `${shield} abgewehrt`),
  ].filter((part) => part !== false)

/** What the cards of somebody else do, while they lie large in the middle. */
export function captionOf(
  before: unknown,
  after: unknown,
  nameOf: (player: number) => string,
): [title: string, detail?: string] {
  const old = regicideViewSchema.safeParse(before).data
  const event = regicideViewSchema.safeParse(after).data?.events[0]
  if (!old || !event) return ['']
  const who = nameOf(event.player)
  if (event.type === 'attack')
    return [
      t(`${who} attacks`, `${who} greift an`),
      [t(`${event.damage} damage`, `${event.damage} Schaden`), ...gainsOf(event)].join(', '),
    ]
  if (event.type === 'suffered') {
    const [hit, paid] = [incomingDamage(old), sumOf(event.cards)]
    return [
      t(`${who} takes the hit for ${hit}`, `${who} steckt ${hit} Schaden ein`),
      t(`Discards ${paid}`, `Legt dafür ${paid} ab`),
    ]
  }
  return [
    t(`${who} plays a Jester`, `${who} spielt einen Narren`),
    t('The immunity is broken', 'Die Immunität ist gebrochen'),
  ]
}

/** Everything that the last player did in a row, so their attack can still be read after they paid. */
function useTurn({ events, phase, turn }: RegicideView) {
  const now = JSON.stringify([events, phase, turn])
  const [seen, setSeen] = useState({ now, events })
  if (seen.now === now) return seen.events
  // Choosing who goes next is no event, so the Jester before it stays.
  const goesOn = events.every(({ type }) => type === 'suffered')
  const next = { now, events: goesOn ? [...seen.events, ...events] : events }
  setSeen(next)
  return next.events
}

function describe(events: RegicideEvent[], nameOf: (player: number) => string): string {
  if (events.length === 0)
    return t('The first royal blocks the way.', 'Der erste Adlige versperrt den Weg.')
  return events
    .map((event) => {
      const who = nameOf(event.player)
      switch (event.type) {
        case 'attack': {
          const extra = gainsOf(event)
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
