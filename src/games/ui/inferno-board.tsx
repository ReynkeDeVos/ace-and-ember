import { cn } from 'cn'
import { Flame, Shield, Swords } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { ActionPanel, BackToTable, Meter } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, joker, suitName, type Suit } from '#/games/cards'
import {
  canFeign,
  canJoin,
  canYield,
  fullStrength,
  hasMage,
  healthOf,
  immunitiesOf,
  incomingDamage,
  infernoViewSchema,
  JESTER_STRENGTH,
  JESTER_SUITS,
  maxHand,
  MOST_TOGETHER,
  newsOf,
  othersOf,
  playBlocked,
  previewAttack,
  ROYALS,
  shieldOf,
  SOLO_JESTERS,
  suitList,
  sumOf,
  type AttackPreview,
  type InfernoAction,
  type InfernoCard,
  type InfernoEvent,
  type InfernoView,
} from '#/games/inferno'
import { valueOf } from '#/games/regicide'
import { useCoach } from '#/lib/coach'
import { capital, t } from '#/lib/language'
import { useMat } from '#/lib/mat'
import { travels } from '#/lib/motion'
import { useDeal } from '#/lib/use-deal'

import { TopChoice } from './inferno-choices'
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
import { does, cardsText, namesOf, Players, tut, type BoardProps } from './table-parts'

type InfernoProps = Omit<BoardProps<InfernoView, InfernoAction>, 'moves'> & {
  /** What can still be changed before the first move. */
  setup?: ReactNode
}

const jesterName = () => t('Jester', 'Narr')
const nameOfCard = (card: InfernoCard) => (card.rank === 0 ? jesterName() : cardName(card))

/** German bends the name of the Jester after “bekommt”. */
const givenName = (card: InfernoCard) => (card.rank === 0 ? 'den Narren' : cardName(card))

/** What brought the end, while the last blow still lands. */
export function lastWords(view: InfernoView) {
  const enemy = cardName(view.enemy)
  if (view.phase === 'won') return t(`The ${enemy} falls.`, `${enemy} fällt.`)
  const last = view.events.at(-1)?.type
  return last === 'attack' || last === 'yield'
    ? t(
        `The ${enemy} hits for ${incomingDamage(view)}.`,
        `${enemy} trifft für ${incomingDamage(view)}.`,
      )
    : t('No card is left.', 'Keine Karte ist mehr da.')
}

/** What the person at the phone has to decide. */
type Question = 'play' | 'join' | 'choose' | 'suffer' | null
function questionFor({ phase, turn, me, waiting }: InfernoView): Question {
  if (phase === 'join') return waiting.includes(me) ? 'join' : null
  // Whoever thinks about the Jester can try out an attack before they take it.
  if (phase === 'claim') return waiting.includes(me) ? 'play' : null
  if (turn !== me) return null
  return phase === 'play' || phase === 'choose' || phase === 'suffer' ? phase : null
}

/** The chosen cards, in the order they were touched, and what they would do. */
function useChoice(view: InfernoView) {
  const question = questionFor(view)
  const pool = question === 'choose' ? view.seen : [...view.hand, ...view.helpers]
  // A choice only counts for the cards and the question it was made for.
  const moment = `${question} ${pool.map(({ id }) => id).join()}`
  const [choice, setChoice] = useState<{ moment: string; ids: string[] }>({ moment, ids: [] })
  const chosen =
    choice.moment === moment
      ? choice.ids.flatMap((id) => pool.find((card) => card.id === id) ?? [])
      : []
  const helps = (card: InfernoCard) => view.helpers.includes(card)
  const need = incomingDamage(view)

  /** Why these cards are no move, or null when they are one. */
  function blockedFor(cards: InfernoCard[]): string | null {
    if (question === 'suffer') return sumOf(cards) >= need ? null : ''
    if (question === 'choose')
      return cards.length === 1 && cards[0]?.rank !== 0
        ? null
        : t('A mage cannot take the Jester.', 'Den Narren kann ein Magier nicht nehmen.')
    if (question === 'join')
      return canJoin(view.forming, cards)
        ? null
        : t(
            `Only the same number fits, up to ${MOST_TOGETHER} together.`,
            `Nur dieselbe Zahl passt dazu, zusammen höchstens ${MOST_TOGETHER}.`,
          )
    const helper = cards.find(helps)
    if (helper && !canJoin({ cards: cards.filter((card) => card !== helper) }, [helper]))
      return t(
        `This helper needs a ${helper.rank} from your hand.`,
        `Dieser Helfer braucht eine ${helper.rank} aus deiner Hand.`,
      )
    return playBlocked(cards)
  }
  function fits(card: InfernoCard): boolean {
    if (chosen.includes(card)) return true
    if (question === 'choose') return card.rank !== 0
    if (question === 'suffer') return sumOf(chosen) < need
    if (question === 'join') return canJoin(view.forming, [...chosen, card])
    if (helps(card) && chosen.length === 0)
      return view.hand.some((own) => canJoin({ cards: [own] }, [card]))
    return !(helps(card) && chosen.some(helps)) && blockedFor([...chosen, card]) === null
  }
  function toggle(card: InfernoCard) {
    const own = view.hand.find((other) => canJoin({ cards: [other] }, [card]))
    const next = chosen.includes(card)
      ? chosen.filter((other) => other !== card)
      : question === 'choose'
        ? [card]
        : chosen.length > 0 && fits(card)
          ? [...chosen, card]
          : // A helper never comes alone, so it brings the card that it joins.
            helps(card) && own
            ? [own, card]
            : [card]
    setChoice({ moment, ids: next.map(({ id }) => id) })
  }

  const blocked = chosen.length === 0 ? '' : blockedFor(chosen)
  const inAttack = question === 'join' || question === 'choose' ? (view.forming?.cards ?? []) : []
  const attacks = question !== 'suffer' && chosen[0]?.rank !== 0
  const preview =
    attacks && blocked === null
      ? previewAttack(view, [...inAttack, ...chosen])
      : view.forming && !question
        ? previewAttack(view, view.forming.cards)
        : question === 'join' || question === 'choose'
          ? previewAttack(view, inAttack)
          : null
  // The mages that lie there already have looked.
  if (preview && question === 'choose') {
    const mage = chosen[0]?.suit === 'stars' ? valueOf(chosen[0]) : 0
    preview.look = Math.min(mage, view.tavernCount)
  }
  return { question, chosen, blocked, preview, fits, toggle, helps }
}
type Choice = ReturnType<typeof useChoice>

export function InfernoBoard(props: InfernoProps) {
  const { view, seats, result } = props
  const dealt = useDeal(view.events.length === 0 && view.played.length === 0 && !view.forming)
  const coached = useCoach() !== null
  const mat = useMat()
  /** A royal that fell before this page was opened does not fall again. */
  const [first] = useState(view.enemy.id)
  const choice = useChoice(view)
  const { question, chosen, fits, toggle } = choice
  const suffering = question === 'suffer'
  const places = Math.max(maxHand(view.handCounts.length), view.hand.length)
  const looks = question === 'choose'
  const shown = looks ? view.seen : sorted(view.hand)
  const last = suffering ? chosen.at(-1) : undefined

  const enemy = dealt ? (
    <Enemy
      key={view.enemy.id}
      view={view}
      preview={choice.preview}
      fallen={view.enemy.id === first && view.phase !== 'won' ? null : fallenIn(view)}
    />
  ) : (
    <div className="h-50 shrink-0 short:h-44 wide:h-60 mat:h-full" />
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
        view.phase === 'claim' && view.handCounts[seat]
          ? view.waiting.includes(seat)
            ? // Four seats leave room for one short word on a small screen.
              t('Hmm …', 'Hm …')
            : t('No', 'Nein')
          : cardsText(view.handCounts[seat])
      }
    </Players>
  )
  // They cannot help against a hit or with what a mage finds, and the cards need the room.
  const helpers = seats.length === 0 && (mat || !looks) && (
    <Helpers
      {...props}
      dealt={dealt}
      choice={choice}
      disabled={!!result}
      mat={mat !== null}
      className={suffering ? 'short:hidden' : undefined}
    />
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
          castle={<CastleField {...view} mat={mat} game="inferno" all={ROYALS} />}
          enemy={enemy}
          played={
            <PlayedField
              title={t('Played against this enemy', 'Gegen diesen Gegner gespielt')}
              cards={view.played.flatMap(({ cards }) => cards)}
              open={[...(view.forming?.cards ?? []), ...(view.jester ? [view.jester] : [])]}
              game="inferno"
              nameOf={nameOfCard}
              empty={t('Nothing yet', 'Noch nichts')}
            />
          }
          piles={<Piles view={view} dealt={dealt} choice={choice} />}
          beside={players || helpers}
          roomy={seats.length === 0}
        />
      ) : (
        <>
          {enemy}
          {players}
          <Played view={view} dealt={dealt} choice={choice} />
          {helpers}
        </>
      )}
      {looks && view.hand.length > 0 && (
        <div className="mt-2 flex h-9 shrink-0 items-center gap-0.5 px-4 short:h-7">
          <span className="mr-1.5 text-base">{t('Your hand', 'Deine Hand')}</span>
          {sorted(view.hand).map((card) => (
            <span
              key={card.id}
              role="img"
              aria-label={nameOfCard(card)}
              className="h-full w-6.5 short:w-5"
            >
              <CardFace card={card} game="inferno" />
            </span>
          ))}
        </div>
      )}

      <div
        data-looks={looks ? '' : undefined}
        // Your hand waits while you choose from the cards that a mage has found.
        data-kept={looks ? view.hand.map(({ id }) => id).join(' ') : undefined}
        className={cn(
          'relative grid min-h-0 flex-1 card-row gap-2 px-3 pt-4 pb-3 [--fit:8.5rem] mat:[--fit:9.5rem]',
          shown.length <= 8 && 'mat-row',
          'content-center short:pt-3 short:pb-2',
          shown.length > 15
            ? 'grid-cols-7 grid-rows-[repeat(3,minmax(0,auto))] gap-1 [--fit:5rem]'
            : shown.length > 8
              ? 'grid-cols-5 grid-rows-[repeat(3,minmax(0,auto))] gap-1.5 [--fit:6rem]'
              : 'grid-cols-4 grid-rows-[repeat(2,minmax(0,auto))]',
          // With a coach and other players there is only room for one row on a short screen.
          coached && seats.length > 0 && 'tight:grid-cols-7 tight:grid-rows-1 tight:gap-1',
        )}
      >
        {!dealt && <Deck game="inferno" />}
        {(dealt ? shown : []).map((card) => (
          <CardButton
            key={card.id}
            card={card}
            game="inferno"
            chosen={chosen.includes(card)}
            dim={question !== null && !fits(card)}
            label={nameOfCard(card)}
            disabled={!!result}
            onClick={() => toggle(card)}
            className="card-place"
          >
            {card === last && (
              // The enemy takes what is discarded last.
              <span
                data-fed=""
                className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center rounded-sm bg-danger px-1.5 py-0.5 text-paper"
              >
                <Flame className="size-4" aria-hidden="true" />
                <span className="sr-only">{t('goes to the enemy', 'geht zum Gegner')}</span>
              </span>
            )}
          </CardButton>
        ))}
        {dealt &&
          !looks &&
          Array.from({ length: places - view.hand.length }, (_, i) => (
            <span
              key={`free-${i}`}
              data-free=""
              aria-hidden="true"
              className="card-place rounded-card border-2 border-dashed border-paper/20"
            />
          ))}
        {dealt && !looks && view.hand.length < places && (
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
          <Moves {...props} choice={choice} />
        </div>
      )}
    </>
  )
}

/** Who was cut down by the last move. A royal that is hit exactly changes sides instead. */
const fallenIn = ({ events, phase }: InfernoView) =>
  events.flatMap((event) =>
    event.type === 'defeated' && (!event.exact || phase === 'won') ? [event.enemy] : [],
  )[0] ?? null

const attackIn = ({ events }: InfernoView) => events.find((event) => event.type === 'attack')

function Enemy({
  view,
  preview,
  fallen,
}: {
  view: InfernoView
  preview: AttackPreview | null
  fallen: InfernoCard | null
}) {
  const { enemy, damage, zone } = view
  const health = Math.max(0, healthOf(enemy) - damage)
  const shield = shieldOf(view) + (preview?.shield ?? 0)
  const hit = incomingDamage(view)
  const hitAfter = Math.max(0, fullStrength(view) - shield)
  const left = health - (preview?.damage ?? 0)
  const blow = attackIn(view)
  const suits = blow ? (blow.as ? [blow.as] : blow.cards.flatMap(({ suit }) => suit ?? [])) : []
  const immune = immunitiesOf(view)
  const mat = useMat()
  // While somebody thinks about the Jester, immunity does not count.
  const broken =
    view.jester !== null || (view.forming?.cards.some(({ rank }) => rank === 0) ?? false)

  return (
    <section
      aria-label={t('Enemy', 'Gegner')}
      className="flex h-50 shrink-0 gap-4 px-4 max-[420px]:gap-2 short:h-44 wide:h-60 mat:h-full mat:min-h-0 mat:gap-6 mat:px-2"
    >
      <RoyalCard
        game="inferno"
        enemy={enemy}
        fallen={fallen}
        last={view.phase === 'won'}
        blow={blow ? { suits, damage: blow.damage } : null}
        damage={damage}
        moment={`${damage} ${view.phase} ${view.turn}`}
        strikes={view.phase === 'suffer' || view.phase === 'lost'}
        threatens={view.phase === 'suffer' && view.turn === view.me}
      />
      <div
        style={{ viewTransitionName: `about-${enemy.id}`, viewTransitionClass: 'royal-text' }}
        className="flex min-w-0 flex-1 flex-col justify-between"
      >
        <h2 className="text-2xl leading-tight max-[420px]:text-xl short:text-xl wide:text-3xl">
          {cardName(enemy)}
        </h2>
        <div>
          <p className="mb-1 flex items-baseline justify-between gap-1 text-lg leading-none max-[420px]:text-base">
            <span className="relative whitespace-nowrap">
              <Change value={health} good="down" className="-top-3 left-full ml-2" />
              <strong className="font-display text-3xl leading-none font-normal lining-nums tabular-nums short:text-2xl">
                {health}
              </strong>{' '}
              {t('health', 'Leben')}
            </span>
            {preview && (
              <span className="text-base font-extrabold whitespace-nowrap text-light max-[380px]:text-sm">
                {left > 0
                  ? preview.look > 0
                    ? // The card that the mage adds still comes on top.
                      t(`${left} at most`, `höchstens ${left}`)
                    : t(`${left} after this`, `danach ${left}`)
                  : left === 0 && preview.look === 0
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
        <p className="flex items-center gap-2 text-lg leading-none max-[420px]:gap-1 max-[420px]:text-base mat:text-2xl">
          <Swords className="size-5 shrink-0 text-light max-[420px]:size-4" aria-hidden="true" />
          <span className="whitespace-nowrap">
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
                <Shield className="size-5 shrink-0 max-[420px]:size-4" aria-hidden="true" />{' '}
                {shield}
                <span className="sr-only">{t('blocked', 'abgewehrt')}</span>
              </span>
            )}
          </span>
        </p>
        <p
          className={cn(
            'flex items-center gap-1 text-base leading-none max-[420px]:gap-0.5 short:text-sm mat:text-xl',
            // This is why the chosen card does not do what it does elsewhere.
            preview && preview.blocked.length > 0 && 'font-extrabold text-light',
          )}
        >
          {broken ? (
            t('Immunity is broken', 'Immunität gebrochen')
          ) : (
            <>
              <span className="mr-0.5 whitespace-nowrap">{t('Immune to', 'Immun gegen')}</span>
              {immune.map((suit) => (
                <SuitShape
                  key={suit}
                  suit={suit}
                  className={cn('w-4.5 max-[420px]:w-4', SUIT_GLOW[suit])}
                />
              ))}
              <span className="sr-only">{suitList(immune)}</span>
            </>
          )}
        </p>
        <Zone zone={zone} />
        {!mat && (
          <Castle
            game="inferno"
            {...view}
            all={ROYALS}
            columns="max-w-96 grid-cols-5"
            description={t(
              'The bright cards are still in play. Jacks come first, then Queens, then Kings. Suits come in random order, except Stars always come last in each rank.',
              'Die hellen Karten sind noch im Spiel. Erst kommen die Buben, dann die Damen, dann die Könige. Die Reihenfolge der Farben ist zufällig, nur Stern kommt in jedem Rang zuletzt.',
            )}
          />
        )}
      </div>
    </section>
  )
}

/** The cards that feed the enemy. Each one makes it hit harder. */
function Zone({ zone }: { zone: InfernoCard[] }) {
  return (
    <div
      data-zone=""
      role="group"
      aria-label={t(
        `Flames of the enemy: ${sumOf(zone)} more`,
        `Flammen des Gegners: ${sumOf(zone)} mehr`,
      )}
      className="relative flex h-10 items-center gap-0.5 rounded-sm bg-black/35 px-1.5 short:h-8 mat:h-[30%] mat:max-h-24 mat:gap-1 mat:px-2.5"
    >
      <Change value={zone.length === 0 ? 0 : sumOf(zone)} good="down" className="-top-3 left-6" />
      <Flame className="size-5 shrink-0 text-accent mat:size-7" aria-hidden="true" />
      {zone.length === 0 ? (
        <span className="ml-1 text-base leading-none text-paper-dim short:text-sm">
          {t('No card yet', 'Noch keine Karte')}
        </span>
      ) : (
        <>
          <strong className="mr-1 text-lg leading-none lining-nums tabular-nums mat:text-2xl">
            +{sumOf(zone)}
          </strong>
          {zone.map((card) => (
            <span
              key={card.id}
              role="img"
              aria-label={nameOfCard(card)}
              style={travels(card.id, 'played')}
              className="h-9 w-6.5 min-w-3.5 shrink short:h-7 short:w-5 mat:aspect-[5/7] mat:h-[84%] mat:w-auto"
            >
              <CardFace card={card} game="inferno" />
            </span>
          ))}
        </>
      )}
    </div>
  )
}

/** How many cards lie in the tavern and on the discard pile after an attack, as far as it is sure. */
export function previewPiles(
  view: InfernoView,
  { question, chosen, preview }: Pick<Choice, 'question' | 'chosen' | 'preview'>,
) {
  if (!preview || question === 'choose' || chosen.length === 0) return null
  const { look, heal, draw, damage } = preview
  // What a mage finds decides the rest.
  if (look > 0) return { tavern: Math.max(0, view.tavernCount - look), discard: null }
  const healed = Math.min(heal, view.discard.length)
  const players = view.handCounts.length
  const fromHand = chosen.filter((card) => view.hand.includes(card)).length
  const room = view.handCounts.reduce((sum, count) => sum + maxHand(players) - count, fromHand)
  const drawn = Math.max(0, Math.min(draw, room, view.tavernCount + healed))
  const tavern = view.tavernCount + healed - drawn
  const discard = view.discard.length - healed
  const left = healthOf(view.enemy) - view.damage - damage
  if (left > 0) return { tavern, discard }
  // The enemy falls, and the whole table is cleared. Attacks with a mage leave the game.
  const attack = [...(view.forming?.cards ?? []), ...(view.jester ? [view.jester] : []), ...chosen]
  const cleared = [...view.played.filter(({ as }) => !as).map(({ cards }) => cards), attack]
    .filter((cards) => cards.every(({ suit }) => suit !== 'stars'))
    .flat().length
  return {
    tavern: tavern + (left === 0 ? 1 : 0),
    discard: discard + view.zone.length + cleared + (left < 0 ? 1 : 0),
  }
}

function Played({ view, dealt, choice }: { view: InfernoView; dealt: boolean; choice: Choice }) {
  const { forming, jester } = view
  const done = view.played.flatMap(({ cards }) => cards)
  /** They do not count yet, so they stand out. */
  const open = [...(forming?.cards ?? []), ...(jester ? [jester] : [])]
  const next = previewPiles(view, choice)
  const blow = attackIn(view)
  const moment = JSON.stringify(view.events)
  return (
    <div className="mt-2 flex h-11 shrink-0 items-center gap-3 px-4">
      <div
        role="group"
        aria-label={t('Played against this enemy', 'Gegen diesen Gegner gespielt')}
        className="flex h-full min-w-0 flex-1 gap-0.5"
      >
        {done.length + open.length === 0 && (
          <p className="self-center text-base leading-tight text-paper-dim">
            {t('No cards played', 'Nichts gespielt')}
          </p>
        )}
        {[...done, ...open].map((card) => (
          <span
            key={card.id}
            role="img"
            aria-label={nameOfCard(card)}
            style={travels(card.id, 'played')}
            className={cn(
              'h-full w-8 min-w-4 shrink rounded-card',
              open.includes(card) && 'outline-2 outline-light',
            )}
          >
            <CardFace card={card} game="inferno" />
          </span>
        ))}
      </div>
      <Drawer>
        <DrawerTrigger className="min-h-11 shrink-0 text-right text-base leading-tight">
          <span className="grid grid-cols-[auto_auto] items-center gap-x-2.5">
            <span className="relative row-span-2 h-10 w-7">
              {dealt && (
                <Pile game="inferno" empty={view.tavernCount === 0} className="size-full" />
              )}
              {blow && blow.healed > 0 && (
                <PassOn
                  key={`back ${moment}`}
                  game="inferno"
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
        <PilesDrawer view={view} />
      </Drawer>
    </div>
  )
}

/** The same piles on the play mat. */
function Piles({ view, dealt, choice }: { view: InfernoView; dealt: boolean; choice: Choice }) {
  const blow = attackIn(view)
  return (
    <PilesField
      game="inferno"
      dealt={dealt}
      tavern={view.tavernCount}
      discard={view.discard}
      fallen={fallenIn(view)}
      next={previewPiles(view, choice)}
      back={
        blow && blow.healed > 0 ? { key: JSON.stringify(view.events), count: blow.healed } : null
      }
    >
      <PilesDrawer view={view} />
    </PilesField>
  )
}

function PilesDrawer({ view }: { view: InfernoView }) {
  return (
    <DrawerContent
      title={t('The piles', 'Die Stapel')}
      description={t(
        `${view.castleCount} in the castle, ${view.tavernCount} in the tavern.`,
        `${view.castleCount} im Schloss, ${view.tavernCount} in der Taverne.`,
      )}
      footer={<BackToTable />}
    >
      <PileList
        title={t('Discarded', 'Abgelegt')}
        empty={t(
          'Nothing yet. Hearts bring cards back from here.',
          'Noch nichts. Herz holt Karten von hier zurück.',
        )}
        cards={view.discard}
        top
      />
      <PileList
        title={t('Banished', 'Verbannt')}
        empty={t(
          'Nothing yet. Attacks with a mage end here and never come back.',
          'Noch nichts. Angriffe mit einem Magier landen hier und kommen nie zurück.',
        )}
        cards={view.banished}
      />
    </DrawerContent>
  )
}

function PileList({
  title,
  empty,
  cards,
  top = false,
}: {
  title: string
  empty: string
  cards: InfernoCard[]
  /** Says which card lies on top, because the enemy takes that one. */
  top?: boolean
}) {
  const first = cards.at(-1)
  return (
    <>
      <h3 className="mt-5 text-2xl">{title}</h3>
      {first ? (
        <>
          {top && (
            <p className="text-lg">
              {t(`On top: ${nameOfCard(first)}`, `Oben liegt: ${nameOfCard(first)}`)}
            </p>
          )}
          <ul className="mt-2 grid grid-cols-6 gap-2">
            {sorted(cards).map((card) => (
              <li key={card.id} aria-label={nameOfCard(card)} className="aspect-[5/7]">
                <CardFace card={card} game="inferno" />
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

/** Alone: five cards beside the table that only join an attack, and two Jesters. */
function Helpers({
  view,
  dealt,
  choice,
  disabled,
  onAction,
  className,
  mat,
}: InfernoProps & {
  dealt: boolean
  choice: Choice
  disabled: boolean
  className: string | undefined
  /** They lie in a place of the play mat. */
  mat: boolean
}) {
  const playing = choice.question === 'play'
  const jesters = Array.from({ length: SOLO_JESTERS - view.jestersUsed }, (_, i) => (
    <JesterButton
      // oxlint-disable-next-line react/no-array-index-key
      key={i}
      view={view}
      disabled={disabled || !playing}
      onPlay={(as) => onAction({ type: 'jester', as })}
    />
  ))
  const helpers = view.helpers.map((card) => (
    <CardButton
      key={card.id}
      card={card}
      game="inferno"
      chosen={choice.chosen.includes(card)}
      dim={playing && !choice.fits(card)}
      disabled={disabled || !playing}
      onClick={() => choice.toggle(card)}
      className={
        mat ? 'aspect-[5/7] max-h-full max-w-15.5 min-w-[44px] flex-1' : 'h-full w-11 min-w-[44px]'
      }
    />
  ))
  if (mat)
    return (
      <Field
        role="group"
        title={t('Your helpers', 'Deine Helfer')}
        aside={t('Jesters', 'Narren')}
        aria-label={t('Your helpers', 'Deine Helfer')}
      >
        <div className="flex h-22 min-h-0 items-center gap-1.5">
          {dealt && helpers}
          <span className="ml-auto w-4" />
          {dealt && jesters}
        </div>
      </Field>
    )
  return (
    <div
      role="group"
      aria-label={t('Your helpers', 'Deine Helfer')}
      className={cn(
        'relative mt-2 flex h-14 shrink-0 gap-1.5 px-4 max-[460px]:mt-9 max-[460px]:gap-1 max-[460px]:px-2 short:h-11',
        className,
      )}
    >
      {dealt && (
        <>
          <span className="w-13 shrink-0 self-center text-base leading-tight max-[460px]:absolute max-[460px]:bottom-full max-[460px]:mb-3 max-[460px]:w-auto max-[460px]:leading-none">
            {t('Your helpers', 'Deine Helfer')}
          </span>
          {helpers}
          <span className="flex-1" />
          {jesters}
        </>
      )}
    </div>
  )
}

const jesterEffect = (suit: Suit, { damage, heal, draw, shield }: AttackPreview) =>
  ({
    hearts: t(
      `${damage} damage, recover up to ${heal}`,
      `${damage} Schaden, hole bis zu ${heal} zurück`,
    ),
    diamonds: t(`${damage} damage, draw up to ${draw}`, `${damage} Schaden, zieh bis zu ${draw}`),
    clubs: t(`${damage} damage`, `${damage} Schaden`),
    spades: t(`${damage} damage, block ${shield}`, `${damage} Schaden, wehre ${shield} ab`),
  })[suit]

function JesterButton({
  view,
  disabled,
  onPlay,
}: {
  view: InfernoView
  disabled: boolean
  onPlay: (as: (typeof JESTER_SUITS)[number]) => void
}) {
  return (
    <Drawer>
      <DrawerTrigger
        disabled={disabled}
        aria-label={t('Attack with a Jester', 'Mit einem Narren angreifen')}
        data-jester="any"
        className="h-full w-11 shrink-0 max-[460px]:w-[44px] mat:aspect-[5/7] mat:h-auto mat:max-h-full mat:w-auto mat:max-w-15.5 mat:min-w-[44px] mat:flex-1"
      >
        <CardFace card={joker()} game="inferno" />
      </DrawerTrigger>
      <DrawerContent
        title={t('Attack with a Jester', 'Mit einem Narren angreifen')}
        description={t(
          `Choose a suit. Each Jester attacks alone once, with strength ${JESTER_STRENGTH}, ignoring immunity.`,
          `Wähle eine Farbe. Jeder Narr greift einmal allein mit Stärke ${JESTER_STRENGTH} an und ignoriert Immunität.`,
        )}
        footer={
          <DrawerClose render={<Button variant="quiet">{t('Cancel', 'Abbrechen')}</Button>} />
        }
      >
        <div className="mt-4 grid gap-2">
          {JESTER_SUITS.map((suit) => (
            <DrawerClose
              key={suit}
              render={
                <Button variant="quiet" data-jester={suit} onClick={() => onPlay(suit)}>
                  <span className="flex w-full items-center gap-2 text-left max-[420px]:text-base">
                    <SuitShape suit={suit} className={cn('w-6', SUIT_GLOW[suit])} />
                    {suitName(suit)}: {jesterEffect(suit, previewAttack(view, [joker()], suit))}
                  </span>
                </Button>
              }
            />
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

function Moves({
  view,
  seats,
  notice,
  onAction,
  setup,
  choice,
}: InfernoProps & { choice: Choice }) {
  const { question, chosen, blocked, preview } = choice
  // The wish counts for these cards alone. The next mage starts with the weakest card again.
  const looked = [...chosen, ...view.seen].map(({ id }) => id).join()
  const [wish, setWish] = useState({ looked, id: '' })
  const topId = wish.looked === looked ? wish.id : null
  const solo = seats.length === 0
  const nameOf = namesOf(seats, view.me)
  const news = describe(useTurn(view), nameOf)
  const cardIds = chosen.map(({ id }) => id)
  const panel = (hint: ReactNode, buttons: ReactNode) => (
    <ActionPanel hint={notice ?? hint}>{buttons}</ActionPanel>
  )
  const attacker = nameOf(view.turn)

  if (view.phase === 'claim') {
    const who = t(
      `${attacker} played the Jester. Who takes it and attacks? No enemy is immune to that.`,
      `${tut(attacker, 'hast', 'hat')} den Narren gespielt. Wer nimmt ihn und greift an? Dagegen ist kein Gegner immun.`,
    )
    if (!question)
      return panel(
        who,
        <Button disabled>{t('The others are thinking', 'Die anderen überlegen')}</Button>,
      )
    return panel(
      preview ? effects(preview, view) : who,
      <>
        {/* A Jester that nobody else wants stays with whoever played it. */}
        {(view.turn !== view.me || view.waiting.length > 1) && (
          <Button variant="quiet" onClick={() => onAction({ type: 'pass' })}>
            {t('Rather not me', 'Lieber nicht ich')}
          </Button>
        )}
        <Button data-move="claim" onClick={() => onAction({ type: 'claim' })}>
          {t('I take it', 'Ich nehme ihn')}
        </Button>
      </>,
    )
  }
  if (view.phase === 'join') {
    const formed = (view.forming?.cards ?? []).map(nameOfCard).join(', ')
    if (!question)
      return panel(
        t(
          `${does(attacker, 'attack')} with ${formed}. The others may add the same number.`,
          `${tut(attacker, 'greifst', 'greift')} mit ${formed} an. Die anderen dürfen dieselbe Zahl dazulegen.`,
        ),
        <Button disabled>{t('The others are thinking', 'Die anderen überlegen')}</Button>,
      )
    const added = chosen.length > 0 && blocked === null
    return panel(
      added && preview
        ? effects(preview, view)
        : blocked ||
            t(
              `${attacker} attacks with ${formed}. Do you add a card?`,
              `${attacker} greift mit ${formed} an. Legst du eine Karte dazu?`,
            ),
      <>
        <Button variant="quiet" onClick={() => onAction({ type: 'pass' })}>
          {t('No card', 'Keine Karte')}
        </Button>
        <Button disabled={!added} onClick={() => onAction({ type: 'join', cardIds })}>
          {added && preview
            ? t(`Together ${preview.damage}`, `Zusammen ${preview.damage}`)
            : t('Choose a card', 'Karte wählen')}
        </Button>
      </>,
    )
  }
  if (!question)
    return panel(
      view.phase === 'choose'
        ? t(
            `${attacker} ${view.seenCount === 1 ? 'adds the top card of the tavern' : `looks at the top ${view.seenCount} cards of the tavern and adds one`}.`,
            `${attacker} ${view.seenCount === 1 ? 'nimmt die oberste Karte der Taverne dazu' : `sieht sich die obersten ${view.seenCount} Karten der Taverne an und nimmt eine dazu`}.`,
          )
        : news,
      <Button disabled>
        {view.phase === 'suffer'
          ? t(`${attacker} takes the hit`, `${attacker} steckt den Treffer ein`)
          : t(`${attacker} is thinking`, `Warten auf ${attacker}`)}
      </Button>,
    )

  if (question === 'choose') {
    const ready = chosen.length > 0 && blocked === null && preview
    const fate = ready ? fateOfRest(view, chosen, preview) : null
    const others = fate ? othersOf(view.seen, chosen[0]!) : []
    const top = others.find(({ id }) => id === topId) ?? others.at(-1)
    return panel(
      ready
        ? preview.look > 0
          ? t(
              preview.look === 1
                ? 'Another mage: you add the next card.'
                : `Another mage: you look at ${preview.look} more cards.`,
              preview.look === 1
                ? 'Noch ein Magier: Du nimmst die nächste Karte dazu.'
                : `Noch ein Magier: Du siehst dir weitere ${preview.look} Karten an.`,
            )
          : `${effects(preview, view)}${top && fate === 'fed' ? t(` The enemy takes the ${nameOfCard(top)}.`, ` Der Gegner bekommt ${givenName(top)}.`) : ''}`
        : blocked ||
            t(
              'Add one card to the attack. Discard the rest.',
              'Nimm eine Karte zum Angriff dazu. Der Rest kommt auf die Ablage.',
            ),
      <>
        {top && others.length > 1 && (
          <TopChoice
            cards={others}
            top={top}
            fed={fate === 'fed'}
            onChoose={({ id }) => setWish({ looked, id })}
          />
        )}
        <Button
          disabled={!ready}
          onClick={() =>
            chosen[0] &&
            onAction({
              type: 'choose',
              cardId: chosen[0].id,
              // Without a wish the weakest card comes to lie on top.
              ...(top && top.id === topId && { topId }),
            })
          }
        >
          {ready
            ? preview.look > 0
              ? t('Add the mage', 'Magier dazunehmen')
              : t(`Attack for ${preview.damage}`, `Angriff mit ${preview.damage}`)
            : t('Choose a card', 'Karte wählen')}
        </Button>
      </>,
    )
  }

  if (question === 'suffer') {
    const need = incomingDamage(view)
    const paid = sumOf(chosen)
    const last = chosen.at(-1)
    /** Discards the whole hand. The weakest card does the least harm, unless another one is chosen. */
    const feign = canFeign(view.hand, view.handCounts.length)
    const top = last ?? view.hand.toSorted((a, b) => valueOf(a) - valueOf(b))[0]
    const all = [...view.hand.filter((card) => card !== top), ...(top ? [top] : [])]
    const mustFeign = sumOf(view.hand) < need
    const feigns = (
      <Button
        variant={mustFeign ? undefined : 'quiet'}
        onClick={() => onAction({ type: 'suffer', cardIds: all.map(({ id }) => id) })}
      >
        {t('Play dead', 'Tot stellen')}
      </Button>
    )
    if (feign && mustFeign)
      return panel(
        t(
          `Only discarding your full hand stops ${need} damage. The enemy takes the ${top ? nameOfCard(top) : ''}.`,
          `Leg gegen ${need} Schaden deine ganze Hand ab. Der Gegner bekommt ${top ? givenName(top) : ''}.`,
        ),
        feigns,
      )
    return panel(
      last
        ? t(
            `The enemy takes your last discard, the ${nameOfCard(last)}.${feign ? ' Playing dead discards your whole hand.' : ''}`,
            `Der Gegner bekommt die letzte Karte, ${givenName(last)}.${feign ? ' Stellst du dich tot, legst du alles ab.' : ''}`,
          )
        : feign
          ? t(
              `Discard cards worth at least ${need} or play dead and discard all. The enemy takes the last card.`,
              `Leg Karten im Wert von mindestens ${need} ab, oder stell dich tot und leg alles ab. Die letzte Karte geht an den Gegner.`,
            )
          : t(
              `Discard cards worth at least ${need}. The enemy takes the last card.`,
              `Leg Karten im Wert von mindestens ${need} ab. Die letzte bekommt der Gegner.`,
            ),
      <>
        {feign && feigns}
        <Button disabled={paid < need} onClick={() => onAction({ type: 'suffer', cardIds })}>
          {paid < need
            ? t(`${paid} of ${need}`, `${paid} von ${need}`)
            : t(`Discard ${paid}`, `${paid} ablegen`)}
        </Button>
      </>,
    )
  }

  const jesterChosen = chosen[0]?.rank === 0
  const idle = view.jester
    ? t(
        'You attack with the Jester. No enemy is immune to it.',
        'Du greifst mit dem Narren an. Dagegen ist kein Gegner immun.',
      )
    : view.hand.length === 0
      ? t(
          `Your hand is empty. ${solo ? 'Only a Jester helps now.' : 'You have to yield.'}`,
          `Deine Hand ist leer. ${solo ? 'Jetzt hilft nur noch ein Narr.' : 'Du musst passen.'}`,
        )
      : news
  const ready = chosen.length > 0 && blocked === null
  return panel(
    jesterChosen && ready
      ? t(
          'One of you takes it and attacks at once. No enemy is immune to that.',
          'Einer von euch nimmt ihn und greift sofort an. Dagegen ist kein Gegner immun.',
        )
      : ready && preview
        ? effects(preview, view)
        : blocked || idle,
    <>
      {chosen.length === 0 && setup}
      {!solo && !view.jester && (
        <Button
          variant="quiet"
          disabled={!canYield(view)}
          onClick={() => onAction({ type: 'yield' })}
        >
          {t('Yield', 'Passen')}
        </Button>
      )}
      <Button disabled={!ready} onClick={() => onAction({ type: 'attack', cardIds })}>
        {jesterChosen
          ? t('Play the Jester', 'Narren spielen')
          : ready && preview
            ? t(`Attack for ${preview.damage}`, `Angriff mit ${preview.damage}`)
            : t('Choose cards', 'Karten wählen')}
      </Button>
    </>,
  )
}

/**
 * What becomes of the top card that a mage leaves. The enemy is fed with it at once when its whole
 * hit is blocked. Otherwise it may be fed with it later. Null when other cards cover it or a heart
 * shuffles it away.
 */
function fateOfRest(
  view: InfernoView,
  chosen: InfernoCard[],
  { damage, heal, look }: AttackPreview,
): 'fed' | 'later' | null {
  // A mage that looks at a single card adds it and leaves nothing.
  if (heal > 0 || look > 1) return null
  const cards = [...(view.forming?.cards ?? []), ...chosen]
  const left = healthOf(view.enemy) - view.damage - damage
  const others = [...view.zone, ...view.played.filter((play) => !play.as && !hasMage(play))]
  if (left <= 0) return left === 0 && others.length === 0 ? 'later' : null
  const after = { ...view, played: [...view.played, { player: view.me, cards }] }
  return look === 0 && incomingDamage(after) === 0 ? 'fed' : 'later'
}

export function effects(
  { damage, look, draw, heal, shield, blocked, value }: AttackPreview,
  { discard, seen }: Pick<InfernoView, 'discard' | 'seen'>,
): string {
  // The cards that a mage leaves are discarded first, so hearts can recover them too.
  const there = look > 0 ? null : discard.length + Math.max(0, seen.length - 1)
  const parts = [
    look > 0 &&
      t(
        look === 1 ? 'add the top card of the tavern' : `look at the top ${look} cards and add one`,
        look === 1
          ? 'nimm die oberste Karte der Taverne dazu'
          : `sieh dir die obersten ${look} Karten an und nimm eine dazu`,
      ),
    damage > value && t('double damage', 'doppelter Schaden'),
    heal > 0 && recovers(heal, there),
    draw > 0 && t(`draw up to ${draw}`, `bis zu ${draw} ziehen`),
    shield > 0 && t(`block ${shield}`, `${shield} abwehren`),
    blocked.length > 0 &&
      t(
        `${suitList(blocked)} have no power here`,
        `${suitList(blocked)} ${blocked.length > 1 ? 'wirken' : 'wirkt'} hier nicht`,
      ),
  ].filter((part) => part !== false)
  const text = parts.join(', ')
  return text ? `${capital(text)}.` : t(`Deals ${damage}.`, `Macht ${damage} Schaden.`)
}

/** What an attack brings besides its damage. */
const gainsOf = ({ healed, drawn, shield }: InfernoEvent & { type: 'attack' }) =>
  [
    healed > 0 && t(`recovered ${healed}`, `${healed} zurückgeholt`),
    drawn > 0 && t(`drew ${drawn}`, `${drawn} gezogen`),
    shield > 0 && t(`blocked ${shield}`, `${shield} abgewehrt`),
  ].filter((part) => part !== false)
const resultOf = (event: InfernoEvent & { type: 'attack' }) =>
  [t(`${event.damage} damage`, `${event.damage} Schaden`), ...gainsOf(event)].join(', ')

/** What the cards of somebody else do, while they lie large in the middle. */
export function captionOf(
  before: unknown,
  after: unknown,
  nameOf: (player: number) => string,
): [title: string, detail?: string] {
  const old = infernoViewSchema.safeParse(before).data
  const view = infernoViewSchema.safeParse(after).data
  if (!old || !view) return ['']
  const news = newsOf(old, view)
  const attack = news.find((event) => event.type === 'attack')
  const looked = news.find((event) => event.type === 'looked')
  const result = attack
    ? resultOf(attack)
    : looked
      ? t(
          looked.count === 1
            ? 'A mage looks at the top card'
            : `A mage looks at the top ${looked.count} cards`,
          looked.count === 1
            ? 'Ein Magier sieht sich die oberste Karte an'
            : `Ein Magier sieht sich die obersten ${looked.count} Karten an`,
        )
      : t('The others may add the same number', 'Die anderen dürfen dieselbe Zahl dazulegen')
  for (const event of news) {
    if (event.player === view.me) continue
    const who = nameOf(event.player)
    switch (event.type) {
      case 'joined':
        return [t(`${who} adds a card`, `${who} legt etwas dazu`), result]
      case 'suffered': {
        const last = event.cards.at(-1)
        return [
          event.feigned
            ? t(`${who} plays dead`, `${who} stellt sich tot`)
            : t(
                `${who} takes the hit for ${incomingDamage(old)}`,
                `${who} steckt ${incomingDamage(old)} Schaden ein`,
              ),
          last &&
            t(`The enemy gets ${nameOfCard(last)}`, `Der Gegner bekommt: ${nameOfCard(last)}`),
        ]
      }
      case 'jester':
        return [
          t(`${who} plays the Jester`, `${who} spielt den Narren`),
          t('Who takes it and attacks?', 'Wer nimmt ihn und greift an?'),
        ]
      case 'formed':
      case 'looked':
      case 'attack':
        return [
          old.phase === 'choose'
            ? t(`The mage of ${who} found this`, `Das hat der Magier von ${who} gefunden`)
            : t(`${who} attacks`, `${who} greift an`),
          result,
        ]
      default:
    }
  }
  return ['']
}

/** Everything that the last player did in a row, so their attack can still be read after they paid. */
function useTurn({ events, phase, turn }: InfernoView) {
  const now = JSON.stringify([events, phase, turn])
  const [seen, setSeen] = useState({ now, events })
  if (seen.now === now) return seen.events
  const goesOn =
    events.length > 0 && events.every(({ type }) => type === 'suffered' || type === 'fed')
  const next = { now, events: goesOn ? [...seen.events, ...events] : events }
  setSeen(next)
  return next.events
}

export function describe(events: InfernoEvent[], nameOf: (player: number) => string): string {
  if (events.length === 0)
    return t('The first royal steps out of the fire.', 'Der erste Adlige tritt aus dem Feuer.')
  return events
    .map((event) => {
      const who = nameOf(event.player)
      switch (event.type) {
        case 'formed':
          // What came of it is told by the attack.
          return events.some(({ type }) => type === 'attack')
            ? ''
            : t(
                `${does(who, 'begin')} an attack with ${cardsText(event.cards.length)}.`,
                `${tut(who, 'beginnst', 'beginnt')} einen Angriff mit ${cardsText(event.cards.length)}.`,
              )
        case 'joined':
          return events.some(({ type }) => type === 'attack')
            ? ''
            : t(`${does(who, 'join')} the attack.`, `${tut(who, 'machst', 'macht')} mit.`)
        case 'looked':
          return events.some(({ type }) => type === 'attack')
            ? ''
            : t(
                `${does(who, 'look')} at ${cardsText(event.count)} from the tavern.`,
                `${tut(who, 'siehst dir', 'sieht sich')} ${cardsText(event.count)} aus der Taverne an.`,
              )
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
          return t(`${who} played the Jester.`, `${tut(who, 'hast', 'hat')} den Narren gespielt.`)
        case 'claimed':
          return t(`${who} took the Jester.`, `${tut(who, 'hast', 'hat')} den Narren genommen.`)
        case 'suffered':
          return event.feigned
            ? t(`${who} played dead.`, `${tut(who, 'hast dich', 'hat sich')} tot gestellt.`)
            : t(
                `${who} took the hit with ${cardsText(event.cards.length)}.`,
                `${tut(who, 'hast', 'hat')} den Treffer mit ${cardsText(event.cards.length)} eingesteckt.`,
              )
        case 'blocked':
          return t('The hit is fully blocked.', 'Der Treffer ist ganz abgewehrt.')
        case 'fed':
          return t(
            `The enemy gains ${valueOf(event.card)}.`,
            `Der Gegner wird um ${valueOf(event.card)} stärker.`,
          )
      }
    })
    .filter(Boolean)
    .join(' ')
}
