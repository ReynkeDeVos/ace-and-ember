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
import { CardBack, CardFace } from '#/components/card-face'
import { Pile } from '#/components/deck'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, type Card } from '#/games/cards'
import {
  BANNER_POWERS,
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
import { travels } from '#/lib/motion'

import { cardsText, does, namesOf, Players, Waiting, type BoardProps } from './table-parts'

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
const RANK = [
  '',
  'Aces',
  'Twos',
  'Threes',
  'Fours',
  'Fives',
  'Sixes',
  'Sevens',
  'Eights',
  'Nines',
  'Tens',
  'Jacks',
  'Queens',
  'Kings',
]
const SIDE_INK = ['bg-glow-hearts', 'bg-glow-spades', 'bg-glow-clubs']

const roleOf = (view: Duel52View, rank: number) =>
  view.options.solo && (rank === 3 || rank === 4) ? VAMPIRE : ROLES[rank]!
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
  const [pick, setPick] = useState<Pick | null>(null)
  const [targets, setTargets] = useState<number[]>([])
  const { solo } = view.options
  /** Alone you play both sides, one after the other. */
  const actor = solo ? view.turn : view.me
  const side = sideOf(view, actor)
  const nameOf = solo ? (seat: number) => `Side ${seat + 1}` : namesOf(seats, view.me)
  const hand = sorted(actor === view.me ? view.hand : (view.glimpse ?? []))
  const active = moves.length > 0 && !result
  const prompt = moves[0]?.type
  const asking =
    active && ['discard', 'peek', 'move', 'next', 'fort', 'banner', 'bet'].includes(prompt ?? '')
  const units = view.lanes.flat(2)
  const unit = pick?.kind === 'unit' ? units.find(({ uid }) => uid === pick.uid) : undefined
  const card = pick?.kind === 'card' ? hand.find(({ id }) => id === pick.id) : undefined
  const hero = view.heroes[side]

  const own = moves.filter((move) =>
    asking
      ? true
      : pick?.kind === 'card'
        ? move.type === 'play' && move.cardId === pick.id
        : pick?.kind === 'unit'
          ? 'unit' in move &&
            move.type !== 'cast' &&
            (move.unit === pick.uid || (move.type === 'pair' && move.with === pick.uid))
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

  return (
    <>
      <Players
        seats={solo ? [0, 1].map((i) => ({ name: nameOf(i), online: true })) : seats}
        me={solo ? -1 : view.me}
        turn={result ? null : view.turn}
      >
        {(seat) => (
          <span className="flex items-center gap-1.5">
            <span className={cn('size-3 shrink-0 rounded-full', SIDE_INK[sideOf(view, seat)])} />
            {cardsText(view.handCounts[seat])}
            {solo && view.bet === seat && ', your bet'}
          </span>
        )}
      </Players>
      <Extras view={view} nameOf={nameOf} />
      {/* The banner of the Fours shows the hand of the other side for the rest of the turn. */}
      {!solo && view.glimpse && view.glimpse.length > 0 && (
        <ul aria-label="Their hand" className="flex h-16 shrink-0 justify-center gap-1 px-2 pb-2">
          {sorted(view.glimpse).map((c) => (
            <li key={c.id} aria-label={cardName(c)} className="aspect-[5/7] h-full">
              <CardFace card={c} game="duel52" />
            </li>
          ))}
        </ul>
      )}

      <div
        style={{ gridTemplateColumns: `repeat(${view.lanes.length}, minmax(0, 1fr))` }}
        className="grid min-h-0 flex-1 gap-1.5 px-2"
      >
        {view.lanes.map((sides, lane) => {
          const open = lanes.has(lane)
          return (
            <section
              // The lanes never change their places.
              // oxlint-disable-next-line react/no-array-index-key
              key={lane}
              aria-label={`Lane ${lane + 1}`}
              className="relative flex min-h-0 min-w-0 flex-col gap-1 rounded-card bg-black/30 p-1"
            >
              {order.map((s) => (
                <Troop
                  key={s}
                  view={view}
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
                  'flex h-6 shrink-0 items-center justify-center gap-1 truncate rounded-xs text-sm font-bold',
                  view.won[lane] === null || view.won[lane] === undefined
                    ? 'bg-paper/10 text-paper-dim'
                    : 'bg-light text-ink',
                )}
              >
                {view.won[lane] !== null && view.won[lane] !== undefined ? (
                  <>
                    <span className={cn('size-2.5 rounded-full', SIDE_INK[view.won[lane]])} /> Held
                  </>
                ) : view.shut[lane]?.[side] ? (
                  'Shut'
                ) : (
                  `Lane ${lane + 1}`
                )}
              </p>
              <Troop
                view={view}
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
                    'absolute inset-x-0 z-20 flex h-1/2 items-center justify-center rounded-card bg-light/25 text-lg font-extrabold outline-3 -outline-offset-3 outline-light',
                    side === sideOf(view, view.me) ? 'bottom-0' : 'top-0',
                  )}
                >
                  <span className="rounded-sm bg-light px-2 text-ink">Here</span>
                </button>
              )}
            </section>
          )
        })}
      </div>

      <div className="flex h-29 shrink-0 gap-2 px-2 pt-3 pb-2 short:h-22">
        {hero && hero.state !== 'gone' && (
          <button
            type="button"
            disabled={!active || asking}
            aria-pressed={pick?.kind === 'hero'}
            aria-label={`Your hero, ${ROLES[hero.card.rank]?.name}`}
            onClick={() => {
              reset()
              setPick(pick?.kind === 'hero' ? null : { kind: 'hero' })
            }}
            className={cn(
              'relative aspect-[5/7] h-full shrink-0 rounded-card outline-2 outline-accent',
              hero.state === 'used' && 'brightness-60',
              pick?.kind === 'hero' && '-translate-y-1.5 outline-4 outline-light',
            )}
          >
            <CardFace card={hero.card} game="duel52" />
            <PowerSign rank={hero.card.rank} />
          </button>
        )}
        <div
          data-pile="hand"
          style={{ gridTemplateColumns: `repeat(${Math.max(5, hand.length)}, minmax(0, 1fr))` }}
          className="grid min-w-0 flex-1 gap-1"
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
        <span className="flex shrink-0 flex-col items-center justify-center text-sm leading-tight">
          <Pile game="duel52" empty={view.deckCount === 0} className="mb-1 h-12 w-8.5" />
          {view.deckCount} left
        </span>
      </div>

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
              (pick?.kind === 'hero' && hero
                ? `${ROLES[hero.card.rank]?.name}: ${HERO_POWERS[hero.card.rank]}`
                : card
                  ? `${roleOf(view, card.rank).name}: ${roleOf(view, card.rank).power}`
                  : unit
                    ? aboutUnit(view, unit)
                    : ((view.actions === 3 || hasLooked(view)) &&
                        view.events.length > 0 &&
                        newsOf(view, nameOf)) ||
                      `${view.actions} ${view.actions === 1 ? 'action' : 'actions'} left.`)
            }
          >
            {attack ? (
              <Button variant="danger" onClick={() => play(attack)}>
                Attack{attack.targets.length > 1 ? ` ${attack.targets.length} cards` : ''}
              </Button>
            ) : pair ? (
              <Button variant="glow" onClick={() => play(pair)}>
                Pair them up
              </Button>
            ) : castUnit && lanes.size === 0 ? (
              <Button variant="accent" onClick={() => play(castUnit)}>
                Cast it
              </Button>
            ) : pick?.kind === 'hero' ? (
              <HeroButton view={view} moves={own} play={play} ready={lanes.size > 0} />
            ) : card ? (
              <Button disabled>{own.length > 0 ? 'Choose a lane' : 'No action left'}</Button>
            ) : flip ? (
              <Button onClick={() => play(flip)}>Turn it over</Button>
            ) : unit ? (
              <Button disabled>
                {attacks.length > 0 || pairs.length > 0
                  ? 'Tap a lit card'
                  : 'Nothing to do with it'}
              </Button>
            ) : (
              <Idle moves={moves} actions={view.actions} play={play} />
            )}
          </ActionPanel>
        ))}
    </>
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
  if (wait) return <Button onClick={() => play(wait)}>Nothing is possible, go on</Button>
  return (
    <>
      <Button disabled>
        {actions === 0 ? 'Your hero can still act' : `${actions} to go, choose a card`}
      </Button>
      {end && (
        <Button variant="quiet" onClick={() => play(end)}>
          End my turn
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
        Cast it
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
          Look at a fort
        </Button>
      )}
      <Button disabled>
        {state === 'used'
          ? 'Has cast in this turn'
          : moves.length === 0
            ? 'Not possible now'
            : ready
              ? 'Choose a lane'
              : moves.some((move) => move.type === 'cast' && move.cardId)
                ? 'Tap a card in your hand'
                : 'Tap a lit card'}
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
  const chosen = moves.find((move) => 'unit' in move && move.unit === target && target !== null)
  switch (first?.type) {
    case 'bet':
      return (
        <ActionPanel hint={notice ?? 'You play both sides fairly. Which one will win?'}>
          {moves.map(
            (move) =>
              move.type === 'bet' && (
                <Button key={move.side} variant="quiet" onClick={() => play(move)}>
                  Bet on {nameOf(move.side).toLowerCase()}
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
                  ? BANNER_POWERS[card.rank]
                  : 'No card of this number is left in the deck.'
                : 'Choose a hand card. Its number gets a banner and becomes stronger.'
              : 'Throw one card away.')
          }
        >
          <Button disabled={!move} onClick={() => move && play(move)}>
            {banner ? 'Raise this banner' : 'Throw it away'}
          </Button>
        </ActionPanel>
      )
    }
    case 'fort':
      return (
        <ActionPanel hint={notice ?? 'A fort rises for you. Which card do you want there?'}>
          {view.forts.map((unit) => (
            <Button
              key={unit.uid}
              variant="quiet"
              onClick={() => play({ type: 'fort', unit: unit.uid })}
            >
              {unit.card ? ROLES[unit.card.rank]?.name : 'Unknown'}
            </Button>
          ))}
        </ActionPanel>
      )
    case 'move': {
      return (
        <ActionPanel hint={notice ?? 'Your Queen calls. Who comes to her lane?'}>
          <Button variant="quiet" onClick={() => play({ type: 'move', unit: null })}>
            Nobody
          </Button>
          <Button disabled={!chosen} onClick={() => chosen && play(chosen)}>
            {chosen ? 'Bring this one' : 'Tap a lit card'}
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
            ((hasLooked(view) && newsOf(view, nameOf)) || 'Your Seer looks at one closed card.')
          }
        >
          {fort && !chosen && (
            <Button variant="quiet" onClick={() => play(fort)}>
              Look at a fort
            </Button>
          )}
          <Button disabled={!chosen} onClick={() => chosen && play(chosen)}>
            {chosen ? 'Look at it' : 'Tap a lit card'}
          </Button>
        </ActionPanel>
      )
    }
    default:
      return (
        <ActionPanel hint={notice ?? 'Several powers at once. Which one comes next?'}>
          <Button disabled={!chosen} onClick={() => chosen && play(chosen)}>
            {chosen ? 'This one next' : 'Tap a lit card'}
          </Button>
        </ActionPanel>
      )
  }
}

/** All cards of one side in a lane. More cards make each of them smaller. */
function Troop({
  view,
  side,
  units,
  mine = false,
  lit,
  pressed,
  disabled,
  onTouch,
}: {
  view: Duel52View
  side: number
  units: UnitView[]
  mine?: boolean
  lit: ReadonlySet<number>
  pressed: (uid: number) => boolean
  disabled: boolean
  onTouch: (uid: number) => void
}) {
  const columns = units.length > 6 ? 3 : units.length > 1 ? 2 : 1
  const rows = Math.ceil(units.length / columns)
  return (
    <div
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, ${columns === 1 ? '62%' : '1fr'}))`,
        gridTemplateRows: `repeat(${Math.max(1, rows)}, minmax(0, auto))`,
      }}
      className={cn(
        'grid min-h-0 flex-1 justify-center gap-1 p-0.5',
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
  const health = healthOf(view, side, unit)
  const asleep = unit.base && view.deckCount > 0
  const role = card && roleOf(view, card.rank)
  const happened = view.events.filter(
    (event) => event.uid === unit.uid || event.targets.includes(unit.uid),
  )
  const hurt = happened.some(({ type }) => type === 'hurt' || type === 'trap')
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={`${open && role ? role.name : card ? `Closed ${role?.name}` : 'Closed card'}, ${health - damage} of ${health} health${unit.frozen ? ', frozen' : ''}${asleep ? ', asleep' : ''}`}
      onClick={onTouch}
      className={cn(
        'relative card-place min-h-0 min-w-0 rounded-card transition-[translate] duration-200',
        lit && 'z-10 outline-3 outline-danger',
        pressed && 'z-10 outline-4 outline-light',
      )}
    >
      <span
        data-card={`u${unit.uid}`}
        data-from={`seat-${unit.owner}`}
        data-closed={open ? undefined : ''}
        style={travels(`u${unit.uid}`, 'monster')}
        className={cn('block size-full', hurt && 'animate-shake')}
      >
        {card && open ? (
          <span key="open" className="block size-full animate-turn">
            <CardFace card={card} game="duel52" />
          </span>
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
        <span className="absolute inset-x-0 -bottom-0.5 flex justify-center gap-0.5">
          {Array.from({ length: health }, (_, i) => (
            <Droplet
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              aria-hidden="true"
              className={cn(
                'size-4 stroke-ink stroke-2',
                i < health - damage ? 'fill-glow-hearts' : 'fill-ink/80',
              )}
            />
          ))}
        </span>
      )}
      <span className="absolute right-0.5 bottom-4 flex flex-col gap-0.5">
        {asleep && <State Icon={Moon} label="asleep" />}
        {unit.frozen && <State Icon={Snowflake} label="frozen" cold />}
        {unit.rushed && <State Icon={Hourglass} label="cannot turn over yet" />}
        {unit.pair !== null && <State Icon={Link2} label="paired" />}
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
        'flex size-5 items-center justify-center rounded-full',
        cold ? 'bg-glow-spades text-ink' : 'bg-ground text-light',
      )}
    >
      <Icon className="size-3.5" aria-label={label} />
    </span>
  )
}

function PowerSign({ rank, vampire = false }: { rank: number; vampire?: boolean }) {
  const Icon = vampire && (rank === 3 || rank === 4) ? Droplet : POWER_ICON[rank]
  return (
    Icon && (
      <span className="absolute bottom-1 left-1 flex size-5.5 items-center justify-center rounded-full bg-ink text-light">
        <Icon className="size-4" aria-hidden="true" />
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
        <span className="flex gap-2 px-3 pb-2 text-sm leading-tight">
          {sides.map((side) => (
            <span
              key={side}
              className="flex min-h-9 min-w-0 flex-1 items-center gap-1.5 rounded-sm bg-black/30 px-2"
            >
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
                      <Icon className="size-4.5" aria-label={ROLES[card.rank]?.name} />
                    </span>
                  )
                )
              })}
            </span>
          ))}
          {forts.length > 0 && (
            <span aria-label={`${forts.length} forts`} className="flex items-center gap-0.5">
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
                      aria-label={card ? ROLES[card.rank]?.name : 'closed'}
                    />
                  </span>
                )
              })}
            </span>
          )}
        </span>
      </DrawerTrigger>
      <DrawerContent
        title="Heroes and banners"
        footer={<DrawerClose render={<Button>Back to the table</Button>} />}
      >
        {sides.map((side) => {
          const hero = heroes[side]
          return (
            <section key={side} className="mt-5 text-lg">
              <h3 className="text-2xl">{nameOf(side)}</h3>
              {hero && (
                <p className="mt-1">
                  <strong>
                    Hero, {ROLES[hero.card.rank]?.name} (
                    {isWarrior(hero.card.rank) ? 'warrior' : 'mage'}):
                  </strong>{' '}
                  {HERO_POWERS[hero.card.rank]}
                </p>
              )}
              {banners[side]?.map((card) => (
                <p key={card.id} className="mt-1">
                  <strong>Banner of the {RANK[card.rank]}:</strong> {BANNER_POWERS[card.rank]}
                </p>
              ))}
            </section>
          )
        })}
        {forts.some(({ card }) => card) && (
          <p className="mt-5 text-lg">
            <strong>Forts you have seen:</strong>{' '}
            {forts.flatMap(({ card }) => (card ? [ROLES[card.rank]?.name] : [])).join(', ')}
          </p>
        )}
      </DrawerContent>
    </Drawer>
  )
}

function aboutUnit(view: Duel52View, unit: UnitView) {
  if (unit.base && view.deckCount > 0)
    return `Asleep until the draw pile is empty.${unit.card ? ` It is a ${ROLES[unit.card.rank]?.name}.` : ''}`
  if (!unit.card) return 'Nobody knows yet who this is.'
  const { name, power } = roleOf(view, unit.card.rank)
  if (unit.frozen) return `${name}, frozen for one turn.`
  if (unit.open && unit.attacks === 0) return `${name}. Has already attacked. ${power}`
  return `${name}: ${power}`
}

/** Whether the last move looked at a card, with a Seer or with the hero. */
function hasLooked(view: Duel52View) {
  return view.events.some(
    ({ type, card }) => type === 'peek' || (type === 'cast' && card?.rank === 4),
  )
}

/** What happened last, in one or two short sentences. */
export function newsOf(view: Duel52View, nameOf: (seat: number) => string) {
  const lines = view.events.map((event) => sentence(view, event, nameOf)).filter(Boolean)
  return lines.slice(-3).join(' ') || `${does(nameOf(view.turn), 'begin')}.`
}
function sentence(view: Duel52View, event: Duel52Event, nameOf: (seat: number) => string) {
  const who = nameOf(event.seat)
  const lane = event.lane === null ? '' : ` in lane ${event.lane + 1}`
  const unit = [...view.lanes.flat(2), ...view.forts].find(
    ({ uid }) => uid === (event.type === 'cast' ? event.targets[0] : event.uid),
  )
  const card = event.card ?? (unit?.open ? unit.card : null)
  const name = card ? `the ${roleOf(view, card.rank).name}` : 'a closed card'
  switch (event.type) {
    case 'play':
      return `${does(who, 'play')} a card${lane}.`
    case 'flip':
      return `${does(who, 'turn')} over ${name}.`
    case 'attack':
      return `${name.charAt(0).toUpperCase()}${name.slice(1)} attacks${lane}.`
    case 'killed':
      return `${name.charAt(0).toUpperCase()}${name.slice(1)} falls.`
    case 'trap':
      return 'It was a trap!'
    case 'bomb':
      return 'The trap explodes.'
    case 'pair':
      return `${does(who, 'form')} a pair${lane}.`
    case 'freeze':
      return `${cardsText(event.targets.length)} ${event.targets.length === 1 ? 'freezes' : 'freeze'}${lane}.`
    case 'heal':
      return `${does(who, 'heal')} ${cardsText(event.targets.length)}.`
    case 'move':
      return `${does(who, 'move')} a card to lane ${(event.lane ?? 0) + 1}.`
    case 'peek': {
      const seen = unit?.card && roleOf(view, unit.card.rank).name
      return `${does(who, 'look')} at a closed card.${seen ? ` It is the ${seen}.` : ''}`
    }
    case 'cast': {
      // Only a Seer lets you look, and only you see what lies there.
      const seen = event.card?.rank === 4 && unit?.card && roleOf(view, unit.card.rank).name
      return `${does(who, 'use')} the hero.${seen ? ` It is the ${seen}.` : ''}`
    }
    case 'hero':
      return `The hero enters${lane}.`
    case 'fort':
      return `A fort rises${lane}.`
    case 'lane':
      return `Lane ${(event.lane ?? 0) + 1} is decided.`
    default:
      return ''
  }
}
