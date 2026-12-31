import { cn } from 'cn'
import { Glasses, Layers, Lock, Trophy } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Pile } from '#/components/deck'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, type Card } from '#/games/cards'
import {
  areFoes,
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
import { travels } from '#/lib/motion'

import { does, namesOf, Waiting, type BoardProps } from './table-parts'

/** What each card does as a spell or as a lasting card, in a few words. */
export const SPELLS: Record<number, string> = {
  0: 'Steals a lasting card.',
  1: 'Spell: scraps all points on the table.',
  2: 'Spell: scraps one lasting card. Or stops a spell.',
  3: 'Spell: take a card from the scrap pile, but no Three.',
  4: 'Spell: see three cards of an enemy’s hand and scrap two.',
  5: 'Spell: throw one card away, draw three.',
  6: 'Spell: scraps all lasting cards.',
  7: 'Spell: play one of the next two cards.',
  8: 'Points, or glasses that show the enemy’s hand.',
  9: 'Spell: puts an enemy card back on the deck.',
  10: 'Ten points, and the best card to scuttle with.',
  11: 'Steals the points of an enemy.',
  12: 'Protects your other cards.',
  13: 'Lowers your goal.',
}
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
        aria-label={source && mine ? 'Cards to choose from' : 'Your hand'}
        className={cn('flex min-h-0 flex-col px-3 pt-2', foes.length > 1 ? 'flex-4' : 'flex-5')}
      >
        {source && mine && (
          <p className="pb-1 text-base font-bold">
            {view.step === 'three'
              ? 'The scrap pile'
              : view.step === 'four'
                ? 'Their cards'
                : 'From the deck'}
          </p>
        )}
        <div
          style={{
            gridTemplateColumns: `repeat(${Math.max(4, Math.ceil(pool.length / (pool.length > 14 ? 4 : 2)))}, minmax(0, 1fr))`,
          }}
          className="grid min-h-0 flex-1 auto-rows-fr gap-2 pt-1.5 pb-3"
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
              {ASK_VERB[view.step] ?? 'Choose'}
            </Button>
          </ActionPanel>
        ) : view.step === 'counter' || view.step === 'nine' ? (
          <Answer view={view} moves={moves} nameOf={nameOf} notice={notice} play={play} />
        ) : !card ? (
          <ActionPanel hint={notice ?? newsOf(view, nameOf)}>
            {view.step === 'seven' ? (
              <Button disabled>Choose one of the two</Button>
            ) : (
              <Button
                disabled={!moves.some((move) => move.type === 'draw')}
                onClick={() => play({ type: 'draw' })}
              >
                {view.deckCount === 0 ? 'Pass' : 'Draw a card'}
              </Button>
            )}
          </ActionPanel>
        ) : (
          <ActionPanel
            hint={
              notice ??
              (own.length === 0
                ? `${SPELLS[card.rank]} Not possible now.`
                : aims.size > 0 && !aim
                  ? `${SPELLS[card.rank]} Or tap a lit card.`
                  : SPELLS[card.rank])
            }
          >
            {options.length === 0 ? (
              <Button disabled>{aims.size > 0 ? 'Choose a target' : 'No use for it now'}</Button>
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
      900 + Math.random() * 1600,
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

const ASK_VERB: Partial<Record<CuttleView['step'], string>> = {
  three: 'Take it',
  reveal: 'Show them',
  four: 'Scrap them',
  five: 'Throw it away, draw three',
  seven: 'Scrap it',
}
function questionOf(view: CuttleView, asks: number) {
  switch (view.step) {
    case 'three':
      return 'Which card do you want back?'
    case 'reveal':
      return 'Show three of your cards. Two of them will go.'
    case 'four':
      return 'Which two cards does your enemy lose?'
    case 'five':
      return 'Which card do you throw away?'
    default:
      return `Neither can be played. Choose ${asks === 1 ? 'one' : asks} for the scrap pile.`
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
      return `${card.rank} ${card.rank === 1 ? 'point' : 'points'}`
    case 'scuttle':
      return 'Scuttle it'
    case 'royal':
      return card.rank === 8 ? 'As glasses' : card.rank === 12 ? 'Play the Queen' : 'Crown the King'
    case 'steal':
      return view.seats === 4
        ? `Give it to ${nameOf(move.seat) === 'You' ? 'me' : nameOf(move.seat)}`
        : 'Steal it'
    case 'oneOff':
      return card.rank === 2 ? 'Scrap it' : card.rank === 9 ? 'Send it back' : 'Cast the spell'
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
  const answers = moves.flatMap((move) =>
    move.type === 'counter' && move.cardId !== null ? [{ ...move, cardId: move.cardId }] : [],
  )
  const hint =
    pending.twos.length > 0
      ? `${does(nameOf(pending.by), 'throw')} a Two against the ${nameOfCard(pending.twos.at(-2) ?? pending.card)}.`
      : `${does(nameOf(view.turn), 'cast')} the ${nameOfCard(pending.card)}. ${SPELLS[pending.card.rank]}`
  return (
    <ActionPanel hint={notice ?? hint}>
      <Button variant="quiet" onClick={() => play({ type: 'counter', cardId: null })}>
        {answers.length === 0 ? 'You cannot stop it' : 'Let it happen'}
      </Button>
      {answers.map((move) => (
        <Button key={move.cardId} variant="glow" data-spot="counter" onClick={() => play(move)}>
          {view.step === 'nine' ? 'Send it back with' : 'Stop it with'} the{' '}
          {move.cardId.replace(/^(\w+)-(\d+).*$/, '$2 of $1')}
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
  const open = seat !== view.me && player.hand
  /** Two enemies share the width. */
  const small = foe && view.seats > 2
  const cards = [...player.points, ...player.royals]
  return (
    <section aria-label={name} className="flex min-h-0 flex-1 flex-col">
      <button
        type="button"
        data-pile={seatId}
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
          <Glasses className="size-5" aria-label="wears glasses" />
        )}
        <span className="ml-auto flex shrink-0 items-center gap-2">
          {seat !== view.me && (
            <span>
              {player.handCount}{' '}
              {small ? <Layers className="inline size-4" aria-label="in hand" /> : 'in hand'}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Trophy className="size-4" aria-hidden="true" />
            <strong className="text-lg lining-nums">{points}</strong>
            {small ? '/' : ' of '}
            {goal}
          </span>
        </span>
      </button>
      <div className="flex min-h-0 flex-1 gap-1.5 py-1.5">
        {cards.length === 0 && !open && (
          <p className="self-center text-base text-paper-dim">
            {small ? 'Nothing yet' : 'Nothing on the table yet'}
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
          <ul aria-label={`${name} holds`} className="ml-auto flex min-w-0 pl-3">
            {sorted(player.hand ?? []).map((card) => (
              <li
                key={card.id}
                aria-label={nameOfCard(card)}
                className="aspect-[5/7] h-full max-h-14 min-w-3 shrink self-end last:shrink-0"
              >
                <span
                  // Cards that a Four has turned up already lie below.
                  style={view.shown.length > 0 ? undefined : travels(card.id)}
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
      aria-label={`${nameOfCard(place.card)}${thief ? `, stolen by a ${thief.card.rank === 0 ? 'Joker' : 'Jack'}` : ''}${guarded ? ', protected' : ''}`}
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
        <strong className="block lining-nums">{view.deckCount}</strong> left
      </span>
      <div className="flex h-full flex-1 items-center justify-center">
        {pending &&
          played.map((card, i) => (
            <span
              key={card.id}
              data-card={card.id}
              data-from={`seat-${i === 0 ? view.turn : pending.by}`}
              style={{ ...travels(card.id, 'played'), rotate: `${i * 9 - 4}deg` }}
              className={cn(
                'aspect-[5/7] h-full rounded-card shadow-lift outline-3 outline-light',
                i > 0 && '-ml-6',
              )}
            >
              <CardFace card={card} game="cuttle" />
            </span>
          ))}
        {pending && <span className="sr-only">{nameOf(view.turn)} plays it</span>}
      </div>
      <Drawer>
        <DrawerTrigger className="h-full text-right">
          <span className="underline decoration-paper/50 underline-offset-3">
            <strong className="block lining-nums">{scrap.length}</strong> scrapped
          </span>
        </DrawerTrigger>
        <DrawerContent
          title="The scrap pile"
          description="A Three brings one of these cards back, but never another Three."
          footer={<DrawerClose render={<Button>Back to the table</Button>} />}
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
      <span className="h-14 w-10 shrink-0 rounded-card bg-black/25 short:h-11 short:w-8">
        {top && (
          <span
            key={top.id}
            // A Three spreads the whole pile out below, with this card in it.
            style={view.step === 'three' ? undefined : travels(top.id)}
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
export function newsOf(view: CuttleView, nameOf: (seat: number) => string) {
  const line = view.events.map((event) => sentence(event, nameOf)).join(' ')
  return line || (view.turn === view.me ? 'Your turn. Choose a card, or draw.' : 'The duel begins.')
}
function sentence({ type, seat, card, target }: CuttleEvent, nameOf: (seat: number) => string) {
  const who = nameOf(seat)
  const [a, b] = [card && nameOfCard(card), target && nameOfCard(target)]
  switch (type) {
    case 'draw':
      return `${does(who, 'draw')} a card.`
    case 'pass':
      return `${does(who, 'pass')}.`
    case 'points':
      return `${does(who, 'play')} the ${a} for points.`
    case 'scuttle':
      return `${does(who, 'scuttle')} the ${b} with the ${a}.`
    case 'royal':
      return `${does(who, 'play')} the ${a}.`
    case 'steal':
      return `${does(who, 'steal')} the ${b}.`
    case 'oneOff':
      return `${does(who, 'cast')} the ${a}${b ? ` at the ${b}` : ''}.`
    case 'counter':
      return `${does(who, 'stop')} the ${b} with a Two.`
    case 'returned':
      return `${does(who, 'send')} the ${b} back.`
    case 'resolved':
      return `The ${a} works.`
    case 'fizzled':
      return `The ${a} is stopped.`
  }
}
