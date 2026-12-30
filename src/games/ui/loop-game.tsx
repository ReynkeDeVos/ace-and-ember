import { cn } from 'cn'
import { DoorOpen, Eye, Footprints, NotebookPen } from 'lucide-react'
import { useState } from 'react'

import { CardBack, CardFace } from '#/components/card-face'
import { ActionPanel, ConfirmButton, GameFrame, ResultPanel } from '#/components/game-frame'
import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, newSeed, rankLabel, SUITS, type Card } from '#/games/cards'
import {
  canExplore,
  canLook,
  canMark,
  createLoop,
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
import { travels, withCardMotion } from '#/lib/motion'
import { getProfile, recordResult, saveGame, useProfile } from '#/lib/profile'

/** The farthest a number card reaches, so everything a walk can hit is on screen. */
const SIGHT = 11

const nameOf = (card: Card) => (card.rank === 0 ? 'the exit' : `the ${cardName(card)}`)

export function LoopGame() {
  const [state, setState] = useState(() => getProfile().saves.loop ?? createLoop(newSeed()))
  const best = useProfile()?.records.loop.best ?? null
  const over = state.phase !== 'playing'

  function play(action: LoopAction) {
    const result = playLoop(state, action)
    if (!result.ok) return
    const next = result.state
    const ended = next.phase !== 'playing'
    saveGame('loop', ended ? null : next)
    if (ended)
      recordResult('loop', next.phase === 'won', next.phase === 'won' ? next.loot.length : null)
    withCardMotion(() => setState(next))
  }
  function restart() {
    saveGame('loop', null)
    withCardMotion(() => setState(createLoop(newSeed())))
  }

  const walks = ([0, 1] as const)
    .filter((from) => !over && canExplore(state, from))
    .map((from) => ({
      from,
      steps: state.temple[from]?.card.rank ?? 0,
      lands: landingOf(state, from),
    }))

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
            onConfirm={restart}
          />
        )
      }
    >
      <TempleRing state={state} landings={walks.map((walk) => walk.lands)} />

      <div className="grid h-34 shrink-0 grid-cols-[1fr_1fr_auto] gap-3 px-4 short:h-28">
        {[0, 1].map((place) => (
          <Room
            key={place}
            room={state.temple[place]}
            label={place === 0 ? 'You are here' : 'Next'}
          />
        ))}
        <Notes state={state} onReturn={(cardId) => play({ type: 'return', cardId })} />
      </div>

      <ol
        aria-label="Rooms ahead"
        className="mt-3 grid h-17 shrink-0 grid-cols-9 gap-1 px-4 short:h-14"
      >
        {Array.from({ length: SIGHT - 2 }, (_, i) => i + 2).map((place) => {
          const room = state.temple[place]
          const target = walks.find((walk) => walk.lands === place)
          return (
            <li key={place} className="flex min-w-0 flex-col">
              <span
                className={cn(
                  'text-center text-sm leading-4 tabular-nums lining-nums',
                  target ? 'rounded-t-sm bg-paper font-extrabold text-ink' : 'text-paper-dim',
                )}
              >
                {place}
              </span>
              <span className={cn('min-h-0 flex-1', target && 'outline-3 outline-paper')}>
                {room && <SmallRoom room={room} />}
              </span>
            </li>
          )
        })}
      </ol>

      {over ? (
        <ResultPanel
          won={state.phase === 'won'}
          title={
            { won: 'You escaped', trapped: 'Trapped', stuck: 'Lost in the temple', playing: '' }[
              state.phase
            ]
          }
          actions={<Button onClick={restart}>New raid</Button>}
        >
          <p>
            {state.phase === 'won' && `You carry out ${state.loot.length} pieces of loot`}
            {state.phase === 'trapped' &&
              `You landed on ${nameOf(state.temple[0]?.card ?? { id: '', rank: 0, suit: null })}. All ${state.loot.length} pieces of loot are gone`}
            {state.phase === 'stuck' && 'There is no way forward from here'}
            {best !== null ? `. Your best haul is ${best}.` : '.'}
          </p>
        </ResultPanel>
      ) : (
        <ActionPanel hint={<LoopHint state={state} walks={walks} />}>
          {canLook(state) && (
            <Button onClick={() => play({ type: 'look' })}>
              <Eye /> Look around
            </Button>
          )}
          {walks.map(({ from, steps, lands }) => {
            const room = state.temple[lands]
            const deadly = !!room?.open && isTrap(room.card)
            return (
              <Button
                key={from}
                className="whitespace-nowrap"
                variant={deadly ? 'danger' : 'primary'}
                onClick={() => play({ type: 'explore', from })}
              >
                {walks.length === 1 && <Footprints />} Walk {steps}
              </Button>
            )
          })}
          {canMark(state) && (
            <Button variant="quiet" onClick={() => play({ type: 'mark' })}>
              <NotebookPen /> Mark
            </Button>
          )}
          {!canLook(state) && walks.length === 0 && <Button disabled>Put a note back</Button>}
        </ActionPanel>
      )}
    </GameFrame>
  )
}

function LoopHint({
  state,
  walks,
}: {
  state: LoopState
  walks: { from: number; steps: number; lands: number }[]
}) {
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

function Room({ room, label }: { room: TempleRoom | undefined; label: string }) {
  return (
    <div className="flex min-h-0 flex-col">
      <p className="text-base leading-5">{label}</p>
      <div
        className="min-h-0 flex-1"
        style={room && travels(room.card.id)}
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
      <span role="img" aria-label="Closed room" className="block size-full rounded-sm bg-mid" />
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
            className={cn('w-4', card.rank === 1 && SUIT_GLOW[card.suit])}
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
              style={travels(card.id)}
              onClick={() => onReturn(card.id)}
              className="flex items-center justify-center gap-2 rounded-sm bg-paper font-display text-2xl leading-none text-ink shadow-paper"
            >
              {rankLabel(card)}
              {card.suit && <SuitShape suit={card.suit} className="w-5" />}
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
  if (!open) return 'fill-mid'
  if (isTrap(card)) return 'fill-danger'
  if (isTrinket(card)) return 'fill-paper'
  return card.suit ? `${SUIT_GLOW[card.suit]} fill-current` : 'fill-white'
}

/** The whole temple as the ring it is. The player always stands at the top. */
function TempleRing({ state, landings }: { state: LoopState; landings: number[] }) {
  const count = state.temple.length
  const step = (2 * Math.PI) / count
  return (
    <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-2">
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
            {state.temple.map((room, i) => {
              const special = room.open && !isTrinket(room.card)
              const target = landings.includes(i)
              const outer = target ? 99 : special ? 95 : 90
              const inner = 70
              const from = (i - 0.42) * step
              const to = (i + 0.42) * step
              return (
                <path
                  key={room.card.id}
                  className={cn(roomColor(room), target && 'stroke-paper stroke-2')}
                  d={`M${point(from, inner)}L${point(from, outer)}L${point(to, outer)}L${point(to, inner)}z`}
                />
              )
            })}
            <path className="fill-light" d={`M${CENTER} -1l-8 -11h16z`} />
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center pt-[6cqmin]">
            <span className="font-display text-[25cqmin] leading-none lining-nums tabular-nums">
              {state.loot.length}
            </span>
            <span className="text-[8.5cqmin] leading-tight">loot</span>
            <span
              className="mt-[2cqmin] flex gap-[2cqmin]"
              aria-label={`${jewelsIn(state)} of 4 jewels`}
            >
              {SUITS.map((suit) => {
                const found = state.loot.some((card) => card.rank === 1 && card.suit === suit)
                return (
                  <SuitShape
                    key={suit}
                    suit={suit}
                    className={cn('w-[9cqmin]', found ? SUIT_GLOW[suit] : 'text-paper/25')}
                  />
                )
              })}
            </span>
          </span>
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
