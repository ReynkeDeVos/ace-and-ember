import { cn } from 'cn'
import { Shield, Swords } from 'lucide-react'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { ActionPanel, BackToTable, ConfirmButton, Meter } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, joker, suitName, type Card } from '#/games/cards'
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
import { useMat } from '#/lib/mat'
import { travels } from '#/lib/motion'
import { useDeal } from '#/lib/use-deal'

import { Field } from './mat-parts'
import {
  After,
  Castle,
  CastleField,
  hitOn,
  PassOn,
  PilesField,
  PlayedField,
  recovers,
  RoyalCard,
  RoyalMat,
  sorted,
} from './royal-parts'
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
    : t('No card is left.', 'Keine Karte ist mehr da.')
}

export function RegicideBoard(props: RegicideProps) {
  const { view, seats, result } = props
  const dealt = useDeal(view.events.length === 0 && view.played.length === 0)
  const coached = useCoach() !== null
  const mat = useMat()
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

  const enemy = dealt ? (
    <Enemy
      key={view.enemy.id}
      view={view}
      preview={preview}
      fallen={view.enemy.id === first && view.phase !== 'won' ? null : fallenIn(view)}
    />
  ) : (
    <div className="h-46 shrink-0 short:h-38 wide:h-56 mat:h-full" />
  )
  const players = seats.length > 0 && (
    <Players
      seats={seats}
      me={view.me}
      turn={view.turn}
      holds={view.handCounts}
      hit={hitOn(view, incomingDamage(view))}
      stacked={mat === 'wide'}
      className={mat ? 'p-0' : 'mt-2 px-4 pb-0'}
    >
      {(seat) =>
        view.signals[seat] === 'ready'
          ? t('Good play', 'Guter Zug da')
          : view.signals[seat] === 'pass'
            ? t('Rather not', 'Lieber nicht')
            : cardsText(view.handCounts[seat])
      }
    </Players>
  )

  return (
    <>
      {suffering && (
        <span
          data-threat=""
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 animate-threat shadow-[inset_0_0_2.25rem_var(--color-danger),inset_0_0_0.6rem_var(--color-danger)] wide:shadow-[inset_0_0_5rem_var(--color-danger),inset_0_0_1rem_var(--color-danger)]"
        />
      )}
      {mat ? (
        <RoyalMat
          mat={mat}
          castle={<CastleField {...view} mat={mat} game="regicide" all={ROYALS} />}
          enemy={enemy}
          played={
            <PlayedField
              title={t('Played against this enemy', 'Gegen diesen Gegner gespielt')}
              cards={view.played.flatMap(({ cards }) => cards)}
              game="regicide"
              nameOf={cardName}
              empty={t('Nothing yet', 'Noch nichts')}
            />
          }
          piles={<Piles view={view} dealt={dealt} chosen={chosen} preview={preview} />}
          beside={players || <Jesters used={view.jestersUsed} />}
        />
      ) : (
        <>
          {enemy}
          {players}
          <Played view={view} dealt={dealt} chosen={chosen} preview={preview} />
        </>
      )}

      <div
        className={cn(
          'relative grid min-h-0 flex-1 card-row mat-row gap-2 px-3 pt-4 pb-3 [--fit:8.5rem] mat:[--fit:9.5rem]',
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
        <div inert={!dealt} className="contents until-dealt">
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
  const mat = useMat()

  return (
    <section
      aria-label={t('Enemy', 'Gegner')}
      className="flex h-46 shrink-0 gap-4 px-4 max-[420px]:gap-2 short:h-38 wide:h-56 mat:h-full mat:min-h-0 mat:gap-6 mat:px-2"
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
        <h2 className="text-3xl leading-tight max-[420px]:text-xl short:min-[421px]:text-2xl">
          {cardName(enemy)}
        </h2>
        <div>
          <p className="mb-1 flex items-baseline justify-between gap-1 text-lg max-[420px]:text-base">
            <span className="relative whitespace-nowrap">
              <Change value={health} good="down" className="-top-3 left-full ml-2" />
              <strong className="font-display text-3xl leading-none font-normal lining-nums tabular-nums">
                {health}
              </strong>{' '}
              {t('health', 'Leben')}
            </span>
            {preview && (
              <span className="text-base font-extrabold whitespace-nowrap text-light max-[380px]:text-sm">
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
        <p className="flex items-center gap-2 text-lg leading-tight whitespace-nowrap max-[420px]:gap-1 max-[420px]:text-base mat:text-2xl">
          <Swords className="size-5 shrink-0 text-light max-[420px]:size-4" aria-hidden="true" />
          <span>
            {t('Hits for', 'Trifft für')}{' '}
            <strong className="text-xl leading-none lining-nums tabular-nums mat:text-3xl">
              {hit}
            </strong>
            {hitAfter !== hit && <After value={hitAfter} />}
          </span>
          <span className="relative">
            <Change value={shieldOf(view)} good="up" className="-top-2 left-full ml-1.5" />
            {shield > 0 && (
              <span className="flex items-center gap-1 text-glow-spades">
                <Shield className="size-5 max-[420px]:size-4" aria-hidden="true" /> {shield}
                <span className="sr-only">{t('blocked', 'abgewehrt')}</span>
              </span>
            )}
          </span>
        </p>
        <p
          className={cn(
            'flex items-center gap-2 text-base leading-tight max-[420px]:gap-1 short:text-sm mat:text-xl',
            // This is why the chosen card does not do what it does elsewhere.
            preview?.blocked.includes(suit) && 'font-extrabold text-light',
          )}
        >
          <SuitShape suit={suit} className={cn('w-5', SUIT_GLOW[suit])} />
          {isImmune(view, suit)
            ? t(`Immune to ${suitName(suit)}`, `Immun gegen ${suitName(suit)}`)
            : t('Immunity is broken', 'Immunität gebrochen')}
        </p>
        {!mat && (
          <Castle
            game="regicide"
            {...view}
            all={ROYALS}
            description={t(
              'The bright cards are still in play. Jacks come first, then Queens, then Kings. Suits come in random order.',
              'Die hellen Karten sind noch im Spiel. Erst kommen die Buben, dann die Damen, dann die Könige. Die Reihenfolge der Farben ist zufällig.',
            )}
          />
        )}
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
        role="group"
        aria-label={t('Played against this enemy', 'Gegen diesen Gegner gespielt')}
        className="flex h-full min-w-0 flex-1 gap-0.5"
      >
        {cards.length === 0 && (
          <p className="self-center text-base leading-tight text-paper-dim">
            {t('No cards played', 'Nichts gespielt')}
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
              {next && next.discard !== view.discard.length && <After value={next.discard} />}{' '}
              {t('discarded', 'abgelegt')}
            </span>
          </span>
        </DrawerTrigger>
        <PilesDrawer view={view} />
      </Drawer>
    </div>
  )
}

/** The same piles on the play mat. */
function Piles({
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
  const blow = view.events.find((event) => event.type === 'attack')
  return (
    <PilesField
      game="regicide"
      dealt={dealt}
      tavern={view.tavernCount}
      discard={view.discard}
      fallen={fallenIn(view)}
      next={preview && previewPiles(view, chosen, preview)}
      back={
        blow && blow.healed > 0 ? { key: JSON.stringify(view.events), count: blow.healed } : null
      }
    >
      <PilesDrawer view={view} />
    </PilesField>
  )
}

/** Alone: both Jesters beside the table. One that was used is turned over. */
function Jesters({ used }: { used: number }) {
  return (
    <Field
      title={t('Your Jesters', 'Deine Narren')}
      aside={t(`${SOLO_JESTERS - used} left`, `noch ${SOLO_JESTERS - used}`)}
    >
      <span className="flex gap-2">
        {Array.from({ length: SOLO_JESTERS }, (_, i) => (
          <span
            // oxlint-disable-next-line react/no-array-index-key
            key={i}
            className={cn('aspect-[5/7] h-24 tight:h-16', i >= SOLO_JESTERS - used && 'opacity-40')}
          >
            {i < SOLO_JESTERS - used ? (
              <CardFace card={joker()} game="regicide" />
            ) : (
              <CardBack game="regicide" />
            )}
          </span>
        ))}
      </span>
    </Field>
  )
}

function PilesDrawer({ view }: { view: RegicideView }) {
  return (
    <DrawerContent
      title={t('The piles', 'Die Stapel')}
      description={t(
        `${view.castleCount} in the castle, ${view.tavernCount} in the tavern.`,
        `${view.castleCount} im Schloss, ${view.tavernCount} in der Taverne.`,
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

  const refill =
    view.tavernCount === 0
      ? t('no cards', 'keine Karten')
      : cardsText(Math.min(maxHand(1), view.tavernCount))
  const jester = solo && (
    <ConfirmButton
      label={t(
        `Jester (${SOLO_JESTERS - view.jestersUsed})`,
        `Narr (${SOLO_JESTERS - view.jestersUsed})`,
      )}
      title={t('Use a Jester?', 'Einen Narren einsetzen?')}
      description={t(
        `Discard your hand and draw ${refill}. Win without a Jester for gold, with one for silver or with two for bronze.`,
        `Du legst deine Hand ab und ziehst ${refill}. Bei einem Sieg ohne Narren bekommst du Gold, mit einem Silber und mit zwei Bronze.`,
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
                `Your hand is worth less than ${need}. Only a Jester can help.`,
                `Deine Hand zählt weniger als ${need}. Nur ein Narr kann helfen.`,
              )
            : t(
                `Discard cards worth at least ${need} to survive the hit.`,
                `Leg für den Treffer Karten im Wert von mindestens ${need} ab.`,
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
            ? effects(preview, view)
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

export function effects(
  { damage, draw, heal, shield, blocked, value }: AttackPreview,
  { discard }: Pick<RegicideView, 'discard'>,
): string {
  const parts = [
    damage > value && t('double damage', 'doppelter Schaden'),
    heal > 0 && recovers(heal, discard.length),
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
