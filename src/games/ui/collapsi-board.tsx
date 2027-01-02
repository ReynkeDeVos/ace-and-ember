import { cn } from 'cn'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { ActionPanel } from '#/components/game-frame'
import { SUIT_INK, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { rankLabel } from '#/games/cards'
import {
  hasWalked,
  DIRECTIONS,
  reach,
  stepsOf,
  TARGET,
  type CollapsiAction,
  type CollapsiView,
  type Tile,
} from '#/games/collapsi'
import { beatLength, isCalm } from '#/lib/beat'
import { useCoach } from '#/lib/coach'
import { spoken, t } from '#/lib/language'

import { does, tut, you, namesOf, Players, Waiting, type BoardProps } from './table-parts'
import { TurnSheet } from './turn-sheet'

const ARROW = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight }
const DIRECTIONS_DE = {
  up: 'nach oben',
  down: 'nach unten',
  left: 'nach links',
  right: 'nach rechts',
}
/** Seen from the other side of the device. */
const FLIPPED = { up: 'down', down: 'up', left: 'right', right: 'left' } as const
export const PAWNS = spoken(() => [
  t('Fox', 'Fuchs'),
  t('Owl', 'Eule'),
  t('Frog', 'Frosch'),
  t('Hedgehog', 'Igel'),
])
export const pawnArt = (seat: number) => `/art/collapsi/pawn-${seat + 1}.webp`

export function CollapsiBoard({
  view: now,
  winner: champion,
  moves,
  seats,
  notice,
  onAction,
  seating,
  result,
}: BoardProps<CollapsiView, CollapsiAction>) {
  const [picked, setPicked] = useState<{ round: number; from: number | null; tile: number } | null>(
    null,
  )
  const [view, walking] = useWalkFirst(now)
  /** Around one device nobody is "you". */
  const me = seating ? -1 : view.me
  const nameOf = namesOf(seats, me)
  const coach = useCoach()
  const across = seating === 'across'
  /** The round is over, so the table belongs to everybody again. */
  const rests = !!result || view.step === 'scored'
  const facing = useFacing(now, rests || !seating ? 0 : view.turn)
  const turned = across && facing === 1
  // Nobody moves for the next one with a second tap, before the table has turned to them.
  const mine = moves.length > 0 && !result && (!seating || facing === view.turn)
  const at = view.pawns[view.me] ?? null
  const steps = at === null ? 0 : stepsOf(view.tiles[at]!)
  const ways = mine && view.step === 'move' ? reach(view, view.me) : new Map<number, number[]>()
  // The next ways only fit once the line has slid.
  const free = new Set(
    walking ? [] : moves.flatMap((move) => (move.type === 'next' ? [] : [move.tile])),
  )
  // A choice only counts for the place it was made from.
  const tile =
    picked && picked.round === view.round && picked.from === at && free.has(picked.tile)
      ? picked.tile
      : null
  /** A mouse shows the way before the click. A finger just walks. */
  const [over, setOver] = useState<number | null>(null)
  const goal = tile ?? over
  const path = goal === null ? [] : (ways.get(goal) ?? [])
  /** A tap on the pawn of somebody else shows where it could go. The next move ends that. */
  const [watched, setWatched] = useState<{ seat: number; when: string } | null>(null)
  const when = `${view.round} ${JSON.stringify(view.path)}`
  const rival = !rests && !walking && watched?.when === when ? watched.seat : null
  const theirs = rival === null ? new Map<number, number[]>() : reach(view, rival)
  /** Whose pawn stands there, if it may be watched. */
  const rivalOn = (i: number) => {
    const seat = view.pawns.indexOf(i)
    return view.step !== 'move' || rests || seat < 0 || seat === view.me ? null : seat
  }
  /** Whether a pawn stays there. Whoever is out leaves the board. */
  const standsOn = (i: number) =>
    view.pawns.some((on, seat) => on === i && !view.out.includes(seat))
  /** Only a line that slides afterwards needs a second answer. Everything else plays at once. */
  function touch(i: number) {
    const seat = rivalOn(i)
    if (seat !== null) setWatched(rival === seat ? null : { seat, when })
    else if (view.step === 'start') onAction({ type: 'start', tile: i })
    else if (!view.options.shift) onAction({ type: 'move', tile: i, shift: null })
    else setPicked(tile === i ? null : { round: view.round, from: at, tile: i })
  }

  const edges = edgesOf(view.tiles)
  const { top, left, bottom, right } = useLateCamera(edges, view.round)
  const size = Math.max(bottom - top, right - left) + 1
  const cell = 100 / size
  const inset = (count: number) => ((size - count) * cell) / 2
  const place = ({ row, col }: Tile) => ({
    left: `${(col - left) * cell + inset(right - left + 1)}%`,
    top: `${(row - top) * cell + inset(bottom - top + 1)}%`,
    width: `${cell}%`,
    height: `${cell}%`,
  })

  /** Four seats leave little room for each on a phone. */
  const crowded = seats.length > 3

  /** Of the round, or of the whole game once that is over, also while somebody looks back. */
  const standing = view.scores.findIndex((_, seat) => !view.out.includes(seat))
  const winner = champion ?? standing
  /** Whose seat stays lit once the round or the game is over. An earlier move lights nobody. */
  const lit = view.winner ?? (view.step === 'scored' ? standing : null)
  const pointsOf = (seat: number) =>
    t(`${view.scores[seat]} of ${TARGET} points`, `${view.scores[seat]} von ${TARGET} Punkten`)

  const watching =
    rival === null
      ? null
      : theirs.size === 0
        ? t(
            `${nameOf(rival)} has nowhere to go right now.`,
            `${nameOf(rival)} kommt gerade nirgendwo hin.`,
          )
        : t(
            `${nameOf(rival)} could go to ${theirs.size === 1 ? 'this stone' : `these ${theirs.size} stones`} now.`,
            `${nameOf(rival)} könnte jetzt auf ${theirs.size === 1 ? 'diesen Stein' : `diese ${theirs.size} Steine`} gehen.`,
          )
  /** What the one on turn has to do. */
  const task =
    view.step === 'start'
      ? t('Where should your pawn start?', 'Wo soll deine Figur starten?')
      : tile === null
        ? t(
            `Walk exactly ${steps} ${steps === 1 ? 'step' : 'steps'}. The stone you leave falls.`,
            `Geh genau ${steps} ${steps === 1 ? 'Schritt' : 'Schritte'}. Dein Ausgangsstein fällt weg.`,
          )
        : seating
          ? // One line, or the sheet would push the board away.
            t('Which way to slide?', 'Wohin schieben?')
          : t(
              'Which way should the row or column slide after your move?',
              'Wohin schiebst du nach dem Zug die Reihe oder Spalte?',
            )
  const slides =
    mine && view.options.shift && tile !== null
      ? DIRECTIONS.map((direction) => {
          const Arrow = ARROW[direction]
          return (
            <Button
              key={direction}
              // A cream button would be lost on a light sheet.
              variant={seating ? 'quiet' : 'primary'}
              // Beside the pawn there is little room for four of them.
              size={seating ? 'icon' : 'default'}
              className={cn(seating && 'w-full')}
              aria-label={t(
                `Walk, then slide ${direction}`,
                `Gehen, dann ${DIRECTIONS_DE[direction]} schieben`,
              )}
              onClick={() =>
                onAction({ type: 'move', tile, shift: turned ? FLIPPED[direction] : direction })
              }
            >
              <Arrow />
            </Button>
          )
        })
      : null

  /** The front paper of somebody at this device. */
  function sheet(seat: number) {
    const won = seat === winner
    const shines = rests ? won : seat === facing
    return (
      <TurnSheet
        // Side by side there is only one sheet. Each turn lays a new one on top.
        key={seat}
        lit={shines}
        across={across ? (seat === 1 ? 'far' : 'near') : null}
        picture={pawnArt(seat)}
        name={nameOf(seat)}
        title={
          result
            ? won
              ? t('You have won', 'Du hast gewonnen')
              : t('You have lost', 'Du hast verloren')
            : rests
              ? won
                ? t('Round won', 'Runde gewonnen')
                : t('Round lost', 'Runde verloren')
              : shines && across
                ? t('Your turn', 'Du bist dran')
                : t(`${nameOf(facing)}’s turn`, `${nameOf(facing)} ist dran`)
        }
        hint={
          shines && !rests
            ? (notice ?? watching ?? (mine ? task : null))
            : view.options.match && view.seats === 2
              ? pointsOf(seat)
              : null
        }
      >
        {shines && slides}
      </TurnSheet>
    )
  }

  function score(seat: number) {
    const points = view.scores[seat]
    if (view.winner !== null && !view.options.match)
      return seat === view.winner
        ? t('Winner', 'Gewonnen')
        : view.seats === 2
          ? t('Lost', 'Verloren')
          : t(`Place ${placeOf(view, seat)}`, `Platz ${placeOf(view, seat)}`)
    if (view.out.includes(seat) && !(view.options.match && view.step === 'scored'))
      return t('Out', 'Raus')
    if (!view.options.match) {
      if (!seating) return PAWNS()[seat]
      // The pawn is the name here already. Looking back, it is the turn of that time.
      return seat === (rests ? view.turn : facing) ? t('Is up', 'Ist dran') : t('Waits', 'Wartet')
    }
    const gain = view.step === 'scored' ? ` (+${view.gained[seat]})` : ''
    // Three or four play a fixed number of rounds and have no goal.
    if (view.seats === 2)
      return t(`${points} of ${TARGET}${gain}`, `${points} von ${TARGET}${gain}`)
    if (gain) return `${points}${gain}`
    if (crowded) return t(`${points} pts`, `${points} Pkt.`)
    return points === 1 ? t('1 point', '1 Punkt') : t(`${points} points`, `${points} Punkte`)
  }

  return (
    <>
      {across ? (
        sheet(1)
      ) : (
        <Players
          seats={seats}
          me={me}
          turn={rests ? lit : seating ? facing : view.turn}
          className={cn(crowded && 'gap-1 px-1 *:px-1')}
        >
          {(seat) => (
            <span className={cn('flex items-center', crowded ? 'gap-0.5 text-sm' : 'gap-1.5')}>
              <img
                src={pawnArt(seat)}
                alt=""
                className={cn('h-5 shrink-0 object-contain', crowded ? 'w-3' : 'w-5')}
              />
              {score(seat)}
            </span>
          )}
        </Players>
      )}
      <div
        className={cn(
          '@container-size grid min-h-0 flex-1 place-items-center px-3 pb-2',
          size >= 8 && 'px-0.5',
          across && 'py-2',
        )}
      >
        <div
          role="group"
          aria-label={t('The board', 'Das Brett')}
          className="relative isolate aspect-square w-[min(100cqw,100cqh)]"
        >
          {view.tiles.map((stone, i) => {
            const step = path.indexOf(i)
            const seat = rivalOn(i)
            return (
              <button
                // A new round lays new stones. They do not slide over from the last one.
                key={`${view.round}-${stone.card.id}`}
                data-lies=""
                type="button"
                style={place(stone)}
                disabled={seat === null && (!mine || !free.has(i))}
                aria-pressed={
                  seat !== null ? rival === seat : view.options.shift ? tile === i : undefined
                }
                aria-label={t(
                  `${seat === null ? '' : `Where could the ${PAWNS()[seat]} go? `}${stone.down ? 'Gap' : `Stone with ${stepsOf(stone)}`}, row ${stone.row - edges.top + 1}, column ${stone.col - edges.left + 1}`,
                  `${seat === null ? '' : `Wohin könnte die Figur ${PAWNS()[seat]}? `}${stone.down ? 'Lücke' : `Stein mit ${stepsOf(stone)}`}, Reihe ${stone.row - edges.top + 1}, Spalte ${stone.col - edges.left + 1}`,
                )}
                onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setOver(i)}
                onPointerLeave={() => setOver(null)}
                onClick={() => touch(i)}
                className="absolute p-[1.5%] transition-[left,top,width,height] duration-500 ease-paper disabled:pointer-events-none"
              >
                {/* On a shifted board the tap area can reach into a gap, behind the other stones. */}
                {(free.has(i) || seat !== null) && (
                  <span className="absolute top-1/2 left-1/2 -z-10 size-[44px] -translate-1/2" />
                )}
                <span
                  // Like a wave that runs to the other side of the device.
                  style={{
                    transitionDelay: across
                      ? `${(turned ? edges.bottom - stone.row : stone.row - edges.top) * 35}ms`
                      : undefined,
                  }}
                  className={cn('block size-full turns-about', turned && '[--about:1]')}
                >
                  <span
                    className={cn(
                      'relative @container-size flex size-full items-center justify-center rounded-card bg-paper text-ink shadow-lift transition-[scale,opacity,translate] duration-500',
                      stone.down && 'translate-y-4 scale-50 opacity-0 delay-200',
                      free.has(i) && mine && 'outline-4 outline-light',
                      mine &&
                        free.size > 0 &&
                        !free.has(i) &&
                        step < 0 &&
                        at !== i &&
                        !theirs.has(i) &&
                        seat === null &&
                        'brightness-70',
                      theirs.has(i) && !free.has(i) && 'outline-4 outline-light/60 outline-dashed',
                      step > 0 && 'bg-light',
                      tile === i && 'outline-6',
                    )}
                  >
                    {/* Only the number and the pawns count here, so picture and suit stay in the background.
                      The pawn takes the place of the picture. */}
                    <img
                      src={`/art/collapsi/stone-${stone.card.rank}.webp`}
                      alt=""
                      draggable={false}
                      style={{
                        // It comes back when the pawn of whoever is out has gone.
                        transitionDelay:
                          view.pawns.includes(i) && !standsOn(i)
                            ? `${leaveTime(view)}ms`
                            : undefined,
                      }}
                      className={cn(
                        'absolute bottom-[4%] left-[17%] w-[66%] saturate-75 transition-opacity duration-500',
                        standsOn(i) ? 'opacity-0' : 'opacity-60',
                      )}
                    />
                    <span className="absolute top-[4%] left-[9%] font-display text-[clamp(1.25rem,60cqmin,2.6rem)] leading-none">
                      {stone.card.rank === 11 ? rankLabel(stone.card) : stone.card.rank}
                      {/* The start stone counts one step. */}
                      {stone.card.rank === 11 && (
                        <span className="absolute top-full left-[0.1em] font-sans text-[0.55em] leading-none font-extrabold lining-nums">
                          1
                        </span>
                      )}
                    </span>
                    {stone.card.suit && (
                      <SuitShape
                        suit={stone.card.suit}
                        className={cn(
                          'absolute top-[9%] right-[9%] w-[20%] opacity-60',
                          SUIT_INK[stone.card.suit],
                        )}
                      />
                    )}
                    {theirs.has(i) && rival !== null && (
                      <img
                        src={pawnArt(rival)}
                        alt=""
                        draggable={false}
                        className="absolute right-[3%] bottom-0 h-[64%] object-contain opacity-65 transition-opacity duration-200 starting:opacity-0"
                      />
                    )}
                    {step > 0 && (
                      <span className="absolute right-[4%] bottom-[4%] flex size-[30%] items-center justify-center rounded-full bg-ink text-base leading-none font-extrabold text-light">
                        {step}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            )
          })}
          {/* In a lesson the way somebody else has walked stays while the coach tells about it. A line
              that slid has taken its stones somewhere else. */}
          {coach?.retells && view.path && view.path.seat !== view.me && !view.options.shift && (
            <Trail
              key={view.path.tiles.join()}
              stones={view.path.tiles.map((i) => view.tiles[i]!)}
              size={size}
              wait={walkTime(view.path)}
            />
          )}
          {view.pawns.map((_, seat) => (
            <Pawn
              // A pawn belongs to its seat. In the next round it stands on other stones.
              // oxlint-disable-next-line react/no-array-index-key
              key={`${view.round}-${seat}`}
              view={view}
              seat={seat}
              turned={turned}
              place={place}
            />
          ))}
        </div>
      </div>
      {result ??
        (view.step === 'scored' ? (
          <RoundOver
            view={view}
            nameOf={nameOf}
            notice={notice}
            onAction={onAction}
            // The sheet of the near end, which shows it otherwise, makes room for this.
            own={across ? `${nameOf(0)}: ${pointsOf(0)}.` : undefined}
          />
        ) : seating ? (
          sheet(across ? 0 : facing)
        ) : !mine ? (
          <Waiting
            hint={notice ?? watching ?? newsOf(view, nameOf)}
            who={view.turn === view.me ? t('Everyone', 'alle') : nameOf(view.turn)}
          />
        ) : (
          <ActionPanel hint={notice ?? watching ?? task}>
            {slides ?? (
              <Button disabled>{t('Tap a lit stone', 'Tippe auf einen hellen Stein')}</Button>
            )}
          </ActionPanel>
        ))}
    </>
  )
}

interface Edges {
  top: number
  left: number
  bottom: number
  right: number
}
function edgesOf(tiles: readonly Tile[]): Edges {
  const rows = tiles.map(({ row }) => row)
  const cols = tiles.map(({ col }) => col)
  return {
    top: Math.min(...rows),
    left: Math.min(...cols),
    bottom: Math.max(...rows),
    right: Math.max(...cols),
  }
}

/**
 * Slid stones may stand beyond the old edge. Only when they have arrived there does the whole board
 * shrink or grow to show them, so nobody has to follow two movements at once.
 */
function useLateCamera({ top, left, bottom, right }: Edges, round: number): Edges {
  const now = useMemo(() => ({ top, left, bottom, right }), [top, left, bottom, right])
  const [camera, setCamera] = useState({ edges: now, round })
  // New stones are laid where they belong.
  if (camera.round !== round) setCamera({ edges: now, round })
  useEffect(() => {
    const timer = setTimeout(
      () => setCamera((old) => (old.edges === now ? old : { ...old, edges: now })),
      SLIDE_TIME + 200,
    )
    return () => clearTimeout(timer)
  }, [now])
  return isCalm() ? now : camera.edges
}
/** How long stones slide, like the class `duration-500` above. */
const SLIDE_TIME = 500

/** How long a pawn walks, from stone to stone. */
const walkTime = (path: NonNullable<CollapsiView['path']>) => (path.tiles.length - 1) * beatLength()

/** How long the whole last move takes: the walk, and the line that slides after it. */
const moveTime = ({ path, options }: CollapsiView) =>
  path && !isCalm() ? walkTime(path) + (options.shift ? 250 + SLIDE_TIME : 0) : 0

/** A pawn without a way out stands long enough to see why, and only then leaves the board. */
const leaveTime = (view: CollapsiView) => (isCalm() ? 0 : moveTime(view) + 600)

/** A line slides only after the pawn has arrived, so the stones stay where they are until then. */
function useWalkFirst(view: CollapsiView): [shown: CollapsiView, walking: boolean] {
  const [shown, setShown] = useState({ view, tiles: view.tiles })
  const last = shown.view
  if (last !== view) {
    const walks =
      view.options.shift &&
      view.path !== null &&
      view.round === last.round &&
      JSON.stringify(view.path) !== JSON.stringify(last.path) &&
      !isCalm()
    // Another view may come while the pawn still walks.
    const waits =
      shown.tiles !== last.tiles && JSON.stringify(view.path) === JSON.stringify(last.path)
    setShown({ view, tiles: walks ? last.tiles : waits ? shown.tiles : view.tiles })
  }
  const waiting = shown.tiles !== view.tiles && shown.view === view
  const time = view.path ? walkTime(view.path) : 0
  // Another pawn may set out before that, for as many steps. Then its stones are others.
  const held = shown.tiles
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(
      () => setShown((old) => (old.tiles === held ? { ...old, tiles: old.view.tiles } : old)),
      // A short rest, so both can be told apart.
      time + 250,
    )
    return () => clearTimeout(timer)
  }, [waiting, time, held])
  const table = useMemo(
    () => ({
      ...view,
      tiles: view.tiles.map((tile, i) => {
        const { row, col } = shown.tiles[i] ?? tile
        return { ...tile, row, col }
      }),
    }),
    [view, shown.tiles],
  )
  return [table, waiting]
}

/**
 * Whom a table on one device is turned to. It turns only when the pawn has arrived and its line has
 * slid, so everybody sees the move from the side of whoever made it.
 */
function useFacing(view: CollapsiView, target: number): number {
  const [facing, setFacing] = useState({ seat: target, round: view.round })
  // A new round is laid for whoever begins it.
  if (facing.round !== view.round) setFacing({ seat: target, round: view.round })
  useEffect(() => {
    const walk = moveTime(view)
    const timer = setTimeout(
      () => setFacing((old) => (old.seat === target ? old : { ...old, seat: target })),
      isCalm() ? 0 : walk + 150,
    )
    return () => clearTimeout(timer)
    // The way belongs to the move that has changed the target.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [target])
  return facing.seat
}

/** A line from the stone where a pawn set out to the one where it stands now. */
function Trail({ stones, size, wait }: { stones: Tile[]; size: number; wait: number }) {
  /** One arrow for each step, because the pawn stands on the end of the line. */
  const arrows: string[] = []
  const line = stones.map(({ row, col }, i) => {
    const before = stones[i - 1]
    if (!before) return `M${col} ${row}`
    const [dx, dy] = [col - before.col, row - before.row]
    const overEdge = Math.abs(dx) + Math.abs(dy) > 1
    // Out over the edge, and in again on the other side.
    const [x, y] = [
      Math.sign(dx) * (overEdge ? -0.5 : 0.5),
      Math.sign(dy) * (overEdge ? -0.5 : 0.5),
    ]
    arrows.push(
      `translate(${before.col + x} ${before.row + y}) rotate(${(Math.atan2(y, x) * 180) / Math.PI})`,
    )
    return overEdge
      ? `L${before.col + x} ${before.row + y}M${col - x} ${row - y}L${col} ${row}`
      : `L${col} ${row}`
  })
  const start = stones[0]!
  return (
    <svg
      aria-hidden="true"
      viewBox={`-0.5 -0.5 ${size} ${size}`}
      // It comes once the pawn has arrived.
      style={{ transitionDelay: `${isCalm() ? 0 : wait}ms` }}
      className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible fill-accent stroke-paper transition-opacity duration-300 starting:opacity-0"
    >
      <g className="fill-none" strokeLinecap="round" strokeLinejoin="round">
        <path d={line.join('')} strokeWidth="0.15" />
        <path d={line.join('')} strokeWidth="0.08" className="stroke-accent" />
      </g>
      <circle cx={start.col} cy={start.row} r="0.13" strokeWidth="0.035" />
      {arrows.map((place) => (
        <path
          key={place}
          transform={place}
          d="M-0.11 -0.17L0.17 0L-0.11 0.17z"
          strokeWidth="0.035"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

/**
 * Walks the way of its last move stone by stone. Over the edge it comes back on the other side.
 * Whoever is out leaves the board, so at the end only the winner stands there.
 */
function Pawn({
  view,
  seat,
  turned,
  place,
}: {
  view: CollapsiView
  seat: number
  /** The table faces the other side of the device. */
  turned: boolean
  place: (stone: Tile) => Record<'left' | 'top' | 'width' | 'height', string>
}) {
  const stands = view.pawns[seat] ?? null
  const gone = view.out.includes(seat)
  // The game takes a pawn away at once. It still has to leave from the stone where it stood.
  const [last, setLast] = useState(stands)
  if (stands !== null && stands !== last) setLast(stands)
  const at = stands ?? (gone ? last : null)
  const under = at === null ? undefined : view.tiles[at]
  const pawn = useRef<HTMLSpanElement>(null)
  const walked = useRef(JSON.stringify(view.path))
  useLayoutEffect(() => {
    const now = JSON.stringify(view.path)
    if (now === walked.current) return
    walked.current = now
    const element = pawn.current
    if (view.path?.seat !== seat || !element || isCalm()) return
    const stones = view.path.tiles.map((i) => view.tiles[i]!)
    const end = stones.at(-1)!
    const frames: Keyframe[] = []
    stones.forEach((stone, i) => {
      const before = stones[i - 1]
      const [x, y] = [(stone.col - end.col) * 100, (stone.row - end.row) * 100]
      const offset = i / (stones.length - 1)
      if (before && Math.abs(before.row - stone.row) + Math.abs(before.col - stone.col) > 1) {
        // One step beyond the edge on this side, and in from beyond the edge on the other.
        const dx = Math.sign(before.col - stone.col)
        const dy = Math.sign(before.row - stone.row)
        const half = offset - 0.5 / (stones.length - 1)
        const from = [
          (before.col - end.col + dx * 0.6) * 100,
          (before.row - end.row + dy * 0.6) * 100,
        ]
        frames.push(
          { offset: half, translate: `${from[0]}% ${from[1]}%`, opacity: 0 },
          { offset: half, translate: `${x - dx * 60}% ${y - dy * 60}%`, opacity: 0 },
        )
      }
      frames.push({ offset, translate: `${x}% ${y}%`, opacity: 1 })
    })
    // A quick first move does not wait until the pawn has been put on its stone.
    for (const animation of element.getAnimations()) animation.cancel()
    // Its place changes at once. If it glided there too, the pawn would set out from the wrong side.
    element.style.transitionProperty = 'none'
    const walk = element.animate(frames, {
      duration: walkTime(view.path),
      easing: 'ease-in-out',
      fill: 'backwards',
    })
    // With a line that slides, it rides along again.
    walk.onfinish = () => element.style.removeProperty('transition-property')
  }, [view, seat])
  if (!under) return null
  return (
    <span
      ref={pawn}
      data-stands={gone ? undefined : ''}
      style={place(under)}
      // It stands to the right, so the number of its stone stays readable, and above the glow of a hint.
      className="pointer-events-none absolute z-30 transition-[left,top,width,height] duration-500 ease-paper"
    >
      <span
        className={cn(
          'flex size-full items-end justify-end pr-[3%] turns-about',
          turned && '[--about:1]',
        )}
      >
        <img
          src={pawnArt(seat)}
          alt={gone ? '' : PAWNS()[seat]}
          style={{ transitionDelay: gone ? `${leaveTime(view)}ms` : undefined }}
          className={cn(
            'h-[72%] object-contain drop-shadow-lg transition-[scale,opacity,translate] duration-500',
            gone && 'translate-y-4 scale-50 opacity-0',
            view.turn === seat && view.step === 'move' && 'animate-bob',
          )}
        />
      </span>
    </span>
  )
}

/** The first one to fall is the last. */
export const placeOf = ({ out, seats }: Pick<CollapsiView, 'out' | 'seats'>, seat: number) =>
  out.includes(seat) ? seats - out.indexOf(seat) : 1

export function newsOf(
  view: CollapsiView,
  nameOf: (seat: number) => string,
  before?: CollapsiView | null,
) {
  const sameRound = before?.round === view.round
  const lines: string[] = []
  if (view.path && !(sameRound && !hasWalked(before, view))) {
    const steps = view.path.tiles.length - 1
    lines.push(
      t(
        `${does(nameOf(view.path.seat), 'walk')} ${steps} ${steps === 1 ? 'step' : 'steps'}.`,
        `${tut(nameOf(view.path.seat), 'gehst', 'geht')} ${steps} ${steps === 1 ? 'Schritt' : 'Schritte'}.`,
      ),
    )
  } else if (sameRound && view.pawns.join() !== before.pawns.join())
    lines.push(
      t(
        `${does(nameOf(before.turn), 'choose')} a stone to start on.`,
        `${tut(nameOf(before.turn), 'wählst', 'wählt')} einen Stein zum Starten.`,
      ),
    )
  // Whoever fell with an earlier move is no news any more.
  for (const seat of view.out.slice(
    sameRound ? before.out.length : Math.max(0, view.out.length - view.fell),
  ))
    lines.push(
      t(
        `${nameOf(seat)} ${nameOf(seat) === you() ? 'have' : 'has'} nowhere left to go.`,
        `${tut(nameOf(seat), 'kommst', 'kommt')} nicht mehr weiter.`,
      ),
    )
  if (view.winner !== null && view.seats > 2)
    lines.push(
      t(
        `${does(nameOf(view.winner), 'win')}.`,
        `${tut(nameOf(view.winner), 'gewinnst', 'gewinnt')}.`,
      ),
    )
  return lines.join(' ') || t('The stones are laid.', 'Die Steine liegen.')
}

function RoundOver({
  view,
  nameOf,
  notice,
  onAction,
  own,
}: Pick<BoardProps<CollapsiView, CollapsiAction>, 'view' | 'notice' | 'onAction'> & {
  nameOf: (seat: number) => string
  /** The points so far of whoever sits in front of it. */
  own: string | undefined
}) {
  const winner = view.scores.findIndex((_, seat) => !view.out.includes(seat))
  const points = view.gained[winner] ?? 0
  const waiting = view.ready[view.me]
  return (
    <ActionPanel
      hint={
        notice ?? (
          <span className="grid">
            <strong className="font-display text-3xl leading-tight font-normal">
              {t(
                `${does(nameOf(winner), 'win')} the round`,
                `${tut(nameOf(winner), 'gewinnst', 'gewinnt')} die Runde`,
              )}
            </strong>
            <span>
              {t(
                `${points} ${points === 1 ? 'point' : 'points'}.`,
                `${points} ${points === 1 ? 'Punkt' : 'Punkte'}.`,
              )}{' '}
              {own ??
                (view.seats === 2
                  ? t(`First to ${TARGET} wins.`, `Wer zuerst ${TARGET} hat, gewinnt.`)
                  : view.round < view.seats
                    ? t(
                        `Round ${view.round} of ${view.seats}.`,
                        `Runde ${view.round} von ${view.seats}.`,
                      )
                    : t('A tie, so one more round.', 'Gleichstand, also noch eine Runde.'))}
            </span>
          </span>
        )
      }
    >
      <Button disabled={waiting} onClick={() => onAction({ type: 'next' })}>
        {waiting
          ? t('Waiting for the others', 'Warten auf die anderen')
          : t('Next round', 'Nächste Runde')}
      </Button>
    </ActionPanel>
  )
}
