import { cn } from 'cn'
import { Glasses, Layers, Lock, Trophy } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { SeatGlow, useChange } from '#/components/change'
import { Pile } from '#/components/deck'
import { ActionPanel, BackToTable } from '#/components/game-frame'
import { SuitShape } from '#/components/suit-shape'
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
import { spoken, t } from '#/lib/language'
import { useMat, type Mat } from '#/lib/mat'
import { listOf, travels } from '#/lib/motion'
import { useQuietPass } from '#/lib/use-quiet-pass'

import { Field } from './mat-parts'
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
  11: t('Steals an opposing point card.', 'Stiehlt eine gegnerische Punktekarte.'),
  12: t('Protects your other cards.', 'Schützt deine anderen Karten.'),
  13: t('Lowers your goal.', 'Senkt dein Ziel.'),
}))
/** What a lasting card of an opponent does for them, while a Nine may still answer it. */
export const helps = (rank: number, name: string) =>
  rank === 8
    ? t(`Lets ${name} see your team’s hands.`, `${name} sieht damit eure Hände.`)
    : rank === 12
      ? t(`Protects ${name}’s other cards.`, `Schützt die anderen Karten von ${name}.`)
      : t(`Lowers ${name}’s goal.`, `Senkt das Ziel von ${name}.`)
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
  const mat = useMat()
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
  /** The aimed place, when a thief lies there. */
  const stolen = view.players
    .flatMap(({ points, royals }) => [...points, ...royals])
    .find(
      (place) => place.thieves.length > 0 && [place.card.id, topOf(place).id].includes(aim ?? ''),
    )
  const options = own.filter((move) =>
    // Scuttling takes the stolen card itself, so it belongs there and not to the thief alone.
    move.type === 'scuttle' && stolen && aims.has(stolen.card.id)
      ? move.targetId === topOf(stolen).id && aim === stolen.card.id
      : targetOf(move) === aim,
  )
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
  const [only] = moves
  // Without a Two or a Nine there is nothing to decide.
  useQuietPass(mine && moves.length === 1 && only?.type === 'counter' ? () => play(only) : null)

  const realm = (seat: number) => (
    <Realm
      key={seat}
      mat={mat}
      view={view}
      seat={seat}
      name={nameOf(seat)}
      online={seats[seat]?.online ?? true}
      active={
        result
          ? view.winner !== null && !areFoes(view.seats, view.winner, seat)
          : (view.step === 'counter' || view.step === 'nine'
              ? view.pending?.asked[0]
              : view.turn) === seat
      }
      aims={aims}
      aim={aim}
      onAim={(id) => setTarget(id === aim ? null : id)}
    />
  )
  const middle = (
    <Middle
      mat={mat}
      view={view}
      nameOf={nameOf}
      // Everybody sees what a Seven or a Four turns up, not only whoever chooses from it.
      shown={
        source && mine ? [] : view.shown.filter((c) => !me.hand?.some(({ id }) => id === c.id))
      }
    />
  )
  return (
    <>
      {mat ? (
        // Your side lies below and the other side above, also in teams.
        <div
          className={cn(
            'grid min-h-0 flex-1 gap-3 px-3',
            mat === 'wide'
              ? 'grid-cols-[minmax(0,1fr)_20rem] grid-rows-2'
              : 'grid-rows-[minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,1fr)]',
          )}
        >
          <div className={cn('grid min-h-0 gap-3', foes.length > 1 && 'grid-cols-2')}>
            {foes.map(realm)}
          </div>
          {middle}
          <div className={cn('grid min-h-0 gap-3', partner !== null && 'grid-cols-2')}>
            {partner !== null && realm(partner)}
            {realm(view.me)}
          </div>
        </div>
      ) : (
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
          {middle}
          <div className="flex min-h-0 flex-3 flex-col px-3">{realm(view.me)}</div>
        </>
      )}

      <section
        aria-label={
          source && mine
            ? t('Cards to choose from', 'Karten zur Auswahl')
            : t('Your hand', 'Deine Hand')
        }
        className={cn(
          'flex min-h-0 flex-col px-3 pt-2 short:pt-1',
          foes.length > 1 ? 'flex-4' : 'flex-5 wide:flex-4',
          source && mine && 'short:flex-6',
          'mat:h-[min(14rem,27dvh)] mat:flex-none mat:tall:h-[min(14rem,23dvh)]',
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
            gridTemplateColumns: `repeat(${Math.max(4, Math.ceil(pool.length / (pool.length > 14 && !mat ? 4 : 2)))}, minmax(0, 1fr))`,
          }}
          className={cn(
            'grid min-h-0 flex-1 auto-rows-fr gap-2 pt-1.5 pb-3 [--fit:7rem] short:gap-1.5 short:pb-2',
            pool.length === 5 && 'short:grid-cols-5!',
            pool.length === 6 && 'short:grid-cols-6!',
            // The scrap pile is too large for one row.
            !(mine && view.step === 'three') && 'card-row mat-row mat:[--fit:8rem]',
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
              (stolen && (card.rank === 2 || card.rank === 9)
                ? !options.some((move) => move.type === 'oneOff')
                  ? t(
                      `Scuttling scraps the ${nameOfCard(stolen.card)} with everything on it.`,
                      `Versenken vernichtet ${nameOfCard(stolen.card)} mit allem, was darauf liegt.`,
                    )
                  : aim === stolen.card.id
                    ? t(
                        `The ${nameOfCard(stolen.card)} goes, with everything that lies on it.`,
                        `${nameOfCard(stolen.card)} kommt weg, mit allem, was darauf liegt.`,
                      )
                    : (stolen.thieves.length > 1
                        ? t(
                            'Only the top thief goes. The card moves one step back.',
                            'Nur der oberste Dieb geht. Die Karte wandert einen Schritt zurück.',
                          )
                        : t(
                            `Only the thief goes. The ${nameOfCard(stolen.card)} is set free.`,
                            `Nur der Dieb kommt weg. ${nameOfCard(stolen.card)} wird wieder frei.`,
                          )) +
                      (options.some((move) => move.type === 'scuttle')
                        ? t(
                            ' Scuttling scraps everything here.',
                            ' Versenken vernichtet alles hier.',
                          )
                        : '')
                : aims.size > 0 && !aim && options.length > 0
                  ? t(
                      `${SPELLS()[card.rank]} Or tap a lit target.`,
                      `${SPELLS()[card.rank]} Oder tippe auf ein helles Ziel.`,
                    )
                  : SPELLS()[card.rank])
            }
          >
            {options.length === 0 ? (
              <Button disabled>
                {aims.size > 0
                  ? t('Tap a lit target', 'Tippe auf ein helles Ziel')
                  : t('Can’t play this card now', 'Jetzt nicht spielbar')}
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
      return t('Which two cards do you scrap?', 'Welche zwei Karten vernichtest du?')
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
    move.type === 'counter' && move.cardId !== null ? [{ move, cardId: move.cardId }] : [],
  )
  const place = view.players
    .flatMap(({ points, royals }) => [...points, ...royals])
    .find(({ card, thieves }) =>
      [card, ...thieves.map((thief) => thief.card)].some(({ id }) => id === pending.targetId),
    )
  const to = nameOf(pending.seat)
  const effect =
    view.step === 'nine' && place
      ? t(
          `It steals the ${nameOfCard(place.card)} for ${to === you() ? 'you' : to}.`,
          `Damit geht ${nameOfCard(place.card)} an ${to === you() ? 'dich' : to}.`,
        )
      : view.step === 'nine'
        ? helps(pending.card.rank, nameOf(view.turn))
        : SPELLS()[pending.card.rank]
  /** What the spell is aimed at, because that decides whether it is worth an answer. */
  const aim =
    view.step === 'nine'
      ? ''
      : place
        ? place.thieves.length === 0
          ? t(` at the ${nameOfCard(place.card)}`, ` auf ${nameOfCard(place.card)}`)
          : place.card.id === pending.targetId
            ? t(
                ` at the stolen ${nameOfCard(place.card)} and all that lies on it`,
                ` auf ${nameOfCard(place.card)} mit allem, was darauf liegt`,
              )
            : t(
                ` at the thief on the ${nameOfCard(place.card)}`,
                ` auf den Dieb auf ${nameOfCard(place.card)}`,
              )
        : pending.card.rank === 4 && view.seats > 2
          ? t(` at ${to === you() ? 'you' : to}`, ` gegen ${to === you() ? 'dich' : to}`)
          : ''
  const hint =
    pending.twos.length > 0
      ? t(
          `${does(nameOf(pending.by), 'throw')} a Two against the ${nameOfCard(pending.twos.at(-2) ?? pending.card)}.`,
          `${tut(nameOf(pending.by), 'wirfst', 'wirft')} eine Zwei gegen ${nameOfCard(pending.twos.at(-2) ?? pending.card)}.`,
        )
      : t(
          `${does(nameOf(view.turn), view.step === 'nine' ? 'play' : 'cast')} the ${nameOfCard(pending.card)}${aim}. ${effect}`,
          `${tut(nameOf(view.turn), view.step === 'nine' ? 'spielst' : 'wirkst', view.step === 'nine' ? 'spielt' : 'wirkt')} ${nameOfCard(pending.card)}${aim}. ${effect}`,
        )
  return (
    <ActionPanel hint={notice ?? hint}>
      <div className={cn('flex gap-3', answers.length > 2 && 'flex-wrap gap-1')}>
        <Button
          size="small"
          className="flex-1"
          variant="quiet"
          onClick={() => play({ type: 'counter', cardId: null })}
        >
          <span className={cn(answers.length === 4 && 'text-sm')}>
            {answers.length === 0
              ? t('You cannot stop it', 'Du kannst es nicht stoppen')
              : t('Allow', 'Zulassen')}
          </span>
        </Button>
        {answers.map(({ move, cardId }) => {
          const card = hand.find((c) => c.id === cardId) ?? pending.card
          const nine = view.step === 'nine'
          return (
            <Button
              key={cardId}
              size="small"
              className="flex-1"
              variant="glow"
              data-spot="counter"
              aria-label={
                nine
                  ? t(`Send back with the ${nameOfCard(card)}`, `Zurück mit ${nameOfCard(card)}`)
                  : t(`Stop with the ${nameOfCard(card)}`, `Stoppen mit ${nameOfCard(card)}`)
              }
              onClick={() => play(move)}
            >
              <span
                className={cn(
                  'flex flex-wrap items-center justify-center gap-x-1 leading-none',
                  answers.length === 4 && 'text-sm',
                )}
              >
                {nine ? t('Return', 'Zurück') : t('Stop', 'Stopp')}
                <span className="inline-flex items-center gap-0.5">
                  {card.rank}
                  {card.suit && <SuitShape suit={card.suit} className="size-4" />}
                </span>
              </span>
            </Button>
          )
        })}
      </div>
    </ActionPanel>
  )
}

/** The cards that one player has on the table, with points, goal and hand. */
function Realm({
  mat,
  view,
  seat,
  name,
  online,
  active,
  aims,
  aim,
  onAim,
}: {
  mat: Mat | null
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
  const change = useChange(points)
  const foe = areFoes(view.seats, view.me, seat)
  /** It lies in the middle or below for the moment. */
  const isShown = ({ id }: Card) => view.shown.some((card) => card.id === id)
  const open = seat !== view.me && player.hand
  /** Two enemies share the width. */
  const small = foe && view.seats > 2
  const shares = small || view.seats === 4
  const cards = [...player.points, ...player.royals]
  const placed = (place: CuttlePlace) => (
    <Place
      key={place.card.id}
      place={place}
      guarded={isGuarded(player, place)}
      aims={aims}
      aim={aim}
      from={`seat-${place.thieves.at(-1)?.seat ?? place.owner}`}
      onAim={onAim}
    />
  )
  const hand = open && (
    <ul
      aria-label={t(`${name} holds`, `${name}: Handkarten`)}
      style={{
        '--each': fitting(player.handCount, '5.5rem'),
      }}
      className={cn(
        'ml-auto flex min-w-0 pl-3 mat:ml-0 mat:min-h-0 mat:flex-1 mat:pl-0',
        // Every suit stays in sight, in two rows or, where more of you share the mat, as flat cards.
        view.seats === 2
          ? 'mat:@container-size mat:flex-wrap mat:content-start mat:gap-1'
          : 'mat:grid mat:auto-rows-[minmax(1.25rem,1.75rem)] mat:grid-cols-[repeat(auto-fill,minmax(2rem,1fr))] mat:overflow-y-auto mat:[scrollbar-width:none] mat:gap-1',
      )}
    >
      {sorted(player.hand ?? []).map((card) => (
        <li
          key={card.id}
          aria-label={nameOfCard(card)}
          className={cn(
            'aspect-[5/7] h-full max-h-14 min-w-3 shrink self-end last:shrink-0 mat:max-h-32',
            view.seats === 2
              ? 'mat:h-auto mat:max-h-none mat:w-(--each) mat:shrink-0'
              : 'mat:aspect-auto mat:min-w-0 mat:self-stretch',
          )}
        >
          <span
            // Cards that a Four has turned up already lie below.
            data-card={isShown(card) ? undefined : card.id}
            style={isShown(card) ? undefined : travels(card.id)}
            className={cn('block aspect-[5/7] h-full', view.seats > 2 && 'mat:aspect-auto')}
          >
            <CardFace card={card} game="cuttle" />
          </span>
        </li>
      ))}
    </ul>
  )
  return (
    <section aria-label={name} className="flex min-h-0 min-w-0 flex-1 flex-col mat:gap-2">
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
          'relative flex shrink-0 items-center gap-2 rounded-sm px-2 py-1 text-left text-base leading-5 mat:px-3 mat:py-1.5 mat:text-lg',
          active ? 'bg-paper text-ink' : foe ? 'bg-panel' : 'bg-mid',
          aims.has(seatId) && 'min-h-[44px] animate-beckon outline-3 outline-danger',
          aim === seatId && 'outline-4 outline-light',
        )}
      >
        {change.by < 0 && <SeatGlow key={change.times} />}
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
      {mat ? (
        <div
          style={
            open
              ? {
                  // With many points that place gets wider, as far as the names of the others stay whole.
                  gridTemplateColumns: `minmax(0,${Math.max(1, player.points.length / 2.5)}fr) minmax(${view.seats > 2 ? 5.75 : 11}rem,1fr) minmax(0,${shares ? 1.5 : 1}fr)`,
                }
              : undefined
          }
          className="grid min-h-0 flex-1 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2"
        >
          <Field title={t('Points', 'Punkte')}>
            <PlacesRow places={player.points}>{player.points.map(placed)}</PlacesRow>
          </Field>
          <Field
            title={
              view.seats > 2 ? t('Lasting', 'Bleibend') : t('Lasting cards', 'Bleibende Karten')
            }
          >
            <PlacesRow places={player.royals}>{player.royals.map(placed)}</PlacesRow>
          </Field>
          {open && (
            <Field title={view.seats > 2 ? t('Hand', 'Hand') : t('Open hand', 'Offene Hand')}>
              {hand}
            </Field>
          )}
        </div>
      ) : (
        <div
          className={cn(
            'flex min-h-0 flex-1 gap-1.5 py-1.5',
            // With many targets the row moves sideways instead of reaching into the next one.
            cards.length + cards.filter(({ thieves }) => thieves.length > 0).length >
              (small ? 2 : 6) && '-mx-1 overflow-x-auto px-1',
          )}
        >
          {cards.length === 0 && !open && (
            <p className="self-center text-base text-paper-dim">
              {small
                ? t('Nothing yet', 'Noch nichts')
                : t('Nothing on the table yet', 'Noch nichts auf dem Tisch')}
            </p>
          )}
          {cards.map(placed)}
          {hand}
        </div>
      )}
    </section>
  )
}

const widest = (count: number, rows: number) => {
  const across = Math.max(1, Math.ceil(count / rows))
  return `min((100cqh - ${rows - 1} * 0.25rem) / ${rows} * 5 / 7, (100cqw - ${across - 1} * 0.25rem - 1px) / ${across})`
}

/** The widest card of which so many fit, in one row or in two. */
const fitting = (count: number, most: string) =>
  `min(${most}, max(${widest(count, 1)}, ${widest(count, 2)}))`

/** Places side by side on the play mat. */
const PlacesRow = ({
  places,
  children,
}: {
  places: readonly CuttlePlace[]
  children: ReactNode
}) => (
  <div
    style={{ '--each': fitting(places.length, '8.5rem') }}
    className={cn(
      '@container-size -m-1 flex min-h-0 flex-1 flex-wrap content-start gap-1 overflow-y-auto p-1 [scrollbar-width:none]',
      // A thief sticks out below.
      places.some(({ thieves }) => thieves.length > 0) && 'pb-3',
    )}
  >
    {children}
  </div>
)

function Place({
  place,
  guarded,
  aims,
  aim,
  from,
  onAim,
}: {
  place: CuttlePlace
  guarded: boolean
  aims: ReadonlySet<string>
  aim: string | null
  from: string
  onAim: (id: string) => void
}) {
  const thief = place.thieves.at(-1)
  const top = topOf(place).id
  /** Some cards can aim at the thief alone, or at the stolen card with all that lies on it. */
  const both = thief && aims.has(top) && aims.has(place.card.id)
  const target = aims.has(place.card.id) ? place.card.id : top
  const look = (id: string) =>
    cn(
      aims.has(id) &&
        'min-h-[44px] min-w-[44px] animate-beckon text-danger outline-3 outline-danger',
      // On the mat every target stays in sight instead of growing out of its place.
      !both && 'mat:min-h-0 mat:min-w-0',
      aim === id && 'outline-4 outline-light',
    )
  const count = place.thieves.length
  const thiefCard = thief && (
    <span className="relative block size-full">
      <span
        data-card={thief.card.id}
        data-from={from}
        data-to=""
        style={travels(thief.card.id, 'monster')}
        className="block size-full"
      >
        <CardFace card={thief.card} game="cuttle" className="shadow-lift" />
      </span>
      {count > 1 && (
        // Only the top one is seen, but each of them has to go before the card is free.
        <span
          aria-hidden="true"
          className="absolute bottom-0.5 left-0.5 after-deal rounded-full bg-light px-1 text-xs leading-4 font-extrabold text-ink lining-nums"
        >
          {count}×
        </span>
      )}
    </span>
  )
  const corner = 'absolute top-1/2 left-1/3 aspect-[5/7] h-3/5 rounded-card'
  return (
    <span
      className={cn(
        'relative h-full max-h-28 shrink mat:h-[calc(var(--each)*1.4)] mat:max-h-full mat:shrink-0',
        both ? 'flex min-w-[92px] items-end gap-1' : 'block aspect-[5/7] min-w-8',
        !both && aims.has(target) && 'min-w-[44px] mat:min-w-8',
      )}
    >
      <button
        type="button"
        disabled={!aims.has(target)}
        aria-pressed={aim === target}
        aria-label={`${nameOfCard(place.card)}${
          thief
            ? t(
                `, stolen by a ${rankName(thief.card.rank)}${count > 1 ? `, ${count} thieves on it` : ''}`,
                `, gestohlen von: ${rankName(thief.card.rank)}${count > 1 ? `, ${count} Diebe darauf` : ''}`,
              )
            : ''
        }${guarded ? t(', protected', ', geschützt') : ''}`}
        onClick={() => onAim(target)}
        className={cn(
          'relative block h-full rounded-card',
          both ? 'aspect-[5/7]' : 'w-full',
          look(target),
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
        {thief && !both && <span className={corner}>{thiefCard}</span>}
        {guarded && (
          <Lock
            aria-hidden="true"
            className="absolute right-0.5 bottom-0.5 size-4.5 rounded-full bg-ground/85 p-0.5 text-light"
          />
        )}
      </button>
      {both && (
        <button
          type="button"
          aria-pressed={aim === top}
          aria-label={t(
            `Only the ${rankName(thief.card.rank)} on top`,
            `Nur: ${rankName(thief.card.rank)}, obenauf`,
          )}
          onClick={() => onAim(top)}
          className={cn('aspect-[5/7] h-3/5 rounded-card', look(top))}
        >
          {thiefCard}
        </button>
      )}
    </span>
  )
}

/** Deck and scrap pile, and between them the spell that everybody may still answer. */
function Middle({
  mat,
  view,
  nameOf,
  shown,
}: {
  mat: Mat | null
  view: CuttleView
  nameOf: (seat: number) => string
  shown: readonly Card[]
}) {
  const { pending, scrap } = view
  const played = pending ? [pending.card, ...pending.twos] : []
  // A spell that still asks for a choice is scrapped already, but it lies in the middle.
  const top = scrap.findLast((card) => !played.some(({ id }) => id === card.id))
  const cards = (
    <>
      {shown.map((card, i) => (
        <span
          key={card.id}
          role="img"
          aria-label={nameOfCard(card)}
          data-card={card.id}
          data-from={view.step === 'four' ? `seat-${pending?.seat ?? view.turn}` : ''}
          data-to={view.step === 'four' ? `seat-${pending?.seat ?? view.turn}` : ''}
          style={travels(card.id, 'played')}
          className={cn(
            'aspect-[5/7] h-full rounded-card shadow-lift',
            // Three of them overlap, so they fit beside both piles.
            i > 0 && (shown.length > 2 ? '-ml-4' : 'ml-1'),
          )}
        >
          <CardFace card={card} game="cuttle" />
        </span>
      ))}
      {pending &&
        shown.length === 0 &&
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
    </>
  )
  const all = (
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
  )
  const topCard = top && (
    <span
      key={top.id}
      data-to={`seat-${view.turn}`}
      // Whoever plays a Three sees the whole pile spread out below, with this card in it.
      style={view.step === 'three' && view.turn === view.me ? undefined : travels(top.id, 'still')}
      className="block size-full"
    >
      <CardFace card={top} game="cuttle" />
    </span>
  )
  if (mat) {
    const space = 'relative mx-auto block aspect-[5/7] min-h-0 max-w-full flex-1'
    return (
      <div
        className={cn(
          'grid min-h-0 gap-3',
          mat === 'wide'
            ? 'col-start-2 row-span-2 row-start-1 grid-cols-2 grid-rows-[minmax(0,1fr)_minmax(0,13.5rem)]'
            : 'grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]',
        )}
      >
        <Field
          title={t('In play', 'Gespielt')}
          className={mat === 'wide' ? 'col-span-2' : 'col-start-2 row-start-1'}
        >
          <div className="flex min-h-0 flex-1 items-center justify-center px-2 py-1 *:max-h-52">
            {cards}
          </div>
        </Field>
        <Field
          title={t('Deck', 'Deck')}
          className={mat === 'wide' ? undefined : 'col-start-1 row-start-1'}
        >
          <span className={space}>
            <Pile game="cuttle" empty={view.deckCount === 0} className="size-full" />
          </span>
          <span className="text-center text-base leading-tight">
            {t(`${view.deckCount} left`, `noch ${view.deckCount}`)}
          </span>
        </Field>
        <Drawer>
          <DrawerTrigger className="grid min-h-0 text-left">
            <Field
              title={t('Scrap pile', 'Ablage')}
              className="transition-[filter] duration-150 hover:brightness-125"
            >
              <span
                data-pile="discard"
                data-cards={listOf(scrap)}
                className={cn(space, 'rounded-card border-2 border-dashed border-paper/20')}
              >
                {topCard && <span className="absolute -inset-0.5">{topCard}</span>}
              </span>
              <span className="text-center text-base leading-tight underline decoration-paper/50 underline-offset-3">
                {t(
                  `${scrap.length} ${scrap.length === 1 ? 'card' : 'cards'}`,
                  `${scrap.length} ${scrap.length === 1 ? 'Karte' : 'Karten'}`,
                )}
              </span>
            </Field>
          </DrawerTrigger>
          {all}
        </Drawer>
      </div>
    )
  }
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
      <div className="flex h-full flex-1 items-center justify-center">{cards}</div>
      <Drawer>
        <DrawerTrigger className="h-full text-right">
          <span className="underline decoration-paper/50 underline-offset-3">
            <strong className="block lining-nums">{scrap.length}</strong>{' '}
            {t('scrapped', 'abgelegt')}
          </span>
        </DrawerTrigger>
        {all}
      </Drawer>
      <span
        data-pile="discard"
        data-cards={listOf(scrap)}
        className="h-14 w-10 shrink-0 rounded-card bg-black/25 short:h-11 short:w-8"
      >
        {topCard}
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
    return view.deckCount === 0
      ? t('Choose a card or pass.', 'Wähle eine Karte oder passe.')
      : t('Choose a card or draw.', 'Wähle eine Karte oder zieh.')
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
