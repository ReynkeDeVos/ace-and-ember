import { cn } from 'cn'
import { Glasses, Layers, Lock, Trophy } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Pile } from '#/components/deck'
import { ActionPanel, BackToTable } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, rankName, type Card } from '#/games/cards'
import {
  areFoes,
  cuttleViewSchema,
  goalFor,
  isGuarded,
  pointsOf,
  returnable,
  topOf,
  type CuttleAction,
  type CuttleEvent,
  type CuttlePlace,
  type CuttleView,
} from '#/games/cuttle'
import { useCoach } from '#/lib/coach'
import { spoken, t } from '#/lib/language'
import { listOf, travels } from '#/lib/motion'

import { does, tut, you, namesOf, Waiting, type BoardProps } from './table-parts'

/** What each card does as a spell or as a lasting card, in a few words. */
const SPELLS = spoken((): Record<number, string> => ({
  0: t('Steals a lasting card.', 'Stiehlt eine bleibende Karte.'),
  1: t('Spell: scraps all points on the table.', 'Zauber: vernichtet alle Punkte auf dem Tisch.'),
  2: t(
    'Spell: scraps one lasting card. Or stops a spell.',
    'Zauber: vernichtet eine bleibende Karte. Oder stoppt einen Zauber.',
  ),
  3: t(
    'Spell: take a card from the scrap pile, but no Three.',
    'Zauber: Nimm eine Karte vom Ablagestapel, aber keine Drei.',
  ),
  4: t(
    'Spell: see three cards of an enemy’s hand and scrap two.',
    'Zauber: Sieh drei Karten einer gegnerischen Hand und vernichte zwei.',
  ),
  5: t('Spell: throw one card away, draw three.', 'Zauber: Wirf eine Karte ab, zieh drei.'),
  6: t('Spell: scraps all lasting cards.', 'Zauber: vernichtet alle bleibenden Karten.'),
  7: t('Spell: play one of the next two cards.', 'Zauber: Spiele eine der nächsten beiden Karten.'),
  8: t(
    'Points, or glasses that show the enemy’s hand.',
    'Punkte, oder eine Brille, die dir die gegnerische Hand zeigt.',
  ),
  9: t(
    'Spell: puts an enemy card back on the deck.',
    'Zauber: legt eine gegnerische Karte zurück aufs Deck.',
  ),
  10: t(
    'Ten points, and the best card to scuttle with.',
    'Zehn Punkte, und die beste Karte zum Versenken.',
  ),
  11: t('Steals the points of an enemy.', 'Stiehlt die Punkte eines Gegners.'),
  12: t('Protects your other cards.', 'Schützt deine anderen Karten.'),
  13: t('Lowers your goal.', 'Senkt dein Ziel.'),
}))
const nameOfCard = (card: Card) => (card.rank === 0 ? 'Joker' : cardName(card))
const sorted = (cards: readonly Card[]) => cards.toSorted((a, b) => a.rank - b.rank)
const cardIdOf = (move: CuttleAction) => ('cardId' in move ? move.cardId : null)
const targetOf = (move: CuttleAction) =>
  'targetId' in move && move.targetId
    ? move.targetId
    : move.type === 'oneOff' && move.seat !== undefined
      ? `seat-${move.seat}`
      : null

export function CuttleBoard({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
}: BoardProps<CuttleView, CuttleAction>) {
  const [ids, setIds] = useState<string[]>([])
  const [target, setTarget] = useState<string | null>(null)
  const nameOf = namesOf(seats, view.me)
  const me = view.players[view.me]!
  const mine = moves.length > 0 && !result
  /** Cards of a choice that one of the effects asks for. */
  const asks = mine && moves[0]?.type === 'choose' ? moves[0].cardIds.length : 0
  const source =
    view.step === 'three' ? sorted(returnable(view)) : view.shown.length > 0 ? view.shown : null
  const pool = source && mine ? source : (me.hand ?? [])
  /** Where these cards come from, and where those go that nobody takes or scraps. */
  const origin = !(source && mine)
    ? undefined
    : view.step === 'three'
      ? 'discard'
      : view.step === 'four'
        ? `seat-${view.pending?.seat ?? view.me}`
        : ''
  const chosen = pool.filter((card) => ids.includes(card.id))
  const [card] = chosen
  const own = asks ? [] : moves.filter((move) => card && cardIdOf(move) === card.id)
  const aims = new Set(own.map(targetOf).filter((id) => id !== null))
  const aim = target && aims.has(target) ? target : null
  const options = own.filter((move) => targetOf(move) === aim)
  const others = view.players
    .map((_, i) => (view.me + 1 + i) % view.seats)
    .filter((seat) => seat !== view.me)
  const foes = others.filter((seat) => areFoes(view.seats, view.me, seat))
  const partner = others.find((seat) => !foes.includes(seat)) ?? null

  function choose(next: Card) {
    setTarget(null)
    setIds(
      ids.includes(next.id)
        ? ids.filter((id) => id !== next.id)
        : asks > 1
          ? [...chosen.map((c) => c.id), next.id].slice(-asks)
          : [next.id],
    )
  }
  function play(action: CuttleAction) {
    onAction(action)
    setIds([])
    setTarget(null)
  }
  useQuietPass(moves, !!result, play)

  const realm = (seat: number) => (
    <Realm
      key={seat}
      view={view}
      seat={seat}
      name={nameOf(seat)}
      online={seats[seat]?.online ?? true}
      active={
        !result &&
        (view.step === 'counter' || view.step === 'nine' ? view.pending?.asked[0] : view.turn) ===
          seat
      }
      aims={aims}
      aim={aim}
      onAim={(id) => setTarget(id === aim ? null : id)}
    />
  )
  return (
    <>
      <div
        className={cn(
          'flex min-h-0 flex-col gap-2 px-3',
          partner !== null ? 'flex-7' : foes.length > 1 ? 'flex-4' : 'flex-3',
        )}
      >
        {partner !== null && realm(partner)}
        <div className={cn('grid min-h-0 flex-1 gap-2', foes.length > 1 && 'grid-cols-2')}>
          {foes.map(realm)}
        </div>
      </div>
      <Middle view={view} nameOf={nameOf} />
      <div className={'flex min-h-0 flex-3 flex-col px-3'}>{realm(view.me)}</div>

      <section
        aria-label={
          source && mine
            ? t('Cards to choose from', 'Karten zur Auswahl')
            : t('Your hand', 'Deine Hand')
        }
        className={cn(
          'flex min-h-0 flex-col px-3 pt-2',
          foes.length > 1 ? 'flex-4' : 'flex-5 wide:flex-4',
        )}
      >
        {source && mine && (
          <p className="pb-1 text-base font-bold">
            {view.step === 'three'
              ? t('The scrap pile', 'Der Ablagestapel')
              : view.step === 'four'
                ? t('Their cards', 'Gegnerische Karten')
                : t('From the deck', 'Vom Deck')}
          </p>
        )}
        <div
          // Your own hand waits while you choose from other cards.
          data-kept={source && mine ? me.hand?.map(({ id }) => id).join(' ') : undefined}
          style={{
            gridTemplateColumns: `repeat(${Math.max(4, Math.ceil(pool.length / (pool.length > 14 ? 4 : 2)))}, minmax(0, 1fr))`,
          }}
          className={cn(
            'grid min-h-0 flex-1 auto-rows-fr gap-2 pt-1.5 pb-3 [--fit:7rem]',
            // The scrap pile is too large for one row.
            !(mine && view.step === 'three') && 'card-row',
          )}
        >
          {(source && mine ? pool : sorted(pool)).map((c) => (
            <CardButton
              key={c.id}
              card={c}
              game="cuttle"
              chosen={ids.includes(c.id)}
              dim={mine && !asks && !moves.some((move) => cardIdOf(move) === c.id)}
              label={nameOfCard(c)}
              disabled={!mine}
              from={origin}
              to={origin}
              onClick={() => choose(c)}
              className="card-place"
            />
          ))}
        </div>
      </section>

      {result ??
        (!mine ? (
          <Waiting hint={notice ?? newsOf(view, nameOf)} who={nameOf(deciderOf(view))} />
        ) : asks ? (
          <ActionPanel hint={notice ?? questionOf(view, asks)}>
            <Button
              disabled={chosen.length !== asks}
              onClick={() => play({ type: 'choose', cardIds: chosen.map((c) => c.id) })}
            >
              {ASK_VERB()[view.step] ?? t('Choose', 'Wählen')}
            </Button>
          </ActionPanel>
        ) : view.step === 'counter' || view.step === 'nine' ? (
          <Answer view={view} moves={moves} nameOf={nameOf} notice={notice} play={play} />
        ) : !card ? (
          <ActionPanel hint={notice ?? newsOf(view, nameOf)}>
            {view.step === 'seven' ? (
              <Button disabled>{t('Choose one of the two', 'Wähle eine der beiden')}</Button>
            ) : (
              <Button onClick={() => play({ type: 'draw' })}>
                {view.deckCount === 0 ? t('Pass', 'Passen') : t('Draw a card', 'Karte ziehen')}
              </Button>
            )}
          </ActionPanel>
        ) : (
          <ActionPanel
            hint={
              notice ??
              (own.length === 0
                ? t(
                    `${SPELLS()[card.rank]} Not possible now.`,
                    `${SPELLS()[card.rank]} Geht gerade nicht.`,
                  )
                : aims.size > 0 && !aim
                  ? t(
                      `${SPELLS()[card.rank]} Or tap a lit card.`,
                      `${SPELLS()[card.rank]} Oder tippe eine leuchtende Karte an.`,
                    )
                  : SPELLS()[card.rank])
            }
          >
            {options.length === 0 ? (
              <Button disabled>
                {aims.size > 0
                  ? t('Choose a target', 'Wähle ein Ziel')
                  : t('No use for it now', 'Bringt gerade nichts')}
              </Button>
            ) : (
              options.map((move, i) => (
                <Button
                  key={JSON.stringify(move)}
                  variant={i === 0 ? 'primary' : move.type === 'oneOff' ? 'accent' : 'quiet'}
                  onClick={() => play(move)}
                >
                  {labelOf(move, card, view, nameOf)}
                </Button>
              ))
            )}
          </ActionPanel>
        ))}
    </>
  )
}

/**
 * Without a Two there is nothing to decide. The answer still takes a moment, so the others cannot
 * tell an empty hand from a player who thinks.
 */
function useQuietPass(moves: CuttleAction[], over: boolean, play: (action: CuttleAction) => void) {
  const [only] = moves
  // In a lesson the coach explains it first.
  const coach = useCoach()
  const passes = !coach && !over && moves.length === 1 && only?.type === 'counter'
  // The question itself starts the clock, not each new drawing of the board.
  const latest = useRef(play)
  useEffect(() => {
    latest.current = play
  })
  useEffect(() => {
    if (!passes) return
    const timer = setTimeout(
      () => latest.current({ type: 'counter', cardId: null }),
      // Long enough to read what the spell does.
      2200 + Math.random() * 1200,
    )
    return () => clearTimeout(timer)
  }, [passes])
}

const deciderOf = (view: CuttleView) =>
  view.step === 'counter' || view.step === 'nine'
    ? (view.pending?.asked[0] ?? view.turn)
    : view.step === 'reveal'
      ? (view.pending?.seat ?? view.turn)
      : view.turn

const ASK_VERB = spoken((): Partial<Record<CuttleView['step'], string>> => ({
  three: t('Take it', 'Nehmen'),
  reveal: t('Show them', 'Zeigen'),
  four: t('Scrap them', 'Vernichten'),
  five: t('Throw it away, draw three', 'Abwerfen, drei ziehen'),
  seven: t('Scrap it', 'Ablegen'),
  limit: t('Throw it away', 'Abwerfen'),
}))
function questionOf(view: CuttleView, asks: number) {
  switch (view.step) {
    case 'three':
      return t('Which card do you want back?', 'Welche Karte willst du zurück?')
    case 'reveal':
      return t(
        'Show three of your cards. Two of them will go.',
        'Zeig drei deiner Karten. Zwei davon verlierst du.',
      )
    case 'four':
      return t('Which two cards does your enemy lose?', 'Welche zwei Karten verliert dein Gegner?')
    case 'five':
      return t('Which card do you throw away?', 'Welche Karte wirfst du ab?')
    case 'limit':
      return t(
        'Your hand is too full. Which card do you throw away?',
        'Deine Hand ist zu voll. Welche Karte wirfst du ab?',
      )
    default:
      return t(
        `Neither can be played. Choose ${asks === 1 ? 'one' : asks} for the scrap pile.`,
        `Keine lässt sich spielen. Wähle ${asks === 1 ? 'eine' : asks} für den Ablagestapel.`,
      )
  }
}

function labelOf(
  move: CuttleAction,
  card: Card,
  view: CuttleView,
  nameOf: (seat: number) => string,
): ReactNode {
  switch (move.type) {
    case 'points':
      return t(
        `${card.rank} ${card.rank === 1 ? 'point' : 'points'}`,
        `${card.rank} ${card.rank === 1 ? 'Punkt' : 'Punkte'}`,
      )
    case 'scuttle':
      return t('Scuttle it', 'Versenken')
    case 'royal':
      return card.rank === 8
        ? t('As glasses', 'Als Brille')
        : card.rank === 12
          ? t('Play the Queen', 'Dame spielen')
          : t('Crown the King', 'König krönen')
    case 'steal':
      return view.seats === 4
        ? t(
            `Give it to ${nameOf(move.seat) === you() ? 'me' : nameOf(move.seat)}`,
            nameOf(move.seat) === you() ? 'Für mich' : `Für ${nameOf(move.seat)}`,
          )
        : t('Steal it', 'Stehlen')
    case 'oneOff':
      return card.rank === 2
        ? t('Scrap it', 'Vernichten')
        : card.rank === 9
          ? t('Send it back', 'Zurückschicken')
          : t('Cast the spell', 'Zauber wirken')
    default:
      return ''
  }
}

function Answer({
  view,
  moves,
  nameOf,
  notice,
  play,
}: Pick<BoardProps<CuttleView, CuttleAction>, 'view' | 'moves' | 'notice'> & {
  nameOf: (seat: number) => string
  play: (action: CuttleAction) => void
}) {
  const { pending } = view
  if (!pending) return null
  const hand = view.players[view.me]?.hand ?? []
  const answers = moves.flatMap((move) =>
    move.type === 'counter' && move.cardId !== null ? [{ ...move, cardId: move.cardId }] : [],
  )
  const hint =
    pending.twos.length > 0
      ? t(
          `${does(nameOf(pending.by), 'throw')} a Two against the ${nameOfCard(pending.twos.at(-2) ?? pending.card)}.`,
          `${tut(nameOf(pending.by), 'wirfst', 'wirft')} eine Zwei gegen ${nameOfCard(pending.twos.at(-2) ?? pending.card)}.`,
        )
      : t(
          `${does(nameOf(view.turn), 'cast')} the ${nameOfCard(pending.card)}. ${SPELLS()[pending.card.rank]}`,
          `${tut(nameOf(view.turn), 'wirkst', 'wirkt')} ${nameOfCard(pending.card)}. ${SPELLS()[pending.card.rank]}`,
        )
  return (
    <ActionPanel hint={notice ?? hint}>
      <Button variant="quiet" onClick={() => play({ type: 'counter', cardId: null })}>
        {answers.length === 0
          ? t('You cannot stop it', 'Du kannst es nicht stoppen')
          : t('Let it happen', 'Zulassen')}
      </Button>
      {answers.map((move) => (
        <Button key={move.cardId} variant="glow" data-spot="counter" onClick={() => play(move)}>
          {view.step === 'nine'
            ? t('Send it back with the', 'Zurück mit')
            : t('Stop it with the', 'Stoppen mit')}{' '}
          {nameOfCard(hand.find((card) => card.id === move.cardId) ?? pending.card)}
        </Button>
      ))}
    </ActionPanel>
  )
}

/** The cards that one player has on the table, with points, goal and hand. */
function Realm({
  view,
  seat,
  name,
  online,
  active,
  aims,
  aim,
  onAim,
}: {
  view: CuttleView
  seat: number
  name: string
  online: boolean
  active: boolean
  aims: ReadonlySet<string>
  aim: string | null
  onAim: (id: string) => void
}) {
  const player = view.players[seat]!
  const seatId = `seat-${seat}`
  const goal = goalFor(player, view.seats)
  const points = pointsOf(player)
  const foe = areFoes(view.seats, view.me, seat)
  const isShown = ({ id }: Card) =>
    view.turn === view.me && view.shown.some((card) => card.id === id)
  const open = seat !== view.me && player.hand
  /** Two enemies share the width. */
  const small = foe && view.seats > 2
  const cards = [...player.points, ...player.royals]
  return (
    <section aria-label={name} className="flex min-h-0 flex-1 flex-col">
      <button
        type="button"
        data-pile={seatId}
        data-holds={seat === view.me || player.hand ? undefined : player.handCount}
        // What a Three brings back was never in the deck.
        data-draws={
          view.events.some(({ type, seat: who }) => type === 'recover' && who === seat)
            ? 'discard'
            : undefined
        }
        data-voice={name}
        disabled={!aims.has(seatId)}
        aria-pressed={aim === seatId}
        onClick={() => onAim(seatId)}
        className={cn(
          'flex shrink-0 items-center gap-2 rounded-sm px-2 py-1 text-left text-base leading-5',
          active ? 'bg-paper text-ink' : foe ? 'bg-panel' : 'bg-mid',
          aims.has(seatId) && 'animate-beckon outline-3 outline-danger',
          aim === seatId && 'outline-4 outline-light',
        )}
      >
        <strong className="min-w-0 truncate">{name}</strong>
        {!online && <span>Offline</span>}
        {player.royals.some((place) => place.card.rank === 8) && (
          <Glasses className="size-5" aria-label={t('wears glasses', 'trägt eine Brille')} />
        )}
        <span className="ml-auto flex shrink-0 items-center gap-2">
          {seat !== view.me && (
            <span>
              {player.handCount}{' '}
              {small ? (
                <Layers className="inline size-4" aria-label={t('in hand', 'auf der Hand')} />
              ) : (
                t('in hand', 'auf der Hand')
              )}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Trophy className="size-4" aria-hidden="true" />
            <strong className="text-lg lining-nums">{points}</strong>
            {small ? '/' : t(' of ', ' von ')}
            {goal}
          </span>
        </span>
      </button>
      <div className="flex min-h-0 flex-1 gap-1.5 py-1.5">
        {cards.length === 0 && !open && (
          <p className="self-center text-base text-paper-dim">
            {small
              ? t('Nothing yet', 'Noch nichts')
              : t('Nothing on the table yet', 'Noch nichts auf dem Tisch')}
          </p>
        )}
        {cards.map((place) => (
          <Place
            key={place.card.id}
            place={place}
            guarded={isGuarded(player, place)}
            lit={aims.has(topOf(place).id)}
            aimed={aim === topOf(place).id}
            from={`seat-${place.thieves.at(-1)?.seat ?? place.owner}`}
            onAim={() => onAim(topOf(place).id)}
          />
        ))}
        {open && (
          <ul
            aria-label={t(`${name} holds`, `${name}: Handkarten`)}
            className="ml-auto flex min-w-0 pl-3"
          >
            {sorted(player.hand ?? []).map((card) => (
              <li
                key={card.id}
                aria-label={nameOfCard(card)}
                className="aspect-[5/7] h-full max-h-14 min-w-3 shrink self-end last:shrink-0"
              >
                <span
                  // Cards that a Four has turned up already lie below.
                  data-card={isShown(card) ? undefined : card.id}
                  style={isShown(card) ? undefined : travels(card.id)}
                  className="block aspect-[5/7] h-full"
                >
                  <CardFace card={card} game="cuttle" />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function Place({
  place,
  guarded,
  lit,
  aimed,
  from,
  onAim,
}: {
  place: CuttlePlace
  guarded: boolean
  lit: boolean
  aimed: boolean
  from: string
  onAim: () => void
}) {
  const thief = place.thieves.at(-1)
  return (
    <button
      type="button"
      disabled={!lit}
      aria-pressed={aimed}
      aria-label={`${nameOfCard(place.card)}${
        thief
          ? t(
              `, stolen by a ${rankName(thief.card.rank)}`,
              `, gestohlen von: ${rankName(thief.card.rank)}`,
            )
          : ''
      }${guarded ? t(', protected', ', geschützt') : ''}`}
      onClick={onAim}
      className={cn(
        'relative aspect-[5/7] h-full max-h-28 min-w-8 shrink rounded-card',
        lit && 'animate-beckon text-danger outline-3 outline-danger',
        aimed && 'outline-4 outline-light',
      )}
    >
      <span
        data-card={place.card.id}
        data-from={from}
        // Only a Nine lifts a card from the table without scrapping it. It goes onto the deck.
        data-to=""
        style={travels(place.card.id, 'monster')}
        className="block size-full"
      >
        <CardFace
          card={place.card}
          game="cuttle"
          className={cn(place.card.rank > 10 && 'outline-2 outline-light/60')}
        />
      </span>
      {thief && (
        <span
          data-card={thief.card.id}
          data-from={from}
          data-to=""
          style={travels(thief.card.id, 'monster')}
          className="absolute top-1/2 left-1/3 aspect-[5/7] h-3/5"
        >
          <CardFace card={thief.card} game="cuttle" className="shadow-lift" />
        </span>
      )}
      {guarded && (
        <Lock
          aria-hidden="true"
          className="absolute right-0.5 bottom-0.5 size-4.5 rounded-full bg-ground/85 p-0.5 text-light"
        />
      )}
    </button>
  )
}

/** Deck and scrap pile, and between them the spell that everybody may still answer. */
function Middle({ view, nameOf }: { view: CuttleView; nameOf: (seat: number) => string }) {
  const { pending, scrap } = view
  const played = pending ? [pending.card, ...pending.twos] : []
  // A spell that still asks for a choice is scrapped already, but it lies in the middle.
  const top = scrap.findLast((card) => !played.some(({ id }) => id === card.id))
  return (
    <div className="flex h-18 shrink-0 items-center gap-3 px-3 text-base leading-tight short:h-14">
      <Pile game="cuttle" empty={view.deckCount === 0} className="h-14 w-10 short:h-11 short:w-8" />
      <span>
        {t(
          <>
            <strong className="block lining-nums">{view.deckCount}</strong> left
          </>,
          <>
            noch <strong className="block lining-nums">{view.deckCount}</strong>
          </>,
        )}
      </span>
      <div className="flex h-full flex-1 items-center justify-center">
        {pending &&
          played.map((card, i) => (
            <span
              key={card.id}
              data-card={card.id}
              data-from={`seat-${i === 0 ? view.turn : pending.by}`}
              // With a Nine, a partner sends it back to the hand.
              data-to={`seat-${view.turn}`}
              style={{ ...travels(card.id, 'played'), rotate: `${i * 9 - 4}deg` }}
              className={cn(
                'aspect-[5/7] h-full rounded-card shadow-lift outline-3 outline-light',
                i > 0 && '-ml-6',
              )}
            >
              <CardFace card={card} game="cuttle" />
            </span>
          ))}
        {pending && (
          <span className="sr-only">
            {t(
              `${does(nameOf(view.turn), 'play')} it`,
              `${tut(nameOf(view.turn), 'spielst', 'spielt')} das`,
            )}
          </span>
        )}
      </div>
      <Drawer>
        <DrawerTrigger className="h-full text-right">
          <span className="underline decoration-paper/50 underline-offset-3">
            <strong className="block lining-nums">{scrap.length}</strong>{' '}
            {t('scrapped', 'abgelegt')}
          </span>
        </DrawerTrigger>
        <DrawerContent
          title={t('The scrap pile', 'Der Ablagestapel')}
          description={t(
            'A Three brings one of these cards back, but never another Three.',
            'Eine Drei holt eine dieser Karten zurück, aber nie eine andere Drei.',
          )}
          footer={<BackToTable />}
        >
          <ul className="mt-3 grid grid-cols-6 gap-2">
            {sorted(scrap).map((card) => (
              <li key={card.id} aria-label={nameOfCard(card)} className="aspect-[5/7]">
                <CardFace card={card} game="cuttle" />
              </li>
            ))}
          </ul>
        </DrawerContent>
      </Drawer>
      <span
        data-pile="discard"
        data-cards={listOf(scrap)}
        className="h-14 w-10 shrink-0 rounded-card bg-black/25 short:h-11 short:w-8"
      >
        {top && (
          <span
            key={top.id}
            data-to={`seat-${view.turn}`}
            // Whoever plays a Three sees the whole pile spread out below, with this card in it.
            style={
              view.step === 'three' && view.turn === view.me ? undefined : travels(top.id, 'still')
            }
            className="block size-full"
          >
            <CardFace card={top} game="cuttle" />
          </span>
        )}
      </span>
    </div>
  )
}

/** The last things that happened, in one line. */
export function newsOf(
  view: CuttleView,
  nameOf: (seat: number) => string,
  before?: CuttleView | null,
) {
  const line = view.events.map((event) => sentence(event, nameOf)).join(' ')
  if (line) return line
  // Whoever lets a card pass leaves no news.
  const card = before?.pending?.card
  if (before && card) {
    const who = nameOf(deciderOf(before))
    return before.step === 'reveal'
      ? t(`${does(who, 'show')} the hand.`, `${tut(who, 'zeigst', 'zeigt')} die Handkarten.`)
      : view.pending
        ? t(
            `${does(who, 'let')} the ${nameOfCard(card)} pass.`,
            `${tut(who, 'lässt', 'lässt')} ${nameOfCard(card)} zu.`,
          )
        : t(`The ${nameOfCard(card)} stays.`, `${nameOfCard(card)} bleibt liegen.`)
  }
  if (view.phase === 'over')
    return view.winner === null
      ? t('Nobody reaches the goal.', 'Niemand erreicht das Ziel.')
      : t(
          `${does(nameOf(view.winner), 'reach')} the goal.`,
          `${tut(nameOf(view.winner), 'erreichst', 'erreicht')} das Ziel.`,
        )
  const decider = deciderOf(view)
  if (decider === view.me && view.step === 'main')
    return t('Your turn. Choose a card, or draw.', 'Du bist dran. Wähle eine Karte, oder zieh.')
  // Showing cards or letting a spell pass leaves no news.
  const begun =
    view.pending !== null ||
    view.scrap.length > 0 ||
    view.players.some(({ points, royals }) => points.length + royals.length > 0)
  return begun
    ? t(
        `${nameOf(decider)} ${decider === view.me ? 'are' : 'is'} to move.`,
        `${tut(nameOf(decider), 'bist', 'ist')} dran.`,
      )
    : t('The duel begins.', 'Das Duell beginnt.')
}
/** What the card of somebody else does, while it lies large in the middle. */
export function captionOf(
  after: unknown,
  nameOf: (seat: number) => string,
): [title: string, detail?: string] {
  const event = cuttleViewSchema.safeParse(after).data?.events[0]
  return [event ? sentence(event, nameOf) : '']
}
function sentence({ type, seat, card, target }: CuttleEvent, nameOf: (seat: number) => string) {
  const who = nameOf(seat)
  const [a, b] = [card && nameOfCard(card), target && nameOfCard(target)]
  switch (type) {
    case 'draw':
      return t(`${does(who, 'draw')} a card.`, `${tut(who, 'ziehst', 'zieht')} eine Karte.`)
    case 'pass':
      return t(`${does(who, 'pass')}.`, `${tut(who, 'passt', 'passt')}.`)
    case 'points':
      return t(
        `${does(who, 'play')} the ${a} for points.`,
        `${tut(who, 'spielst', 'spielt')} ${a} für Punkte.`,
      )
    case 'scuttle':
      return t(
        `${does(who, 'scuttle')} the ${b} with the ${a}.`,
        `${tut(who, 'versenkst', 'versenkt')} ${b} mit ${a}.`,
      )
    case 'royal':
      return t(`${does(who, 'play')} the ${a}.`, `${tut(who, 'spielst', 'spielt')} ${a}.`)
    case 'steal':
      return t(`${does(who, 'steal')} the ${b}.`, `${tut(who, 'stiehlst', 'stiehlt')} ${b}.`)
    case 'oneOff':
      return t(
        `${does(who, 'cast')} the ${a}${b ? ` at the ${b}` : ''}.`,
        `${tut(who, 'wirkst', 'wirkt')} ${a}${b ? ` auf ${b}` : ''}.`,
      )
    case 'counter':
      return t(
        `${does(who, 'stop')} the ${b} with a Two.`,
        `${tut(who, 'stoppst', 'stoppt')} ${b} mit einer Zwei.`,
      )
    case 'returned':
      return t(
        `${does(who, 'send')} the ${b} back.`,
        `${tut(who, 'schickst', 'schickt')} ${b} zurück.`,
      )
    case 'resolved':
      return t(`The ${a} works.`, `${a} wirkt.`)
    case 'fizzled':
      return t(`The ${a} is stopped.`, `${a} ist gestoppt.`)
    case 'discard':
      return t(`${does(who, 'discard')} the ${a}.`, `${tut(who, 'wirfst', 'wirft')} ${a} ab.`)
    case 'recover':
      return t(`${does(who, 'take')} the ${a} back.`, `${tut(who, 'holst', 'holt')} ${a} zurück.`)
  }
}
