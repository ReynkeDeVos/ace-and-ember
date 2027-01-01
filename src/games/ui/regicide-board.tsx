import { cn } from 'cn'
import { Shield, Swords } from 'lucide-react'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { ActionPanel, BackToTable, ConfirmButton, Meter } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, suitName, type Card } from '#/games/cards'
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

import { After, Castle, PassOn, RoyalCard, sorted } from './royal-parts'
import { cardsText, namesOf, Players, tut, type BoardProps } from './table-parts'

type RegicideProps = Omit<BoardProps<RegicideView, RegicideAction>, 'moves'> & {
  onSignal?: (signal: Signal) => void
}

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
  const over = view.phase === 'won' || view.phase === 'lost'
  const chosen =
    choice.moment === moment && !over
      ? view.hand.filter((card) => choice.ids.includes(card.id))
      : []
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
  const blow = view.events.find((event) => event.type === 'attack')
  const strikes = view.phase === 'suffer' || view.phase === 'lost'
  const threatens = view.phase === 'suffer' && view.turn === view.me

  return (
    <section
      aria-label={t('Enemy', 'Gegner')}
      className="flex h-46 shrink-0 gap-4 px-4 short:h-38 wide:h-56"
    >
      <RoyalCard
        game="regicide"
        enemy={enemy}
        fallen={fallen}
        last={view.phase === 'won'}
        blow={blow ? { suits: suitsIn(view), damage: blow.damage } : null}
        damage={damage}
        moment={`${damage} ${view.phase} ${view.turn}`}
        strikes={strikes}
        threatens={threatens}
      />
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
            <span className="relative whitespace-nowrap">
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
        <Castle
          game="regicide"
          {...view}
          all={ROYALS}
          description={t(
            'Bright cards can still come: first the Jacks, then the Queens, then the Kings. Nobody knows in which order the suits come.',
            'Helle Karten können noch kommen: erst die Buben, dann die Damen, dann die Könige. In welcher Reihenfolge die Farben kommen, weiß niemand.',
          )}
        />
      </div>
    </section>
  )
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
                  game="regicide"
                  key={`back ${moment}`}
                  count={blow.healed}
                  suit="hearts"
                  from="6rem 2rem"
                  to="0 0"
                />
              )}
              {blow && blow.drawn > 0 && blow.player !== view.me && (
                <PassOn
                  game="regicide"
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

export function describe(events: RegicideEvent[], nameOf: (player: number) => string): string {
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
