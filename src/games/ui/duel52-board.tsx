import { cn } from 'cn'
import {
  ArrowLeftRight,
  Asterisk,
  Bomb,
  Castle,
  Crown,
  Droplet,
  Eye,
  Flag,
  HeartPulse,
  Hourglass,
  Link2,
  Moon,
  Shield,
  Snowflake,
  Swords,
  UserPlus,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace, TurnedCard, useTurning } from '#/components/card-face'
import { Pile } from '#/components/deck'
import { ActionPanel, BackToTable } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, rankLabel, type Card } from '#/games/cards'
import {
  BANNER_POWERS,
  banneredBy,
  healthOf,
  HERO_POWERS,
  isWarrior,
  ROLES,
  sideOf,
  VAMPIRE,
  type Duel52Action,
  type Duel52Event,
  type Duel52View,
  type UnitView,
} from '#/games/duel52'
import { capital, spoken, t } from '#/lib/language'
import { useMat, type Mat } from '#/lib/mat'
import { travels } from '#/lib/motion'

import { Field } from './mat-parts'
import {
  cardsText,
  does,
  tut,
  you,
  namesOf,
  Players,
  Waiting,
  type BoardProps,
} from './table-parts'

/** One sign for each power, so an open card can be read at a glance. */
const POWER_ICON: Record<number, LucideIcon> = {
  1: Zap,
  2: UserPlus,
  3: Bomb,
  4: Eye,
  5: Flag,
  6: Snowflake,
  7: HeartPulse,
  8: Asterisk,
  9: Wind,
  10: Swords,
  11: Shield,
  12: ArrowLeftRight,
  13: Crown,
}
const RANK = spoken(() => [
  '',
  t('Aces', 'Asse'),
  t('Twos', 'Zweien'),
  t('Threes', 'Dreien'),
  t('Fours', 'Vieren'),
  t('Fives', 'Fünfen'),
  t('Sixes', 'Sechsen'),
  t('Sevens', 'Siebenen'),
  t('Eights', 'Achten'),
  t('Nines', 'Neunen'),
  t('Tens', 'Zehnen'),
  t('Jacks', 'Buben'),
  t('Queens', 'Damen'),
  t('Kings', 'Könige'),
])
const SIDE_INK = ['bg-glow-hearts', 'bg-glow-spades', 'bg-glow-clubs']

const roleOf = (view: Duel52View, rank: number) =>
  view.options.solo && (rank === 3 || rank === 4) ? VAMPIRE() : ROLES()[rank]!
const sorted = (cards: readonly Card[]) => cards.toSorted((a, b) => a.rank - b.rank)

/** What is chosen: a hand card, a card in a lane, or the hero. */
type Pick = { kind: 'card'; id: string } | { kind: 'unit'; uid: number } | { kind: 'hero' }

export function Duel52Board({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
}: BoardProps<Duel52View, Duel52Action>) {
  const mat = useMat()
  const [pick, setPick] = useState<Pick | null>(null)
  const [targets, setTargets] = useState<number[]>([])
  const { solo } = view.options
  /** Alone you play both sides, one after the other. */
  const actor = solo ? view.turn : view.me
  const side = sideOf(view, actor)
  const nameOf = solo
    ? (seat: number) => t(`Side ${seat + 1}`, `Seite ${seat + 1}`)
    : namesOf(seats, view.me)
  const hand = sorted(actor === view.me ? view.hand : (view.glimpse ?? []))
  const active = moves.length > 0 && !result
  const prompt = moves[0]?.type
  const asking =
    active && ['discard', 'peek', 'move', 'next', 'fort', 'banner', 'bet'].includes(prompt ?? '')
  const units = view.lanes.flat(2)
  const unit = pick?.kind === 'unit' ? units.find(({ uid }) => uid === pick.uid) : undefined
  const card = pick?.kind === 'card' ? hand.find(({ id }) => id === pick.id) : undefined
  const hero = view.heroes[side]
  const hasHero = hero && hero.state !== 'gone'
  const fullHand = hand.length > (hasHero ? 4 : 6)

  const own = moves.filter((move) =>
    asking
      ? true
      : pick?.kind === 'card'
        ? move.type === 'play' && move.cardId === pick.id
        : pick?.kind === 'unit'
          ? 'unit' in move &&
            move.type !== 'cast' &&
            // One card of a pair speaks for both, and either of them can be tapped.
            (move.unit === pick.uid ||
              (move.type === 'pair' && move.with === pick.uid) ||
              (move.type === 'attack' && move.unit === unit?.pair))
          : pick?.kind === 'hero'
            ? move.type === 'hero' || move.type === 'cast'
            : false,
  )
  /** A Three as hero plays a hand card, so the card is chosen after the hero. */
  const [spellCard, setSpellCard] = useState<string | null>(null)
  const casts = own.filter(
    (move) => move.type === 'cast' && (!move.cardId || move.cardId === spellCard),
  )
  const attacks = own.flatMap((move) => (move.type === 'attack' ? [move] : []))
  /** Only a pair of Tens cares which target comes first, so any other order counts as the same. */
  const withTargets = (list: readonly number[]) =>
    attacks.filter((move) => list.every((uid) => move.targets.includes(uid)))
  const complete = withTargets(targets).filter((move) => move.targets.length === targets.length)
  const attack = complete.find((move) => move.targets[0] === targets[0]) ?? complete[0]
  const flip = own.find((move) => move.type === 'flip')
  const pairs = own.flatMap((move) => (move.type === 'pair' ? [move] : []))
  /** Either card of a pair can be tapped first. */
  const pair =
    targets.length === 1
      ? pairs.find((move) => move.with === targets[0] || move.unit === targets[0])
      : undefined
  const castUnit = casts.find(
    (move) => move.type === 'cast' && move.unit !== undefined && move.unit === targets[0],
  )

  /** Cards in the lanes that can be touched next. */
  const lit = new Set<number>()
  for (const move of asking ? moves : own) {
    if (move.type === 'attack' && targets.length === 0) for (const uid of move.targets) lit.add(uid)
    if (move.type === 'pair') lit.add(move.unit === unit?.uid ? move.with : move.unit)
    if ((asking || pick?.kind === 'hero') && 'unit' in move && typeof move.unit === 'number')
      lit.add(move.unit)
  }
  for (const move of withTargets(targets)) for (const uid of move.targets) lit.add(uid)
  // Another single target can always replace the chosen one.
  for (const move of attacks) if (move.targets.length === 1) lit.add(move.targets[0]!)
  /** Lanes that take the chosen card, the hero or the ally of a Queen as hero. */
  const lanes = new Set(
    own.flatMap((move) =>
      move.type === 'play' || move.type === 'hero'
        ? [move.lane]
        : move.type === 'cast' &&
            move.lane !== undefined &&
            (move.cardId ? move.cardId === spellCard : move.unit === targets[0])
          ? [move.lane]
          : [],
    ),
  )

  function reset() {
    setPick(null)
    setTargets([])
    setSpellCard(null)
  }
  function play(action: Duel52Action) {
    onAction(action)
    reset()
  }
  function touchUnit(uid: number) {
    if (asking) {
      const move = moves.find((m) => 'unit' in m && m.unit === uid)
      if (move) setTargets(targets[0] === uid ? [] : [uid])
      return
    }
    if (
      pick &&
      (pick.kind !== 'unit' || pick.uid !== uid) &&
      (lit.has(uid) || targets.includes(uid))
    ) {
      if (targets.includes(uid)) setTargets(targets.filter((other) => other !== uid))
      else if (targets.length > 0 && withTargets([...targets, uid]).length > 0)
        setTargets([...targets, uid])
      else setTargets([uid])
      return
    }
    setTargets([])
    setSpellCard(null)
    setPick(pick?.kind === 'unit' && pick.uid === uid ? null : { kind: 'unit', uid })
  }
  function touchCard(next: Card) {
    if (pick?.kind === 'hero' && own.some((m) => m.type === 'cast' && m.cardId === next.id)) {
      setSpellCard(next.id)
      return
    }
    setTargets([])
    setPick(pick?.kind === 'card' && pick.id === next.id ? null : { kind: 'card', id: next.id })
  }
  function touchLane(lane: number) {
    const move = own.find(
      (m) =>
        'lane' in m &&
        m.lane === lane &&
        (m.type !== 'cast' || (m.cardId ? m.cardId === spellCard : m.unit === targets[0])),
    )
    if (move) play(move)
  }

  const order = [...view.lanes[0]!.keys()].filter((s) => s !== sideOf(view, view.me))
  const pressed = (uid: number) =>
    targets.includes(uid) || (pick?.kind === 'unit' && pick.uid === uid)

  const players = (
    <Players
      seats={
        solo
          ? [0, 1].map((i) => ({
              name: `${nameOf(i)}${view.bet === i ? t(', your bet', ', deine Wette') : ''}`,
              online: true,
            }))
          : seats
      }
      me={solo ? -1 : view.me}
      // Four play as two teams, so a single lit seat would mislead.
      turn={result ? (view.seats === 4 ? null : view.winner) : view.turn}
      holds={solo ? undefined : view.handCounts}
      stacked={mat === 'wide'}
      className={cn(
        'short:pb-1 mat:wide:px-0 mat:wide:pb-0',
        seats.length === 4 && 'gap-1 px-2 *:px-1.5',
      )}
    >
      {(seat) => (
        <span className={cn('flex items-center gap-1.5', seats.length === 4 && 'gap-1 text-sm')}>
          <span className={cn('size-3 shrink-0 rounded-full', SIDE_INK[sideOf(view, seat)])} />
          {cardsText(view.handCounts[seat])}
        </span>
      )}
    </Players>
  )
  // The banner of the Fours shows the hand of the other side for the rest of the turn.
  const glimpse = !solo && view.glimpse && view.glimpse.length > 0 && (
    <ul
      aria-label={t('Their hand', 'Gegnerische Hand')}
      className="flex h-16 shrink-0 justify-center gap-1 px-2 pb-2"
    >
      {sorted(view.glimpse).map((c) => (
        <li key={c.id} aria-label={cardName(c)} className="aspect-[5/7] h-full">
          <CardFace card={c} game="duel52" />
        </li>
      ))}
    </ul>
  )
  const table = (
    <div
      style={{ gridTemplateColumns: laneWidths(view, mat) }}
      className="grid min-h-0 flex-1 gap-0.5 px-1 sm:gap-1.5 sm:px-2 mat:gap-3 mat:px-0"
    >
      {view.lanes.map((sides, lane) => {
        const open = lanes.has(lane)
        return (
          <section
            // The lanes never change their places.
            // oxlint-disable-next-line react/no-array-index-key
            key={lane}
            aria-label={t(`Lane ${lane + 1}`, `Bahn ${lane + 1}`)}
            className="relative flex min-h-0 min-w-0 flex-col gap-1 rounded-card bg-black/30 p-0.5 sm:p-1 short:gap-0.5 mat:p-2 mat:outline-1 mat:-outline-offset-1 mat:outline-paper/12"
          >
            {order.map((s) => (
              <Troop
                key={s}
                view={view}
                mat={mat}
                side={s}
                units={sides[s] ?? []}
                lit={lit}
                pressed={pressed}
                disabled={!!result}
                onTouch={touchUnit}
              />
            ))}
            <p
              className={cn(
                'flex h-6 shrink-0 items-center justify-center gap-1 truncate rounded-xs text-sm font-bold mat:h-8 mat:text-lg short:h-5',
                view.won[lane] === null || view.won[lane] === undefined
                  ? 'bg-paper/10 text-paper-dim'
                  : 'bg-light text-ink',
              )}
            >
              {view.won[lane] !== null && view.won[lane] !== undefined ? (
                <>
                  <span className={cn('size-2.5 rounded-full', SIDE_INK[view.won[lane]])} />
                  {t('Held', 'Gehalten')}
                </>
              ) : view.shut[lane]?.[side] ? (
                t('Shut', 'Zu')
              ) : (
                t(`Lane ${lane + 1}`, `Bahn ${lane + 1}`)
              )}
            </p>
            <Troop
              view={view}
              mat={mat}
              side={sideOf(view, view.me)}
              units={sides[sideOf(view, view.me)] ?? []}
              mine
              lit={lit}
              pressed={pressed}
              disabled={!!result}
              onTouch={touchUnit}
            />
            {open && (
              <button
                type="button"
                onClick={() => touchLane(lane)}
                className={cn(
                  'absolute inset-x-0 z-20 flex h-[calc(50%-1.1rem)] items-center justify-center rounded-card bg-light/25 text-lg font-extrabold outline-3 -outline-offset-3 outline-light',
                  side === sideOf(view, view.me) ? 'bottom-0' : 'top-0',
                )}
              >
                <span className="rounded-sm bg-light px-1 text-base text-ink">
                  {t('Here', 'Hierher')}
                </span>
              </button>
            )}
          </section>
        )
      })}
    </div>
  )
  const handRow = (
    <div
      className={cn(
        'flex h-29 shrink-0 gap-1 px-2 pt-3 pb-2 short:h-20 sm:gap-2 mat:h-[min(11.5rem,25dvh)] mat:min-w-0 mat:px-0 wide:h-36',
        fullHand && 'max-[420px]:h-34 max-[420px]:short:h-30',
      )}
    >
      {hasHero && (
        <button
          type="button"
          disabled={!active || asking}
          aria-pressed={pick?.kind === 'hero'}
          aria-label={t(
            `Your hero, ${ROLES()[hero.card.rank]?.name}`,
            `Deine Heldenkarte, ${ROLES()[hero.card.rank]?.name}`,
          )}
          onClick={() => {
            reset()
            setPick(pick?.kind === 'hero' ? null : { kind: 'hero' })
          }}
          className={cn(
            'relative aspect-[5/7] h-full max-h-21 shrink-0 self-center rounded-card outline-2 outline-accent sm:max-h-none',
            hero.state === 'used' && 'brightness-60',
            pick?.kind === 'hero' && '-translate-y-1.5 outline-4 outline-light',
          )}
        >
          <span data-card={hero.card.id} style={travels(hero.card.id)} className="block size-full">
            <CardFace card={hero.card} game="duel52" />
          </span>
          <PowerSign rank={hero.card.rank} />
        </button>
      )}
      <div
        // Alone you hold both hands, and the other one waits.
        data-kept={
          solo
            ? (actor === view.me ? (view.glimpse ?? []) : view.hand).map(({ id }) => id).join(' ')
            : undefined
        }
        style={{
          gridTemplateColumns: `repeat(${Math.max(hasHero ? 4 : 5, hand.length)}, minmax(0, 1fr))`,
        }}
        className={cn(
          'grid min-w-0 flex-1 card-row mat-row auto-rows-fr gap-1 [--fit:5.5rem] wide:gap-2 mat:gap-2 mat:[--fit:7rem]',
          fullHand && 'max-[420px]:gap-y-2',
          fullHand && (hand.length > 6 ? 'max-[420px]:grid-cols-4!' : 'max-[420px]:grid-cols-3!'),
        )}
      >
        {hand.map((c) => (
          <CardButton
            key={c.id}
            card={c}
            game="duel52"
            chosen={(pick?.kind === 'card' && pick.id === c.id) || spellCard === c.id}
            disabled={!active}
            label={`${cardName(c)}, ${roleOf(view, c.rank).name}`}
            onClick={() => touchCard(c)}
            className="card-place"
          >
            <PowerSign rank={c.rank} vampire={solo} />
          </CardButton>
        ))}
      </div>
      {!mat && (
        <span className="flex shrink-0 flex-col items-center justify-center text-sm leading-tight">
          <Pile
            game="duel52"
            empty={view.deckCount === 0}
            className="mb-1 h-12 w-8.5 short:h-9 short:w-6.5"
          />
          {t(`${view.deckCount} left`, `noch ${view.deckCount}`)}
        </span>
      )}
    </div>
  )
  const panel = (
    <>
      {result ??
        (!active ? (
          <Waiting hint={notice ?? newsOf(view, nameOf)} who={nameOf(view.turn)} />
        ) : asking ? (
          <Question
            view={view}
            moves={moves}
            notice={notice}
            card={card}
            target={targets[0] ?? null}
            nameOf={nameOf}
            play={play}
          />
        ) : (
          <ActionPanel
            hint={
              notice ??
              (pick?.kind === 'hero' && hero ? (
                `${ROLES()[hero.card.rank]?.name}: ${HERO_POWERS()[hero.card.rank]}`
              ) : card ? (
                `${roleOf(view, card.rank).name}: ${roleOf(view, card.rank).power}`
              ) : unit ? (
                aboutUnit(view, unit)
              ) : (
                <>
                  {(view.actions === 3 || hasLooked(view)) &&
                    view.events.length > 0 &&
                    `${newsOf(view, nameOf)} `}
                  {t(
                    `${view.actions} ${view.actions === 1 ? 'action' : 'actions'} left.`,
                    `Noch ${view.actions} ${view.actions === 1 ? 'Aktion' : 'Aktionen'}.`,
                  )}
                </>
              ))
            }
          >
            {attack ? (
              <Button variant="danger" onClick={() => play(attack)}>
                {t(
                  <>Attack{attack.targets.length > 1 ? ` ${attack.targets.length} cards` : ''}</>,
                  <>
                    {attack.targets.length > 1
                      ? `${attack.targets.length} Karten angreifen`
                      : 'Angreifen'}
                  </>,
                )}
              </Button>
            ) : pair ? (
              <Button variant="glow" onClick={() => play(pair)}>
                {t('Pair them up', 'Paar bilden')}
              </Button>
            ) : castUnit && lanes.size === 0 ? (
              <Button variant="accent" onClick={() => play(castUnit)}>
                {t('Cast it', 'Wirken')}
              </Button>
            ) : pick?.kind === 'hero' ? (
              <HeroButton view={view} moves={own} play={play} ready={lanes.size > 0} />
            ) : card ? (
              <Button disabled>
                {own.length > 0
                  ? t('Choose a lane', 'Wähle eine Bahn')
                  : view.actions === 0
                    ? t('No action left', 'Keine Aktion übrig')
                    : t('No open lane', 'Keine Bahn frei')}
              </Button>
            ) : flip ? (
              <Button onClick={() => play(flip)}>{t('Turn it over', 'Aufdecken')}</Button>
            ) : unit ? (
              <Button disabled>
                {attacks.length > 0 || pairs.length > 0
                  ? t('Tap a lit card', 'Helle Karte wählen')
                  : t('Nothing to do with it', 'Damit geht gerade nichts')}
              </Button>
            ) : (
              <Idle moves={moves} actions={view.actions} play={play} />
            )}
          </ActionPanel>
        ))}
    </>
  )

  if (mat) {
    const powers = <Powers view={view} rank={card?.rank ?? (unit?.card ? unit.card.rank : null)} />
    const piles = <Piles view={view} />
    return (
      <>
        {mat === 'wide' ? (
          <div className="grid min-h-0 flex-1 grid-cols-[14rem_minmax(0,1fr)_16rem] gap-3 px-3">
            {powers}
            <div className="flex min-h-0 min-w-0 flex-col">
              {glimpse}
              {table}
            </div>
            <div className="flex min-h-0 flex-col gap-3">
              {players}
              <Extras view={view} nameOf={nameOf} />
              {piles}
            </div>
          </div>
        ) : (
          <>
            {players}
            <Extras view={view} nameOf={nameOf} />
            {glimpse}
            <div className="flex min-h-0 flex-1 flex-col gap-3 px-3">
              {table}
              <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_12.5rem] gap-3">
                {powers}
                {piles}
              </div>
            </div>
          </>
        )}
        <div className="shrink-0 px-3">{handRow}</div>
        {panel}
      </>
    )
  }
  return (
    <>
      {players}
      <Extras view={view} nameOf={nameOf} />
      {glimpse}
      {table}
      {handRow}
      {panel}
    </>
  )
}

/** What every rank can do, always in sight. The chosen card lights up its line. */
function Powers({ view, rank }: { view: Duel52View; rank: number | null }) {
  return (
    <Field title={t('Powers', 'Kräfte')} className="wide:min-h-0">
      <ul className="grid min-h-0 flex-1 text-base leading-none tall:grid-cols-3 tall:gap-y-1">
        {Object.keys(POWER_ICON).map((key) => {
          const value = Number(key)
          return (
            <li
              key={key}
              className={cn(
                'flex min-h-0 min-w-0 items-center gap-2 rounded-sm px-1 tall:gap-1.5 tall:px-0.5',
                value === rank ? 'bg-light font-bold text-ink' : 'text-paper-dim',
              )}
            >
              <span className="w-5 shrink-0 text-center font-bold lining-nums">
                {rankLabel({ id: key, rank: value, suit: null })}
              </span>
              <PowerIcon rank={value} vampire={view.options.solo} />
              <span className="min-w-0 truncate py-0.5">{roleOf(view, value).word}</span>
            </li>
          )
        })}
      </ul>
    </Field>
  )
}

/** The draw pile, and beside it what has fallen with its face up. */
function Piles({ view }: { view: Duel52View }) {
  const top = view.discard.at(-1)
  const place = 'relative mx-auto block aspect-[5/7] min-h-0 max-w-full flex-1'
  return (
    <div className="grid max-h-52 min-h-0 flex-1 grid-cols-2 gap-3 wide:mt-auto">
      <Field title={t('Deck', 'Stapel')}>
        <span className={place}>
          <Pile game="duel52" empty={view.deckCount === 0} className="size-full" />
        </span>
        <span className="text-center text-base leading-tight">
          {t(`${view.deckCount} left`, `noch ${view.deckCount}`)}
        </span>
      </Field>
      <Field title={t('Fallen', 'Gefallen')}>
        <span
          data-pile="discard"
          className={cn(place, 'rounded-card border-2 border-dashed border-paper/20')}
        >
          {top && (
            <span key={top.id} style={travels(top.id, 'still')} className="absolute -inset-0.5">
              <CardFace card={top} game="duel52" />
            </span>
          )}
        </span>
        <span className="text-center text-base leading-tight">
          {cardsText(view.discard.length)}
        </span>
      </Field>
    </div>
  )
}

function Idle({
  moves,
  actions,
  play,
}: {
  moves: Duel52Action[]
  actions: number
  play: (action: Duel52Action) => void
}) {
  const wait = moves.find((move) => move.type === 'wait')
  const end = moves.find((move) => move.type === 'end')
  if (end && moves.length === 1)
    return <Button onClick={() => play(end)}>{t('End my turn', 'Zug beenden')}</Button>
  if (wait)
    return (
      <Button onClick={() => play(wait)}>
        {t('No moves left. Pass', 'Kein Zug möglich. Passen')}
      </Button>
    )
  return (
    <>
      <Button size="small" disabled>
        {actions === 0
          ? t('Select your hero', 'Heldenkarte wählen')
          : t('Choose a card', 'Karte wählen')}
      </Button>
      {end && (
        <Button variant="quiet" onClick={() => play(end)}>
          {t('End my turn', 'Zug beenden')}
        </Button>
      )}
    </>
  )
}

function HeroButton({
  view,
  moves,
  ready,
  play,
}: {
  view: Duel52View
  moves: Duel52Action[]
  ready: boolean
  play: (action: Duel52Action) => void
}) {
  const plain = moves.find((move) => move.type === 'cast' && Object.keys(move).length === 1)
  if (plain)
    return (
      <Button variant="accent" onClick={() => play(plain)}>
        {t('Cast it', 'Wirken')}
      </Button>
    )
  const { state } = view.heroes[sideOf(view, view.me)] ?? { state: 'gone' }
  const fort = moves.find(
    (move) => move.type === 'cast' && view.forts.some(({ uid }) => uid === move.unit),
  )
  return (
    <>
      {fort && (
        <Button variant="quiet" onClick={() => play(fort)}>
          {t('Look at a fort', 'Festung ansehen')}
        </Button>
      )}
      <Button disabled>
        {state === 'used'
          ? t('Already cast this turn', 'Schon gewirkt')
          : moves.length === 0
            ? t('Not possible now', 'Geht gerade nicht')
            : ready
              ? t('Choose a lane', 'Wähle eine Bahn')
              : moves.some((move) => move.type === 'cast' && move.cardId)
                ? t('Tap a card in your hand', 'Tippe eine Handkarte an')
                : t('Tap a lit card', 'Helle Karte wählen')}
      </Button>
    </>
  )
}

/** A power, or the start of the game, asks for a decision. */
function Question({
  view,
  moves,
  notice,
  card,
  target,
  nameOf,
  play,
}: {
  view: Duel52View
  moves: Duel52Action[]
  notice?: string | null
  card: Card | undefined
  target: number | null
  nameOf: (seat: number) => string
  play: (action: Duel52Action) => void
}) {
  const [first] = moves
  const rises = view.prompts.at(-1)
  const risesIn = rises?.type === 'fort' ? rises.lane : 0
  const chosen = moves.find((move) => 'unit' in move && move.unit === target && target !== null)
  switch (first?.type) {
    case 'bet':
      return (
        <ActionPanel
          hint={
            notice ??
            t(
              'You play both sides fairly. Which one will win?',
              'Du spielst beide Seiten fair. Welche wird gewinnen?',
            )
          }
        >
          {moves.map(
            (move) =>
              move.type === 'bet' && (
                <Button key={move.side} variant="quiet" onClick={() => play(move)}>
                  {t(
                    <>Bet on {nameOf(move.side).toLowerCase()}</>,
                    <>Auf {nameOf(move.side)} wetten</>,
                  )}
                </Button>
              ),
          )}
        </ActionPanel>
      )
    case 'banner':
    case 'discard': {
      const move = moves.find((m) => 'cardId' in m && m.cardId === card?.id)
      const banner = first.type === 'banner'
      return (
        <ActionPanel
          hint={
            notice ??
            (banner
              ? card
                ? move
                  ? BANNER_POWERS()[card.rank]
                  : banneredBy(view, view.turn, card.rank)
                    ? t('This rank already has a banner.', 'Dieser Wert hat schon ein Banner.')
                    : t(
                        'No card of this rank is left in the deck.',
                        'Von diesem Wert ist keine Karte mehr im Deck.',
                      )
                : t(
                    'Choose a card. Its rank gets a banner with a power of its own.',
                    'Wähle eine Karte. Ihr Wert bekommt ein Banner mit eigener Kraft.',
                  )
              : t('Throw one card away.', 'Wirf eine Karte ab.'))
          }
        >
          <Button disabled={!move} onClick={() => move && play(move)}>
            {banner
              ? t('Raise this banner', 'Dieses Banner hissen')
              : t('Throw it away', 'Abwerfen')}
          </Button>
        </ActionPanel>
      )
    }
    case 'fort':
      return (
        <ActionPanel
          hint={
            notice ??
            t(
              `A fort rises for you in lane ${risesIn + 1}. Which card do you want there?`,
              `In Bahn ${risesIn + 1} entsteht eine Festung für dich. Welche Karte willst du dort?`,
            )
          }
        >
          <div className="grid grid-cols-2 gap-2">
            {view.forts.map((unit) => (
              <Button
                key={unit.uid}
                size="small"
                variant="quiet"
                onClick={() => play({ type: 'fort', unit: unit.uid })}
              >
                {unit.card ? ROLES()[unit.card.rank]?.name : t('Unknown', 'Unbekannt')}
              </Button>
            ))}
          </div>
        </ActionPanel>
      )
    case 'move': {
      return (
        <ActionPanel
          hint={
            notice ??
            t(
              'Your Queen calls. Who comes to her lane?',
              'Deine Dame ruft. Wer kommt in ihre Bahn?',
            )
          }
        >
          <Button variant="quiet" onClick={() => play({ type: 'move', unit: null })}>
            {t('Nobody', 'Niemand')}
          </Button>
          <Button size="small" disabled={!chosen} onClick={() => chosen && play(chosen)}>
            {chosen
              ? t('Bring this one', 'Diese holen')
              : t('Tap a lit card', 'Helle Karte wählen')}
          </Button>
        </ActionPanel>
      )
    }
    case 'peek': {
      const fort = moves.find((m) => 'unit' in m && view.forts.some((f) => f.uid === m.unit))
      return (
        <ActionPanel
          hint={
            notice ??
            ((hasLooked(view) && newsOf(view, nameOf)) ||
              t(
                'Your Seer looks at one closed card.',
                'Deine Seherin sieht sich eine verdeckte Karte an.',
              ))
          }
        >
          {fort && !chosen && (
            <Button variant="quiet" onClick={() => play(fort)}>
              {t('Look at a fort', 'Festung ansehen')}
            </Button>
          )}
          <Button size="small" disabled={!chosen} onClick={() => chosen && play(chosen)}>
            {chosen ? t('Look at it', 'Ansehen') : t('Tap a lit card', 'Helle Karte wählen')}
          </Button>
        </ActionPanel>
      )
    }
    default:
      return (
        <ActionPanel
          hint={notice ?? t('Which power goes next?', 'Welche Kraft kommt als Nächstes?')}
        >
          <Button size="small" disabled={!chosen} onClick={() => chosen && play(chosen)}>
            {chosen
              ? t('This one next', 'Diese als Nächste')
              : t('Tap a lit card', 'Helle Karte wählen')}
          </Button>
        </ActionPanel>
      )
  }
}

/** Three players share four narrower lanes, each with three troops, so fewer rows fit there. */
const rowsIn = ({ seats }: Duel52View, mat: Mat | null) => (seats === 3 || mat === 'wide' ? 2 : 3)
/** Side by side in a troop. Rows are never so many that a finger could miss a card. */
const columnsFor = (view: Duel52View, count: number, mat: Mat | null) =>
  Math.max(count > (view.seats === 3 ? 2 : 1) ? 2 : 1, Math.ceil(count / rowsIn(view, mat)))
/** All lanes are equally wide, until one is so full that it needs some room of the others. */
function laneWidths(view: Duel52View, mat: Mat | null) {
  const columns = view.lanes.map((sides) =>
    columnsFor(view, Math.max(...sides.map((units) => units.length)), mat),
  )
  const crowded = columns.some((count) => count > 2)
  return columns.map((count) => `minmax(0, ${crowded ? Math.max(1.5, count) : 1}fr)`).join(' ')
}

/** All cards of one side in a lane. More cards make each of them smaller. */
function Troop({
  view,
  mat,
  side,
  units,
  mine = false,
  lit,
  pressed,
  disabled,
  onTouch,
}: {
  view: Duel52View
  mat: Mat | null
  side: number
  units: UnitView[]
  mine?: boolean
  lit: ReadonlySet<number>
  pressed: (uid: number) => boolean
  disabled: boolean
  onTouch: (uid: number) => void
}) {
  const columns = columnsFor(view, units.length, mat)
  const widest = mat ? '9rem' : '7rem'
  const rows = Math.ceil(units.length / columns)
  return (
    <div
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, ${columns === 1 ? `min(62%, ${widest})` : widest}))`,
        gridTemplateRows: `repeat(${Math.max(1, rows)}, minmax(0, auto))`,
      }}
      className={cn(
        'grid min-h-0 flex-1 justify-center gap-0.5',
        rows < 3 && 'sm:gap-1 sm:p-0.5',
        mine ? 'content-end' : 'content-start',
      )}
    >
      {units.map((unit) => (
        <UnitCard
          key={unit.uid}
          view={view}
          side={side}
          unit={unit}
          lit={lit.has(unit.uid)}
          pressed={pressed(unit.uid)}
          disabled={disabled}
          onTouch={() => onTouch(unit.uid)}
        />
      ))}
    </div>
  )
}

function UnitCard({
  view,
  side,
  unit,
  lit,
  pressed,
  disabled,
  onTouch,
}: {
  view: Duel52View
  side: number
  unit: UnitView
  lit: boolean
  pressed: boolean
  disabled: boolean
  onTouch: () => void
}) {
  const { card, open, damage } = unit
  const [turning, turned] = useTurning(open)
  const health = healthOf(view, side, unit)
  const asleep = unit.base && view.deckCount > 0
  const role = card && roleOf(view, card.rank)
  const happened = view.events.filter(
    (event) => event.uid === unit.uid || event.targets.includes(unit.uid),
  )
  /** At a table of four you forget your closed card as soon as it lies, but it came from your hand. */
  const played = happened.find(({ type, uid }) => type === 'play' && uid === unit.uid)?.card
  const hurt = happened.some(({ type }) => type === 'hurt' || type === 'trap')
  /** The card of somebody else leans towards you before its blow lands. */
  const attacks =
    side !== sideOf(view, view.me) &&
    happened.some(({ type, uid }) => type === 'attack' && uid === unit.uid)
  // It strikes before it has turned over completely.
  if (attacks && turning) turned()
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={t(
        `${open && role ? role.name : card ? `Closed ${role?.name}` : 'Closed card'}, ${health - damage} of ${health} health${unit.frozen ? ', frozen' : ''}${asleep ? ', asleep' : ''}${unit.rushed ? ', cannot turn over yet' : ''}${unit.pair === null ? '' : ', paired'}`,
        `${open && role ? role.name : card ? `Verdeckt: ${role?.name}` : 'Verdeckte Karte'}, ${health - damage} von ${health} Leben${unit.frozen ? ', eingefroren' : ''}${asleep ? ', schläft' : ''}${unit.rushed ? ', noch nicht aufdeckbar' : ''}${unit.pair === null ? '' : ', im Paar'}`,
      )}
      onClick={onTouch}
      className={cn(
        'relative @container-size card-place min-h-0 min-w-0 rounded-card transition-[translate] duration-200',
        lit && 'z-10 outline-3 outline-danger',
        pressed && 'z-10 outline-4 outline-light',
      )}
    >
      <span
        // Each attack leans again, also when the same card strikes twice in a row.
        key={attacks ? `${view.turns} ${view.actions}` : 'rests'}
        data-card={`u${unit.uid}`}
        // The same card had its own name in the hand.
        data-twin={(card ?? played)?.id}
        // What lies here from the start and every fort come from the deck.
        data-from={unit.base ? undefined : `seat-${unit.owner}`}
        data-closed={open ? undefined : ''}
        style={{
          ...travels(`u${unit.uid}`, 'monster', ...(turning ? ['turned'] : [])),
          animationDelay: attacks && !hurt ? '0s' : undefined,
        }}
        className={cn('block size-full', hurt ? 'animate-shake' : attacks && 'animate-lunge')}
      >
        {card && open ? (
          <TurnedCard key="open" game="duel52" turns={turning} onTurned={turned}>
            <CardFace card={card} game="duel52" />
          </TurnedCard>
        ) : card ? (
          // You know this card, the others see only its back.
          <span className="relative block size-full">
            <CardFace card={card} game="duel52" />
            <span className="absolute inset-0 rounded-card border-3 border-dashed border-panel bg-ground/45" />
          </span>
        ) : (
          <CardBack game="duel52" />
        )}
      </span>
      {card && open && <PowerSign rank={card.rank} vampire={view.options.solo} />}
      {(damage > 0 || open) && (
        <span className="absolute inset-x-0 bottom-0 flex justify-center gap-px @max-[4rem]:justify-end">
          {Array.from({ length: health }, (_, i) => (
            <Droplet
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              aria-hidden="true"
              className={cn(
                'size-[min(1rem,28cqmin)] stroke-ink stroke-2',
                i < health - damage ? 'fill-glow-hearts' : 'fill-ink/80',
              )}
            />
          ))}
        </span>
      )}
      <span className="absolute right-0.5 bottom-[min(1rem,28cqmin)] flex after-deal flex-col gap-0.5">
        {asleep && <State Icon={Moon} label={t('asleep', 'schläft')} />}
        {unit.frozen && <State Icon={Snowflake} label={t('frozen', 'eingefroren')} cold />}
        {unit.rushed && (
          <State Icon={Hourglass} label={t('cannot turn over yet', 'noch nicht aufdeckbar')} />
        )}
        {unit.pair !== null && <State Icon={Link2} label={t('paired', 'im Paar')} />}
      </span>
      {unit.frozen && (
        <span className="pointer-events-none absolute inset-0 rounded-card bg-glow-spades/35 outline-2 outline-glow-spades" />
      )}
    </button>
  )
}

function State({ Icon, label, cold = false }: { Icon: LucideIcon; label: string; cold?: boolean }) {
  return (
    <span
      className={cn(
        'flex size-[min(1.25rem,44cqmin)] items-center justify-center rounded-full',
        cold ? 'bg-glow-spades text-ink' : 'bg-ground text-light',
      )}
    >
      <Icon className="size-3/4" aria-label={label} />
    </span>
  )
}

/** The sign of a power in a line of text. */
function PowerIcon({ rank, vampire = false }: { rank: number; vampire?: boolean }) {
  const Icon = vampire && (rank === 3 || rank === 4) ? Droplet : POWER_ICON[rank]
  return Icon && <Icon className="size-5 shrink-0" aria-hidden="true" />
}

function PowerSign({ rank, vampire = false }: { rank: number; vampire?: boolean }) {
  const Icon = vampire && (rank === 3 || rank === 4) ? Droplet : POWER_ICON[rank]
  return (
    Icon && (
      // Measured by the card, wherever it lies.
      <span className="@container-size pointer-events-none absolute inset-0">
        <span className="absolute bottom-[min(0.25rem,5cqmin)] left-[min(0.25rem,5cqmin)] flex size-[clamp(0.75rem,40cqmin,1.375rem)] after-deal items-center justify-center rounded-full bg-ink text-light">
          <Icon className="size-3/4" aria-hidden="true" />
        </span>
      </span>
    )
  )
}

/** Heroes, banners and forts of the expansion in one line. */
function Extras({ view, nameOf }: { view: Duel52View; nameOf: (seat: number) => string }) {
  const { heroes, banners, forts } = view
  if (heroes.length === 0 && forts.length === 0 && banners.every((list) => list.length === 0))
    return null
  const sides = [0, 1]
  return (
    <Drawer>
      <DrawerTrigger className="shrink-0 text-left">
        <span className="flex gap-2 px-3 pb-2 text-sm leading-tight mat:wide:flex-col mat:wide:px-0 mat:wide:pb-0">
          {sides.map((side) => (
            <span
              key={side}
              className={cn(
                'flex min-h-9 min-w-0 flex-1 items-center gap-1.5 rounded-sm bg-black/30 px-2 mat:wide:flex-none',
                // Beside the play mat your side lies below, as your name does.
                side === sideOf(view, view.me) && 'mat:wide:order-1',
              )}
            >
              <strong className="hidden min-w-0 flex-1 truncate text-base mat:wide:block">
                {nameOf(side)}
              </strong>
              {[heroes[side]?.card, ...(banners[side] ?? [])].map((card, i) => {
                const Icon = card && POWER_ICON[card.rank]
                return (
                  Icon && (
                    <span
                      key={card.id}
                      className={cn(
                        'flex size-6.5 items-center justify-center rounded-full',
                        i === 0 && heroes[side]
                          ? heroes[side].state === 'ready'
                            ? 'bg-accent text-white'
                            : 'bg-black/40 text-paper-dim'
                          : 'bg-paper text-ink',
                      )}
                    >
                      <Icon className="size-4.5" aria-label={ROLES()[card.rank]?.name} />
                    </span>
                  )
                )
              })}
            </span>
          ))}
          {forts.length > 0 && (
            <span
              aria-label={
                forts.length === 1
                  ? t('1 fort', '1 Festung')
                  : t(`${forts.length} forts`, `${forts.length} Festungen`)
              }
              className="flex items-center gap-0.5 mat:wide:order-2 mat:wide:justify-end mat:wide:px-2"
            >
              {forts.map(({ uid, card }) => {
                // Only the ones you have looked at show their sign.
                const Icon = card ? POWER_ICON[card.rank]! : Castle
                return (
                  <span
                    key={uid}
                    className={cn(
                      'flex size-5 items-center justify-center rounded-xs',
                      card ? 'bg-paper text-ink' : 'bg-black/30 text-paper-dim',
                    )}
                  >
                    <Icon
                      className="size-3.5"
                      aria-label={card ? ROLES()[card.rank]?.name : t('closed', 'verdeckt')}
                    />
                  </span>
                )
              })}
            </span>
          )}
        </span>
      </DrawerTrigger>
      <DrawerContent title={t('Heroes and banners', 'Helden und Banner')} footer={<BackToTable />}>
        {sides.map((side) => {
          const hero = heroes[side]
          return (
            <section key={side} className="mt-5 text-lg">
              <h3 className="text-2xl">{nameOf(side)}</h3>
              {hero && (
                <p className="mt-1">
                  <strong>
                    {ROLES()[hero.card.rank]?.name}{' '}
                    {isWarrior(hero.card.rank)
                      ? t('(warrior hero):', '(Heldenkarte, Kampf):')
                      : t('(mage hero):', '(Heldenkarte, Magie):')}
                  </strong>{' '}
                  {HERO_POWERS()[hero.card.rank]}
                </p>
              )}
              {banners[side]?.map((card) => (
                <p key={card.id} className="mt-1">
                  <strong>
                    {t(
                      <>Banner of the {RANK()[card.rank]}:</>,
                      <>Banner der {RANK()[card.rank]}:</>,
                    )}
                  </strong>{' '}
                  {BANNER_POWERS()[card.rank]}
                </p>
              ))}
            </section>
          )
        })}
        {forts.some(({ card }) => card) && (
          <p className="mt-5 text-lg">
            <strong>{t('Forts you have seen:', 'Festungen, die du gesehen hast:')}</strong>{' '}
            {forts.flatMap(({ card }) => (card ? [ROLES()[card.rank]?.name] : [])).join(', ')}
          </p>
        )}
      </DrawerContent>
    </Drawer>
  )
}

function aboutUnit(view: Duel52View, unit: UnitView) {
  if (unit.base && view.deckCount > 0)
    return t(
      `Asleep until the draw pile is empty.${unit.card ? ` It is a ${ROLES()[unit.card.rank]?.name}.` : ''}`,
      `Schläft, bis der Nachziehstapel leer ist.${unit.card ? ` Es ist: ${ROLES()[unit.card.rank]?.name}.` : ''}`,
    )
  if (!unit.card) return t('Nobody knows yet who this is.', 'Noch weiß niemand, wer das ist.')
  const { name, power } = roleOf(view, unit.card.rank)
  if (unit.frozen) return t(`${name}, frozen for one turn.`, `${name}, für einen Zug eingefroren.`)
  if (unit.open && unit.attacks === 0)
    return t(`${name}. Has already attacked. ${power}`, `${name}. Hat schon angegriffen. ${power}`)
  return `${name}: ${power}`
}

/** Whether the last move looked at a card, with a Seer or with the hero. */
function hasLooked(view: Duel52View) {
  return view.events.some(
    ({ type, card }) => type === 'peek' || (type === 'cast' && card?.rank === 4),
  )
}

/** What happened last, in one or two short sentences. */
export function newsOf(
  view: Duel52View,
  nameOf: (seat: number) => string,
  before?: Duel52View | null,
) {
  const lines = view.events.map((event) => sentence(view, event, nameOf)).filter(Boolean)
  // A Herald turns over cards one by one, but they are one piece of news.
  return [...new Set(lines)].slice(-3).join(' ') || quietNews(view, nameOf, before)
}
/** What changed without an event of its own. */
function quietNews(
  view: Duel52View,
  nameOf: (seat: number) => string,
  before: Duel52View | null | undefined,
) {
  if (view.phase === 'over')
    return t('Nobody can do anything any more.', 'Niemand kann noch etwas tun.')
  if (before) {
    const who = nameOf(before.turn)
    if (view.bet !== before.bet) return t('The bet is placed.', 'Die Wette steht.')
    if (view.banners.flat().length > before.banners.flat().length)
      return t(`${does(who, 'choose')} a banner.`, `${tut(who, 'wählst', 'wählt')} ein Banner.`)
    if ((view.handCounts[before.turn] ?? 0) < (before.handCounts[before.turn] ?? 0))
      return t(`${does(who, 'discard')} a card.`, `${tut(who, 'wirfst', 'wirft')} eine Karte ab.`)
    if (view.turn !== before.turn)
      return t(`${does(who, 'end')} the turn.`, `${tut(who, 'beendest', 'beendet')} den Zug.`)
    return before.prompts.at(-1)?.type === 'move'
      ? t(`${does(who, 'move')} nobody.`, `${tut(who, 'bewegst', 'bewegt')} niemanden.`)
      : t(`${does(who, 'go')} on.`, `${tut(who, 'machst', 'macht')} weiter.`)
  }
  const who = nameOf(view.turn)
  return view.turns === 0
    ? t(`${does(who, 'begin')}.`, `${tut(who, 'beginnst', 'beginnt')}.`)
    : t(
        who === you() ? 'It is your turn.' : `It is ${who}’s turn.`,
        `${tut(who, 'bist', 'ist')} dran.`,
      )
}
function sentence(view: Duel52View, event: Duel52Event, nameOf: (seat: number) => string) {
  const who = nameOf(event.seat)
  const lane =
    event.lane === null ? '' : t(` in lane ${event.lane + 1}`, ` in Bahn ${event.lane + 1}`)
  const unit = [...view.lanes.flat(2), ...view.forts].find(
    ({ uid }) => uid === (event.type === 'cast' ? event.targets[0] : event.uid),
  )
  const card = event.card ?? (unit?.open ? unit.card : null)
  const name = card
    ? t(`the ${roleOf(view, card.rank).name}`, roleOf(view, card.rank).name)
    : t('a closed card', 'verdeckte Karte')
  switch (event.type) {
    case 'play':
      return t(
        `${does(who, 'play')} a card${lane}.`,
        `${tut(who, 'spielst', 'spielt')} eine Karte${lane}.`,
      )
    case 'flip':
      return t(`${does(who, 'turn')} over ${name}.`, `${tut(who, 'deckst', 'deckt')} auf: ${name}.`)
    case 'attack':
      return t(`${capital(name)} attacks${lane}.`, `${capital(name)} greift an${lane}.`)
    case 'killed':
      return t(`${capital(name)} falls.`, `${capital(name)} fällt.`)
    case 'trap':
      return t('It was a trap!', 'Es war eine Falle!')
    case 'bomb':
      return t('The trap explodes.', 'Die Falle explodiert.')
    case 'pair':
      return t(
        `${does(who, 'form')} a pair${lane}.`,
        `${tut(who, 'bildest', 'bildet')} ein Paar${lane}.`,
      )
    case 'freeze':
      if (event.targets.length === 0) return ''
      return t(
        `${cardsText(event.targets.length)} ${event.targets.length === 1 ? 'freezes' : 'freeze'}${lane}.`,
        `${cardsText(event.targets.length)} ${event.targets.length === 1 ? 'friert' : 'frieren'} ein${lane}.`,
      )
    case 'heal':
      if (event.targets.length === 0) return ''
      return t(
        `${does(who, 'heal')} ${cardsText(event.targets.length)}.`,
        `${tut(who, 'heilst', 'heilt')} ${cardsText(event.targets.length)}.`,
      )
    case 'move':
      return t(
        `${does(who, 'move')} a card to lane ${(event.lane ?? 0) + 1}.`,
        `${tut(who, 'bewegst', 'bewegt')} eine Karte in Bahn ${(event.lane ?? 0) + 1}.`,
      )
    case 'peek': {
      const seen = unit?.card && roleOf(view, unit.card.rank).name
      return t(
        `${does(who, 'look')} at a closed card.${seen ? ` It is the ${seen}.` : ''}`,
        `${tut(who, 'siehst dir', 'sieht sich')} eine verdeckte Karte an.${seen ? ` Es ist: ${seen}.` : ''}`,
      )
    }
    case 'cast': {
      // Only a Seer lets you look, and only you see what lies there.
      const seen = event.card?.rank === 4 && unit?.card && roleOf(view, unit.card.rank).name
      return t(
        `${does(who, 'use')} the hero.${seen ? ` It is the ${seen}.` : ''}`,
        `${tut(who, 'nutzt', 'nutzt')} die Heldenkraft.${seen ? ` Es ist: ${seen}.` : ''}`,
      )
    }
    case 'hero':
      return t(`The hero enters${lane}.`, `Die Heldenkarte kommt ins Spiel${lane}.`)
    case 'fort':
      return t(`A fort rises${lane}.`, `Eine Festung entsteht${lane}.`)
    case 'lane':
      return t(
        `Lane ${(event.lane ?? 0) + 1} is decided.`,
        `Bahn ${(event.lane ?? 0) + 1} ist entschieden.`,
      )
    default:
      return ''
  }
}
