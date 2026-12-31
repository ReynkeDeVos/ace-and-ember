import { cn } from 'cn'
import { DoorOpen, Eye, NotebookPen } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'

import { CardBack, CardFace } from '#/components/card-face'
import { HitFlash, useChange } from '#/components/change'
import { Deck } from '#/components/deck'
import { Ending, Hero, ToAllGames } from '#/components/ending'
import { ActionPanel, ConfirmButton, GameFrame } from '#/components/game-frame'
import { SUIT_GLOW, SUIT_INK, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, newSeed, rankLabel, SUITS, type Card } from '#/games/cards'
import { loopCues } from '#/games/cues'
import {
  canExplore,
  canLook,
  canMark,
  createLoop,
  isJewel,
  isTrap,
  isTrinket,
  jewelsIn,
  landingOf,
  MAX_NOTES,
  playLoop,
  type LoopAction,
  type LoopState,
  type TempleRoom,
} from '#/games/loop'
import { beatLength, isCalm } from '#/lib/beat'
import { useCoach } from '#/lib/coach'
import { changeWaits, travels, withCardMotion } from '#/lib/motion'
import { recordResult, saveGame, useProfile, useSavedGame } from '#/lib/profile'
import { playCues } from '#/lib/sound'
import { useDeal } from '#/lib/use-deal'
import { useRounds } from '#/lib/use-rounds'

/** The farthest a number card reaches, so everything a walk can hit is on screen. */
const SIGHT = 11

/** A longer walk takes a little longer, but never long. */
const pace = (steps: number): CSSProperties => ({
  '--steps': steps,
  '--walk': `${140 + steps * 28}ms`,
})

/** Each walk has one colour: on its card, on the room where it ends and on its button. */
const WALKS = [
  { button: 'glow', tag: 'bg-light', line: 'outline-light', slab: 'stroke-light' },
  {
    button: 'cool',
    tag: 'bg-glow-spades',
    line: 'outline-glow-spades',
    slab: 'stroke-glow-spades',
  },
] as const
const DEADLY = {
  button: 'danger',
  tag: 'bg-danger text-white',
  line: 'outline-danger',
  slab: 'stroke-danger',
} as const

interface Walk {
  from: 0 | 1
  steps: number
  lands: number
  look: (typeof WALKS)[number] | typeof DEADLY
}

const nameOf = (card: Card) => (card.rank === 0 ? 'the exit' : `the ${cardName(card)}`)

export function LoopGame() {
  const [raid, restart] = useRounds('loop')
  return <Raid key={raid} onRestart={restart} />
}

function Raid({ onRestart }: { onRestart: () => void }) {
  const coach = useCoach()
  const [state, setState] = useSavedGame('loop', () => createLoop(newSeed()))
  /** Nobody has looked into a room yet. */
  const fresh = !state.temple.some(({ open }) => open) && state.temple.length === 53
  const dealt = useDeal(fresh)
  const best = useProfile()?.records.loop.best ?? null
  /** The last walk. The ring and the rooms ahead replay it, so the way stays visible. */
  const [walk, setWalk] = useState({ steps: 0, times: 0 })
  /** The rooms that were opened just now. They turn over instead of passing by. */
  const [turned, setTurned] = useState<string[]>([])
  const over = state.phase !== 'playing'
  /** The player stands in a room with loot. A moment later it is taken and the temple moves up. */
  const [looting, setLooting] = useState<LoopState | null>(null)
  useEffect(() => {
    if (!looting) return
    const timer = setTimeout(
      () =>
        withCardMotion(() => {
          setState(looting)
          setLooting(null)
        }),
      isCalm() ? 500 : 560 + beatLength(),
    )
    return () => clearTimeout(timer)
  }, [looting, setState])

  function play(action: LoopAction) {
    if (changeWaits() || looting || (coach && !coach.allows(action))) return
    const result = playLoop(state, action)
    if (!result.ok) return
    const next = result.state
    playCues(loopCues(state, action, next))
    const ended = next.phase !== 'playing'
    if (!coach) saveGame('loop', ended ? null : next)
    if (ended && !coach)
      recordResult('loop', next.phase === 'won', next.phase === 'won' ? next.loot.length : null)
    const steps = action.type === 'explore' ? landingOf(state, action.from) : 0
    const loots = next.loot.length > state.loot.length
    const closed = state.temple.slice(0, 2).filter((room) => !room.open)
    withCardMotion(
      () => {
        coach?.played()
        if (loots) {
          const { temple } = state
          setState({ ...state, temple: [...temple.slice(steps), ...temple.slice(0, steps)] })
          setLooting(next)
        } else setState(next)
        setTurned(action.type === 'look' ? closed.map((room) => room.card.id) : [])
        if (steps) setWalk({ steps, times: walk.times + 1 })
      },
      steps ? 'walk' : undefined,
    )
  }

  const walks = ([0, 1] as const)
    .filter((from) => !over && !looting && canExplore(state, from))
    .map((from): Walk => {
      const lands = landingOf(state, from)
      const room = state.temple[lands]
      const deadly = !!room?.open && isTrap(room.card)
      const steps = state.temple[from]?.card.rank ?? 0
      return { from, steps, lands, look: deadly ? DEADLY : WALKS[from] }
    })
    // Two equal numbers are the same walk.
    .filter(({ steps }, i, all) => all.findIndex((other) => other.steps === steps) === i)

  return (
    <GameFrame
      game="loop"
      menu={
        !over && (
          <ConfirmButton
            label="Start a new raid"
            title="Leave this temple?"
            description="The current raid is lost and does not count for your record."
            confirm="Start over"
            onConfirm={onRestart}
          />
        )
      }
    >
      {state.phase === 'trapped' && <HitFlash />}
      {dealt ? (
        <TempleRing state={state} walks={walks} walk={walk} fresh={fresh} />
      ) : (
        <div className="relative min-h-0 flex-1">
          <Deck game="loop" />
        </div>
      )}

      <div className="grid h-42 shrink-0 grid-cols-[1fr_1fr_auto] gap-3 px-4 short:h-40">
        {[0, 1].map((place) => (
          <Room
            key={place}
            room={dealt ? state.temple[place] : undefined}
            fresh={fresh}
            turned={turned}
            label={place === 1 ? 'Next' : looting ? 'You loot this' : 'You are here'}
            walk={walks.find(({ from }) => from === place)}
          />
        ))}
        <Notes state={state} onReturn={(cardId) => play({ type: 'return', cardId })} />
      </div>

      <ol
        aria-label="Rooms ahead"
        className="mt-4 grid h-18 shrink-0 grid-cols-9 gap-1.5 px-4 short:mt-3 short:h-15"
      >
        {Array.from({ length: SIGHT - 2 }, (_, i) => i + 2).map((place) => {
          const room = state.temple[place]
          const target = walks.find(({ lands }) => lands === place)
          return (
            <li
              key={place}
              style={{ '--place': place * 4 }}
              className={cn(
                'flex min-w-0 flex-col transition-[scale,opacity] duration-200 ease-paper',
                target ? 'z-10 origin-bottom scale-118' : walks.length > 0 && 'opacity-60',
                fresh && (dealt ? 'animate-kindle' : 'opacity-0'),
              )}
            >
              <span
                className={cn(
                  'text-center leading-4 tabular-nums lining-nums',
                  target
                    ? `rounded-t-sm text-base font-extrabold text-ink outline-3 ${target.look.tag} ${target.look.line}`
                    : 'text-sm text-paper-dim',
                )}
              >
                {place}
              </span>
              <span
                className={cn(
                  'relative min-h-0 flex-1 rounded-b-sm',
                  target && `outline-3 ${target.look.line} motion-safe:animate-beckon`,
                )}
              >
                {room && dealt && (
                  <span
                    // The room that is reached rises above all others.
                    style={travels(room.card.id, 'room', ...(target ? ['reached'] : []))}
                    className="block size-full"
                  >
                    <SmallRoom room={room} />
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ol>

      {over ? (
        <Ending
          won={state.phase === 'won'}
          title={
            { won: 'You escaped', trapped: 'Trapped', stuck: 'Lost in the temple', playing: '' }[
              state.phase
            ]
          }
          last={
            { won: 'The way out.', trapped: 'A trap!', stuck: 'No way forward.', playing: '' }[
              state.phase
            ]
          }
          hero={<LoopHero state={state} />}
          actions={
            <>
              <ToAllGames />
              <Button size="large" onClick={onRestart}>
                New raid
              </Button>
            </>
          }
        >
          <p>
            {state.phase === 'won' && `You carry out ${state.loot.length} pieces of loot`}
            {state.phase === 'trapped' &&
              `You landed on ${nameOf(state.temple[0]?.card ?? { id: '', rank: 0, suit: null })}. ${state.loot.length === 0 ? 'You had no loot yet' : `Your loot of ${state.loot.length} is gone`}`}
            {state.phase === 'stuck' && 'There is no way forward from here'}
            {best !== null ? `. Your best haul is ${best}.` : '.'}
          </p>
        </Ending>
      ) : (
        <div inert={!dealt} className="contents">
          {/* A second tap on the button that started the game must not play a move. */}
          <ActionPanel
            hint={
              looting ? (
                `You take ${nameOf(looting.loot.at(-1) ?? { id: '', rank: 0, suit: null })}.`
              ) : (
                <LoopHint state={state} walks={walks} />
              )
            }
          >
            {looting && <Button disabled>Taking the loot</Button>}
            {!looting && canLook(state) && (
              <Button onClick={() => play({ type: 'look' })}>
                <Eye /> Look around
              </Button>
            )}
            {walks.map(({ from, steps, look }) => (
              <Button
                key={from}
                variant={look.button}
                onClick={() => play({ type: 'explore', from })}
              >
                Walk {steps}
              </Button>
            ))}
            {!looting && canMark(state) && (
              <Button variant="quiet" onClick={() => play({ type: 'mark' })}>
                <NotebookPen /> Mark
              </Button>
            )}
            {!looting && !canLook(state) && walks.length === 0 && (
              <Button disabled>Put a note back</Button>
            )}
          </ActionPanel>
        </div>
      )}
    </GameFrame>
  )
}

/** The four jewels of a good raid, or the room where it ended. */
function LoopHero({ state }: { state: LoopState }) {
  const room = state.temple[0]
  if (state.phase !== 'won')
    return (
      <Hero won={false}>
        {room?.open ? (
          <CardFace card={room.card} game="loop" className="shadow-lift" />
        ) : (
          <CardBack game="loop" className="shadow-lift" />
        )}
      </Hero>
    )
  return (
    <div className="grid h-full grid-cols-2 grid-rows-2 gap-3">
      {state.loot.filter(isJewel).map((card) => (
        <span key={card.id} className="aspect-[5/7] h-full min-h-0">
          <CardFace card={card} game="loop" className="shadow-lift" />
        </span>
      ))}
    </div>
  )
}

function LoopHint({ state, walks }: { state: LoopState; walks: Walk[] }) {
  if (walks.length > 0)
    return walks.map(({ from, steps, lands }) => {
      const room = state.temple[lands]
      const target = room?.open ? nameOf(room.card) : 'a closed room'
      return (
        <span key={from} className="block">
          Walk {steps} lands on {target}
          {room?.open && isTrap(room.card) && ', a trap'}
        </span>
      )
    })
  if (canLook(state)) return 'Your room is dark. Open it and the next one.'
  return 'No number to walk with. Tap a note to put it back on top.'
}

function Room({
  room,
  fresh,
  turned,
  label,
  walk,
}: {
  room: TempleRoom | undefined
  /** Dealt from the deck, not passed on a walk. */
  fresh: boolean
  turned: string[]
  label: string
  /** The walk that this card allows. */
  walk: Walk | undefined
}) {
  return (
    <div className="flex min-h-0 flex-col">
      <p className="text-base leading-5">{label}</p>
      <div
        className={cn('min-h-0 flex-1 rounded-card', walk && `outline-4 ${walk.look.line}`)}
        data-card={fresh ? room?.card.id : undefined}
        data-closed={room?.open ? undefined : ''}
        style={
          room && travels(room.card.id, 'room', ...(turned.includes(room.card.id) ? ['turns'] : []))
        }
        aria-label={room?.open ? cardName(room.card) : 'Closed room'}
        role="img"
      >
        {room && (room.open ? <CardFace card={room.card} game="loop" /> : <CardBack game="loop" />)}
      </div>
    </div>
  )
}

function SmallRoom({ room }: { room: TempleRoom }) {
  if (!room.open)
    return (
      <span
        role="img"
        aria-label="Closed room"
        className="block size-full rounded-sm bg-[url(/art/loop/back.webp)] bg-cover bg-center shadow-paper"
      />
    )
  const { card } = room
  return (
    <span
      role="img"
      aria-label={cardName(card)}
      className={cn(
        'flex size-full flex-col items-center justify-center rounded-sm',
        isTrap(card) ? 'bg-danger text-white' : 'bg-paper text-ink',
        card.rank === 1 && 'bg-ground text-paper',
      )}
    >
      {card.suit ? (
        <>
          <span className="font-display text-xl leading-5">{rankLabel(card)}</span>
          <SuitShape
            suit={card.suit}
            className={cn(
              'w-4',
              card.rank === 1 ? SUIT_GLOW[card.suit] : !isTrap(card) && SUIT_INK[card.suit],
            )}
          />
        </>
      ) : (
        <DoorOpen className="size-6" />
      )}
    </span>
  )
}

function Notes({ state, onReturn }: { state: LoopState; onReturn: (cardId: string) => void }) {
  return (
    <div className="flex min-h-0 w-24 flex-col">
      <p className="text-base leading-5">Notes</p>
      <div className="grid min-h-0 flex-1 grid-rows-3 gap-1">
        {Array.from({ length: MAX_NOTES }, (_, place) => {
          const card = state.notes[place]
          return card ? (
            <button
              key={card.id}
              type="button"
              disabled={state.phase !== 'playing'}
              aria-label={`Put the ${cardName(card)} back on top`}
              onClick={() => onReturn(card.id)}
              className="min-h-0"
            >
              <span
                style={travels(card.id)}
                className="flex size-full items-center justify-center gap-2 rounded-sm bg-paper font-display text-2xl leading-none text-ink shadow-paper"
              >
                {rankLabel(card)}
                {card.suit && <SuitShape suit={card.suit} className="w-5" />}
              </span>
            </button>
          ) : (
            <span key={place} className="rounded-sm bg-panel" />
          )
        })}
      </div>
    </div>
  )
}

const SIZE = 200
const CENTER = SIZE / 2
const point = (angle: number, radius: number) =>
  `${(CENTER + radius * Math.sin(angle)).toFixed(2)} ${(CENTER - radius * Math.cos(angle)).toFixed(2)}`

function roomColor({ open, card }: TempleRoom) {
  if (!open) return ''
  if (isTrap(card)) return 'fill-danger'
  if (isTrinket(card)) return 'fill-paper'
  return card.suit ? `${SUIT_GLOW[card.suit]} fill-current` : 'fill-white'
}

/** The whole temple as the ring it is. The player always stands at the top. */
function TempleRing({
  state,
  walks,
  walk,
  fresh,
}: {
  state: LoopState
  walks: Walk[]
  walk: { steps: number; times: number }
  fresh: boolean
}) {
  const loot = useChange(state.loot.length)
  const found = state.loot.at(-1)
  const count = state.temple.length
  const step = (2 * Math.PI) / count
  return (
    <div
      style={pace(walk.steps)}
      className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-2"
    >
      <Drawer>
        <DrawerTrigger
          aria-label="See every room of the temple"
          className="ring-size relative aspect-square h-full max-h-72"
        >
          <svg
            viewBox={`0 -12 ${SIZE} ${SIZE + 12}`}
            aria-hidden="true"
            className="size-full overflow-visible"
          >
            <defs>
              {/* The light behind the ring shows through the joints between the slabs. */}
              <radialGradient
                id="ring-light"
                gradientUnits="userSpaceOnUse"
                cx={CENTER}
                cy={CENTER}
                r="98"
              >
                <stop offset="0.68" className="[stop-color:var(--color-accent)] [stop-opacity:0]" />
                <stop offset="0.72" className="[stop-color:var(--color-glow-diamonds)]" />
                <stop offset="0.9" className="[stop-color:var(--color-accent)]" />
                <stop offset="1" className="[stop-color:var(--color-accent)] [stop-opacity:0]" />
              </radialGradient>
              <pattern
                id="ring-slab"
                patternUnits="userSpaceOnUse"
                x="94"
                y="8"
                width="12"
                height="24"
              >
                <image href="/art/loop/back.webp" x="-6" y="-3" width="24" height="34" />
                <rect width="12" height="24" fill="var(--color-accent)" opacity="0.6" />
              </pattern>
            </defs>
            <circle cx={CENTER} cy={CENTER} r="98" fill="url(#ring-light)" />
            <g
              key={walk.times}
              style={{ '--turn': `${(360 * walk.steps) / count}deg` }}
              className={cn('origin-[100px_100px]', walk.times > 0 && 'animate-walk')}
            >
              {state.temple.map((room, i) => {
                const special = room.open && !isTrinket(room.card)
                const target = walks.find(({ lands }) => lands === i)
                const outer = target ? 99 : special ? 95 : 90
                const inner = 70
                const half = 0.42 * step
                return (
                  <path
                    key={room.card.id}
                    style={{ '--place': i }}
                    className={cn(
                      roomColor(room),
                      target && `stroke-3 ${target.look.slab}`,
                      fresh && 'animate-kindle',
                    )}
                    fill="url(#ring-slab)"
                    transform={`rotate(${(360 * i) / count} ${CENTER} ${CENTER})`}
                    d={`M${point(-half, inner)}L${point(-half, outer)}L${point(half, outer)}L${point(half, inner)}z`}
                  />
                )
              })}
            </g>
            <path className="fill-light" d={`M${CENTER} -1l-8 -11h16z`} />
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center pt-[6cqmin]">
            <span
              key={loot.times}
              className={cn(
                'font-display text-[25cqmin] leading-none lining-nums tabular-nums',
                loot.by > 0 && 'animate-pop',
              )}
            >
              {state.loot.length}
            </span>
            <span className="text-[8.5cqmin] leading-tight">loot</span>
            <span
              className="mt-[2cqmin] flex gap-[2cqmin]"
              aria-label={`${jewelsIn(state)} of 4 jewels`}
            >
              {SUITS.map((suit) => {
                const owned = state.loot.some((card) => card.rank === 1 && card.suit === suit)
                return (
                  <SuitShape
                    key={suit}
                    suit={suit}
                    className={cn(
                      'w-[9cqmin]',
                      owned ? `${SUIT_GLOW[suit]} animate-pop` : 'text-paper/45',
                    )}
                  />
                )
              })}
            </span>
          </span>
          {loot.by > 0 && found && (
            <span
              key={found.id}
              aria-hidden="true"
              // The loot flies to this place and is gone.
              style={travels(found.id, 'looted')}
              className="pointer-events-none absolute inset-0 m-auto h-[14cqmin] w-[10cqmin]"
            />
          )}
        </DrawerTrigger>
        <DrawerContent
          title="The whole temple"
          description={`${count} rooms in walking order. You stand on the first one.`}
          footer={<DrawerClose render={<Button>Back to the table</Button>} />}
        >
          <ol className="mt-4 grid grid-cols-8 gap-1.5">
            {state.temple.map((room, i) => (
              <li key={room.card.id} className="flex h-16 flex-col">
                <span className="text-center text-sm leading-4 text-paper-dim lining-nums tabular-nums">
                  {i}
                </span>
                <span className="min-h-0 flex-1">
                  <SmallRoom room={room} />
                </span>
              </li>
            ))}
          </ol>
        </DrawerContent>
      </Drawer>
    </div>
  )
}
