import { cn } from 'cn'
import { Eye, Footprints, NotebookPen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { CardBack, CardFace } from '#/components/card-face'
import { HitFlash, useChange } from '#/components/change'
import { Deck } from '#/components/deck'
import { Ending, Hero, ToAllGames } from '#/components/ending'
import { ActionPanel, BackToTable, ConfirmButton, GameFrame } from '#/components/game-frame'
import { SUIT_GLOW, SUIT_INK, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, newSeed, SUITS, type Card } from '#/games/cards'
import { loopCues, type Cue } from '#/games/cues'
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
  landingOfNote,
  MAX_NOTES,
  playLoop,
  type LoopAction,
  type LoopState,
  type TempleRoom,
} from '#/games/loop'
import { loopTale } from '#/games/tales'
import { beatLength, isCalm } from '#/lib/beat'
import { useCoach, useCoachMoves } from '#/lib/coach'
import { t } from '#/lib/language'
import { changeWaits } from '#/lib/motion'
import { recordResult, saveGame, useProfile, useSavedGame } from '#/lib/profile'
import { ReplayContext, useReplay } from '#/lib/replay'
import { playCues } from '#/lib/sound'
import { useDeal } from '#/lib/use-deal'
import { useRounds } from '#/lib/use-rounds'

import { moveTemple, openRooms } from './loop-motion'

/** Rooms of the row that are on screen at once. The farthest walk of 10 still ends in view. */
const IN_VIEW = 9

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

const NO_CARD: Card = { id: '', rank: 0, suit: null }
const nameOf = (card: Card) =>
  card.rank === 0 ? t('the exit', 'der Ausgang') : t(`the ${cardName(card)}`, cardName(card))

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
  const over = state.phase !== 'playing'
  /** The last move in a few words. */
  const [told, setTold] = useState<string | null>(null)
  const replay = useReplay(state, () => told)
  const { shown } = replay
  const table = useRef<HTMLDivElement>(null)
  /** Cards are on their way. A second tap only makes them faster. */
  const [busy, setBusy] = useState(false)
  /** The player stands in a room with loot. A moment later it is taken and the temple moves up. */
  const [looting, setLooting] = useState<{
    next: LoopState
    taken: Cue[]
    played?: () => void
  } | null>(null)
  useEffect(() => {
    if (!looting) return
    const done = () => {
      playCues(looting.taken)
      flushSync(() => {
        looting.played?.()
        setState(looting.next)
        setTold(
          t(
            `You took ${nameOf(looting.next.loot.at(-1) ?? NO_CARD)}.`,
            `Deine Beute: ${nameOf(looting.next.loot.at(-1) ?? NO_CARD)}.`,
          ),
        )
        setLooting(null)
        setBusy(false)
      })
    }
    const timer = setTimeout(
      () => {
        if (table.current)
          void moveTemple(
            table.current,
            { shift: 1, leaves: '[data-loot]', moving: [['slide', 0]] },
            done,
          )
        else done()
      },
      isCalm() ? 500 : 240 + beatLength(),
    )
    return () => clearTimeout(timer)
  }, [looting, setState])

  function play(action: LoopAction) {
    const stage = table.current
    if (!stage || changeWaits() || busy || (coach && !coach.allows(action))) return
    const result = playLoop(state, action)
    if (!result.ok) return
    const next = coach ? coach.stack(result.state) : result.state
    const ended = next.phase !== 'playing'
    // Saved before anything moves, so a reload in between never loses the move.
    if (!coach) saveGame('loop', ended ? null : next)
    if (ended && !coach)
      recordResult('loop', next.phase === 'won', next.phase === 'won' ? next.loot.length : null)
    const loots = next.loot.length > state.loot.length
    setBusy(true)
    const { walking, moving, arriving } = loopCues(state, action, next)
    const show = (after: LoopState) => () => {
      if (!loots) playCues(arriving)
      flushSync(() => {
        setState(after)
        setTold(loopTale(state, action))
        // The coach goes on once the loot is taken.
        if (loots) setLooting({ next, taken: arriving, ...(coach && { played: coach.played }) })
        else {
          coach?.played()
          setBusy(false)
        }
      })
    }
    switch (action.type) {
      case 'look':
        void openRooms(stage, moving, show(next))
        break
      case 'mark':
        void moveTemple(
          stage,
          { shift: 1, leaves: `[data-note="${state.notes.length}"]`, moving },
          show(next),
        )
        break
      case 'return':
        void moveTemple(
          stage,
          { shift: -1, enters: `[data-note-card="${action.cardId}"]`, moving },
          show(next),
        )
        break
      case 'explore': {
        const steps = landingOf(state, action.from)
        const { temple } = state
        const reached = {
          ...state,
          temple: [...temple.slice(steps), ...temple.slice(0, steps)],
        }
        void moveTemple(
          stage,
          { shift: steps, chosen: action.from, walking, moving },
          show(loots ? reached : next),
        )
      }
    }
  }

  useCoachMoves((action) => {
    // The coach only plays moves of this game.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    play(action as LoopAction)
  })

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

  /** The notes that would end in a room. They wait while cards are on their way. */
  const notesTo = (place: number) =>
    over || busy ? [] : state.notes.filter((note) => landingOfNote(state, note) === place)

  return (
    <GameFrame
      game="loop"
      menu={
        !over && (
          <ConfirmButton
            label={t('Start a new raid', 'Neuen Raubzug beginnen')}
            title={t('Leave this temple?', 'Diesen Tempel verlassen?')}
            description={t(
              'The current raid is lost and does not count for your record.',
              'Der laufende Raubzug ist verloren und zählt nicht für deine Rekorde.',
            )}
            confirm={t('Start over', 'Neu beginnen')}
            onConfirm={onRestart}
          />
        )
      }
    >
      {shown.phase === 'trapped' && <HitFlash />}
      <div
        ref={table}
        className="relative flex min-h-0 flex-1 flex-col wide:grid wide:grid-cols-2 wide:grid-rows-[minmax(0,1fr)_auto]"
      >
        {dealt ? (
          <TempleRing state={shown} walks={walks} notesTo={notesTo} fresh={fresh} />
        ) : (
          <div className="relative min-h-0 flex-1">
            <Deck game="loop" />
          </div>
        )}

        <div className="grid h-42 shrink-0 grid-cols-[1fr_1fr_auto] gap-3 px-4 short:h-40 wide:h-72 wide:max-h-full wide:self-center">
          {([0, 1] as const).map((place) => (
            <Room
              key={place}
              place={place}
              room={dealt ? shown.temple[place] : undefined}
              label={
                place === 1
                  ? t('Next', 'Danach')
                  : looting
                    ? t('You loot this', 'Deine Beute')
                    : t('You are here', 'Hier stehst du')
              }
              walk={walks.find(({ from }) => from === place)}
              notes={notesTo(place)}
              onLook={over || !canLook(state) ? undefined : () => play({ type: 'look' })}
              onWalk={() => play({ type: 'explore', from: place })}
            />
          ))}
          <Notes
            state={shown}
            over={over}
            onReturn={(cardId) => play({ type: 'return', cardId })}
          />
        </div>

        <RoomsAhead
          temple={dealt ? shown.temple : []}
          walks={walks}
          notesTo={notesTo}
          fresh={fresh}
        />

        <span
          data-walker=""
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-40 flex size-9 items-center justify-center rounded-full bg-light text-ink opacity-0 shadow-lift"
        >
          <Footprints className="size-6" />
        </span>
      </div>

      {over ? (
        <ReplayContext value={{ ...replay, game: 'loop', counts: true }}>
          <Ending
            won={state.phase === 'won'}
            title={
              {
                won: t('You escaped', 'Du bist entkommen'),
                trapped: t('Trapped', 'In der Falle'),
                stuck: t('Lost in the temple', 'Im Tempel verirrt'),
                playing: '',
              }[state.phase]
            }
            last={
              {
                won: t(
                  'You reached the exit with all four jewels.',
                  'Du hast den Ausgang mit allen vier Juwelen erreicht.',
                ),
                trapped: t(
                  `You landed on ${nameOf(state.temple[0]?.card ?? NO_CARD)}.`,
                  `Du bist auf ${nameOf(state.temple[0]?.card ?? NO_CARD)} gelandet.`,
                ),
                stuck: t(
                  'No number to walk with and no notes left.',
                  'Keine Zahl zum Gehen und keine Notiz mehr.',
                ),
                playing: '',
              }[state.phase]
            }
            hero={<LoopHero state={state} />}
            actions={
              <>
                <ToAllGames />
                <Button size="large" onClick={onRestart}>
                  {t('New raid', 'Neuer Raubzug')}
                </Button>
              </>
            }
          >
            <p>
              {state.phase === 'won' &&
                t(
                  `You carry out ${state.loot.length} pieces of loot`,
                  `Du trägst ${state.loot.length} Beutestücke hinaus`,
                )}
              {state.phase !== 'won' &&
                (state.loot.length === 0
                  ? t('You had no loot yet', 'Du hattest noch keine Beute')
                  : t(`Loot lost: ${state.loot.length}`, `Verlorene Beute: ${state.loot.length}`))}
              {best !== null
                ? t(`. Your best haul is ${best}.`, `. Deine beste Beute: ${best}.`)
                : '.'}
            </p>
          </Ending>
        </ReplayContext>
      ) : (
        <div inert={!dealt} className="contents">
          {/* A second tap on the button that started the game must not play a move. */}
          <ActionPanel
            hint={
              looting ? (
                t(
                  `You take ${nameOf(looting.next.loot.at(-1) ?? NO_CARD)}.`,
                  `Du nimmst ${nameOf(looting.next.loot.at(-1) ?? NO_CARD)}.`,
                )
              ) : (
                <>
                  {replay.before && replay.before.loot.length < state.loot.length && (
                    <span className="block">{told}</span>
                  )}
                  <LoopHint state={state} walks={walks} />
                </>
              )
            }
          >
            {looting && <Button disabled>{t('Taking the loot', 'Beute wird genommen')}</Button>}
            {!looting && canLook(state) && (
              <Button disabled={busy} onClick={() => play({ type: 'look' })}>
                <Eye /> {t('Look around', 'Umsehen')}
              </Button>
            )}
            {walks.map(({ from, steps, look }) => (
              <Button
                key={from}
                size="small"
                variant={look.button}
                disabled={busy}
                onClick={() => play({ type: 'explore', from })}
              >
                {t(<>Walk {steps}</>, <>{steps} gehen</>)}
              </Button>
            ))}
            {!looting && canMark(state) && (
              <Button
                variant="quiet"
                size="small"
                disabled={busy}
                onClick={() => play({ type: 'mark' })}
              >
                <NotebookPen /> {t('Mark', 'Merken')}
              </Button>
            )}
            {!looting && !canLook(state) && walks.length === 0 && (
              <Button disabled>{t('Put a note back', 'Notiz zurücklegen')}</Button>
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
      const target = room?.open ? nameOf(room.card) : t('a closed room', 'ein verdeckter Raum')
      return (
        <span key={from} className="block">
          {t(
            <>
              {steps} steps to {target}
              {room?.open && isTrap(room.card) && ', a trap'}
            </>,
            <>
              {steps} Schritte: {target}
              {room?.open && isTrap(room.card) && ', eine Falle'}
            </>,
          )}
        </span>
      )
    })
  if (canLook(state))
    return t(
      'Your room is dark. Open it and the next one.',
      'Dein Raum ist dunkel. Decke ihn und den nächsten auf.',
    )
  return t(
    'No number to walk with. Tap a note to put it back on top.',
    'Keine Zahl zum Gehen. Tippe eine Notiz an, um sie wieder nach oben zu legen.',
  )
}

/**
 * Every room that comes after the two large ones. A finger moves the row to look ahead, and each
 * move brings it back to its beginning.
 */
function RoomsAhead({
  temple,
  walks,
  notesTo,
  fresh,
}: {
  temple: TempleRoom[]
  walks: Walk[]
  notesTo: (place: number) => Card[]
  fresh: boolean
}) {
  const row = useRef<HTMLDivElement>(null)
  return (
    <div
      ref={row}
      data-row=""
      // A row that scrolls has to be reachable by keyboard.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="group"
      aria-label={t('Rooms ahead', 'Räume vor dir')}
      onPointerMove={(event) => {
        // A finger scrolls by itself, a mouse has to pull.
        if (event.pointerType === 'mouse' && event.buttons === 1)
          row.current?.scrollBy({ left: -event.movementX })
      }}
      className="mt-1.5 h-22 shrink-0 touch-pan-x row-fade overflow-x-auto overscroll-x-contain pt-3.5 short:mt-1 short:h-18 short:pt-3 wide:col-span-2 wide:h-29 wide:pt-3.5"
    >
      <ol style={{ '--in-view': IN_VIEW }} className="flex h-full w-max gap-1.5 px-4">
        {temple.slice(2).map((room, i) => {
          const place = i + 2
          const target = walks.find(({ lands }) => lands === place)
          const notes = notesTo(place)
          return (
            <li
              key={room.card.id}
              style={{ '--place': Math.min(place, 12) * 4 }}
              className={cn(
                'room-width flex flex-col transition-[scale,opacity] duration-200 ease-paper',
                // A mark with more than one suit is wider than its room.
                notes.length > 0 && 'z-5',
                target
                  ? 'z-10 origin-bottom scale-114'
                  : walks.length > 0 && !room.open && notes.length === 0 && 'opacity-70',
              )}
            >
              <span
                className={cn(
                  'text-center leading-4 tabular-nums lining-nums',
                  fresh && 'animate-kindle',
                  target
                    ? `rounded-t-sm text-base font-extrabold text-ink outline-3 ${target.look.tag} ${target.look.line}`
                    : 'text-sm text-paper-dim',
                )}
              >
                {place}
              </span>
              <span
                data-place={place}
                data-lies=""
                className={cn(
                  'relative block min-h-0 flex-1 rounded-b-sm',
                  target && `outline-3 ${target.look.line} motion-safe:animate-beckon`,
                )}
              >
                <SmallRoom room={room} />
                <NoteMark notes={notes} />
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** The note itself, very small, on the room where it would end if it were put back on top. */
function NoteMark({ notes }: { notes: Card[] }) {
  const [note] = notes
  if (!note) return null
  return (
    <span
      role="img"
      aria-label={t(
        `Your note ${note.rank} would end here`,
        `Deine Notiz ${note.rank} würde hier enden`,
      )}
      className="absolute bottom-1 left-1/2 flex w-max -translate-x-1/2 items-center gap-px rounded-sm bg-paper px-1 text-sm leading-4 font-extrabold text-ink lining-nums tabular-nums outline-2 outline-ink"
    >
      {note.rank}
      {/* Equal numbers end in the same room. */}
      {notes.map(
        ({ id, suit }) =>
          suit && <SuitShape key={id} suit={suit} className={cn('w-2.5', SUIT_INK[suit])} />,
      )}
    </span>
  )
}

function Room({
  place,
  room,
  label,
  walk,
  notes,
  onLook,
  onWalk,
}: {
  place: number
  room: TempleRoom | undefined
  label: string
  /** The walk that this card allows. */
  walk: Walk | undefined
  notes: Card[]
  /** Present while a dark room can be opened. */
  onLook: (() => void) | undefined
  onWalk: () => void
}) {
  // The big card does the same as its button below.
  const onTouch = walk ? onWalk : room?.open === false ? onLook : undefined
  return (
    <div className="flex min-h-0 flex-col">
      <p className="mb-1 text-base leading-5">{label}</p>
      <button
        type="button"
        disabled={!onTouch}
        aria-label={room?.open ? cardName(room.card) : t('Closed room', 'Verdeckter Raum')}
        onClick={onTouch}
        className="min-h-0 flex-1 rounded-card"
      >
        <span
          data-place={place}
          data-lies=""
          data-closed={room?.open ? undefined : ''}
          className={cn(
            'relative block size-full rounded-card',
            walk && `outline-4 ${walk.look.line}`,
          )}
        >
          {room &&
            (room.open ? <CardFace card={room.card} game="loop" /> : <CardBack game="loop" />)}
          <NoteMark notes={notes} />
        </span>
      </button>
    </div>
  )
}

function SmallRoom({ room: { card, open } }: { room: TempleRoom }) {
  if (!open)
    return (
      <span role="img" aria-label={t('Closed room', 'Verdeckter Raum')} className="block size-full">
        <CardBack game="loop" />
      </span>
    )
  return (
    <span role="img" aria-label={cardName(card)} className="relative block size-full">
      <CardFace card={card} game="loop" />
      {isTrap(card) && (
        <span className="absolute inset-0 rounded-card bg-danger/35 inset-ring-3 inset-ring-danger" />
      )}
    </span>
  )
}

function Notes({
  state,
  over,
  onReturn,
}: {
  state: LoopState
  over: boolean
  onReturn: (cardId: string) => void
}) {
  return (
    <div className="flex min-h-0 w-24 flex-col">
      <p className="mb-1 text-base leading-5">{t('Notes', 'Notizen')}</p>
      <div className="grid min-h-0 flex-1 grid-rows-3 gap-1">
        {Array.from({ length: MAX_NOTES }, (_, place) => {
          const card = state.notes[place]
          return card ? (
            <button
              key={card.id}
              type="button"
              data-note={place}
              disabled={over}
              aria-label={t(
                `Put the ${cardName(card)} back on top`,
                `${cardName(card)} wieder nach oben legen`,
              )}
              onClick={() => onReturn(card.id)}
              className="min-h-0"
            >
              <span data-note-card={card.id} className="block size-full">
                <CardFace card={card} game="loop" />
              </span>
            </button>
          ) : (
            <span
              // An empty line of the notes is known by its place.
              // oxlint-disable-next-line react/no-array-index-key
              key={`empty-${place}`}
              data-note={place}
              className="rounded-card bg-panel"
            />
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

/** The suit of a jewel or the gate of the exit, upright on the outside of the ring. */
function RingSign({ room: { card, open }, angle }: { room: TempleRoom; angle: number }) {
  if (!open || card.rank > 1) return null
  const box = { x: -6, y: -6, width: 12, height: 12 }
  return (
    <g transform={`rotate(${angle} ${CENTER} ${CENTER}) translate(${CENTER} -7) rotate(${-angle})`}>
      <g data-upright="">
        {card.suit ? (
          <SuitShape suit={card.suit} className={SUIT_GLOW[card.suit]} {...box} />
        ) : (
          <svg viewBox="0 0 24 24" {...box}>
            <path
              className="fill-white"
              fillRule="evenodd"
              d="M3 18V10a9 9 0 0 1 18 0v8h3v5H0v-5zM9 18h6v-7a3 3 0 0 0-6 0z"
            />
          </svg>
        )}
      </g>
    </g>
  )
}

/** The whole temple as the ring it is. The player always stands at the top. */
function TempleRing({
  state,
  walks,
  notesTo,
  fresh,
}: {
  state: LoopState
  walks: Walk[]
  notesTo: (place: number) => Card[]
  fresh: boolean
}) {
  const loot = useChange(state.loot.length)
  const count = state.temple.length
  const step = (2 * Math.PI) / count
  return (
    <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-2">
      <Drawer>
        <DrawerTrigger
          aria-label={t('See every room of the temple', 'Alle Räume des Tempels ansehen')}
          className="@container-size relative aspect-square h-full max-h-72 wide:h-auto wide:max-h-full wide:w-full wide:max-w-104"
        >
          <svg
            // Room for the arrow and the signs all around the ring.
            viewBox={`-13 -13 ${SIZE + 26} ${SIZE + 26}`}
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
            <g data-ring={count} className="origin-[100px_100px]">
              <g>
                {state.temple.map((room, i) => {
                  // Jewels and the exit stand out. A trap is red, which says enough.
                  const special = room.open && !isTrinket(room.card) && !isTrap(room.card)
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
              {/* In a group of its own. Redact mixes up two lists with equal keys in one parent. */}
              <g>
                {state.temple.map(
                  // The arrow takes the first place, and the large card below shows that room.
                  (room, i) =>
                    i > 0 && <RingSign key={room.card.id} room={room} angle={(360 * i) / count} />,
                )}
              </g>
            </g>
            {/* A dot inside the ring for every room that a note would reach. */}
            {state.temple.map(
              ({ card }, i) =>
                notesTo(i).length > 0 && (
                  <circle
                    key={card.id}
                    className="fill-paper"
                    cx={CENTER}
                    cy={CENTER - 65}
                    r="2.2"
                    transform={`rotate(${(360 * i) / count} ${CENTER} ${CENTER})`}
                  />
                ),
            )}
            <path className="fill-light" d={`M${CENTER} -1l-8 -11h16z`} />
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              key={loot.times}
              className={cn(
                'font-display text-[25cqmin] leading-none lining-nums tabular-nums',
                loot.by > 0 && 'animate-pop',
              )}
            >
              {state.loot.length}
            </span>
            <span className="text-[8.5cqmin] leading-tight">{t('loot', 'Beute')}</span>
            <span
              className="mt-[2cqmin] flex gap-[2cqmin]"
              aria-label={t(`${jewelsIn(state)} of 4 jewels`, `${jewelsIn(state)} von 4 Juwelen`)}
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
          {/* Loot flies to this place and is gone. */}
          <span
            data-loot=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-auto h-[14cqmin] w-[10cqmin]"
          />
        </DrawerTrigger>
        <DrawerContent
          title={t('The whole temple', 'Der ganze Tempel')}
          description={t(
            `${count} rooms in walking order. You stand on the first one.`,
            `${count} Räume in Laufrichtung. Du stehst auf dem ersten.`,
          )}
          footer={<BackToTable />}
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
