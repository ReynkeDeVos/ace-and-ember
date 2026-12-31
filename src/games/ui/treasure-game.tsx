import { cn } from 'cn'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Skull } from 'lucide-react'
import { useState } from 'react'

import { CardBack, CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Hero } from '#/components/ending'
import { ActionPanel } from '#/components/game-frame'
import { SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, newSeed, type Card } from '#/games/cards'
import { treasureCues } from '#/games/cues'
import {
  createTreasure,
  DIAMONDS,
  found,
  isSkull,
  playTreasure,
  pointsOf,
  probes,
  reachable,
  scoreOf,
  sidesAfterFill,
  SPADES,
  SURFACE,
  tunnelOf,
  worth,
  type Direction,
  type TreasureAction,
  type TreasureState,
} from '#/games/treasure'
import { useCoach } from '#/lib/coach'
import { travels } from '#/lib/motion'
import { getProfile, updateProfile, useProfile } from '#/lib/profile'
import { useRounds } from '#/lib/use-rounds'

import { SoloEnding, SoloFrame, useSolo, type SoloRules } from './solo'

const RULES: SoloRules<TreasureState, TreasureAction> = {
  create: () => createTreasure(newSeed(), getProfile().skull),
  play: playTreasure,
  isFresh: () => false,
  endOf: (state) =>
    state.phase === 'playing' ? null : { won: state.phase === 'won', score: scoreOf(state) },
  cues: treasureCues,
}
const isUntouched = ({ grid, spades }: TreasureState) =>
  spades === SPADES && grid.every((place, cell) => place?.open === cell < 5)

const ARROW = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight }
const COUNT = ['no', 'one', 'two']

type Option =
  | { kind: 'move'; action: TreasureAction; cells: number[] }
  | { kind: 'probe'; action: TreasureAction; cells: number[]; direction: Direction }
  | { kind: 'fill'; action: TreasureAction; cells: number[]; cut: boolean }

/** All that can be done with the place you touched. A second touch shows the next way to do it. */
function optionsFor(state: TreasureState, cell: number): { main: Option | null; ways: Option[] } {
  const place = state.grid[cell]
  if (!place) {
    if (!tunnelOf(state.grid, state.at).has(cell)) return { main: null, ways: [] }
    const sides = sidesAfterFill(state, cell)
    return {
      main: null,
      ways: sides.map((stay) => ({
        kind: 'fill',
        action: { type: 'fill', cell, stay },
        cells: [
          ...tunnelOf(
            state.grid.with(cell, { card: { id: '', suit: null, rank: 0 }, open: true }),
            stay,
          ),
        ],
        cut: sides.length > 1,
      })),
    }
  }
  const type = place.open ? 'clear' : 'dig'
  const canMove = reachable(state).has(cell) && (!place.open || place.card.suit !== null)
  const lines = new Map(
    probes(state)
      .filter(({ cells }) => cells.includes(cell))
      .map((probe) => [probe.cells.toSorted((a, b) => a - b).join(), probe]),
  )
  return {
    main: canMove ? { kind: 'move', action: { type, cell }, cells: [cell] } : null,
    ways: [...lines.values()].map(({ from, direction, cells }) => ({
      kind: 'probe',
      action: { type: 'probe', from, direction },
      cells,
      direction,
    })),
  }
}

export function TreasureGame() {
  const [round, restart] = useRounds('treasure')
  return <Dig key={round} onRestart={restart} />
}

function Dig({ onRestart }: { onRestart: () => void }) {
  const { state, end, act } = useSolo('treasure', RULES)
  const [chosen, setChosen] = useState<number | null>(null)
  const [turn, setTurn] = useState(0)
  const options = chosen === null ? null : optionsFor(state, chosen)
  const way = options?.ways[turn % options.ways.length] ?? null
  const tunnel = tunnelOf(state.grid, state.at)
  const near = reachable(state)

  function choose(cell: number) {
    setTurn(cell === chosen ? turn + 1 : 0)
    setChosen(cell)
  }
  function play(action: TreasureAction) {
    if (!act(action)) return
    setChosen(null)
    setTurn(0)
  }

  return (
    <SoloFrame game="treasure" what="dig" over={!!end} onRestart={onRestart}>
      <Purse state={state} over={!!end} play={play} />
      <div
        aria-hidden="true"
        className={cn(
          'mx-3 h-2 shrink-0 rounded-t-sm bg-suit-clubs',
          !tunnel.has(SURFACE) && 'opacity-50',
        )}
      />
      <div
        role="group"
        aria-label="The ground"
        className="mx-3 mb-2 grid min-h-0 flex-1 grid-cols-5 grid-rows-8 gap-1 bg-black/40 p-1"
      >
        {state.grid.map((place, cell) => {
          const lit = way?.cells.includes(cell) ?? false
          const card = place?.card
          const where = `row ${Math.floor(cell / 5) + 1}, column ${(cell % 5) + 1}`
          return (
            <button
              // A place in the ground never moves.
              // oxlint-disable-next-line react/no-array-index-key
              key={cell}
              type="button"
              disabled={!!end}
              data-lies=""
              aria-pressed={cell === chosen}
              aria-label={`${!place ? (tunnel.has(cell) ? 'Tunnel' : 'Cut off tunnel') : place.open ? groundName(state, place.card) : 'Closed'}, ${where}`}
              onClick={() => choose(cell)}
              className={cn(
                'relative min-h-0 min-w-0 rounded-sm transition-[filter] duration-200',
                place &&
                  (near.has(cell) || lit ? !place.open && 'brightness-190' : 'brightness-75'),
                !place && (tunnel.has(cell) ? 'bg-light/12' : 'bg-black/60'),
                lit && 'outline-3 outline-glow-spades',
                cell === chosen && 'z-10 outline-4 outline-light',
                state.trap === cell && 'z-10 outline-4 outline-danger',
              )}
            >
              {card &&
                (place.open ? (
                  <span style={travels(card.id)} className="block size-full">
                    <span className="block size-full animate-turn">
                      {isSkull(state, card) ? (
                        <img
                          src="/art/treasure/skull.webp"
                          alt=""
                          className="size-full rounded-card object-cover"
                        />
                      ) : (
                        <CardFace card={card} game="treasure" />
                      )}
                    </span>
                  </span>
                ) : (
                  <CardBack game="treasure" />
                ))}
            </button>
          )
        })}
      </div>

      {end ? (
        <TreasureEnding state={state} won={end.won} onRestart={onRestart} />
      ) : (
        <Moves
          state={state}
          chosen={chosen}
          options={options}
          way={way}
          play={play}
          onRestart={onRestart}
        />
      )}
    </SoloFrame>
  )
}

const groundName = (state: TreasureState, card: Card) =>
  isSkull(state, card)
    ? 'The Captain’s Skull'
    : !card.suit
      ? 'Trap'
      : card.suit === 'diamonds'
        ? `${card.rank >= 10 ? 'Jewel' : 'Coins'}, ${cardName(card)}`
        : `${card.suit === 'hearts' ? 'Rock' : 'Soil'}, ${cardName(card)}`

/** What you carry: spades to work with, treasure to bring home, and filling for holes. */
function Purse({
  state,
  over,
  play,
}: {
  state: TreasureState
  over: boolean
  play: (action: TreasureAction) => void
}) {
  const filling = state.clubs.at(-1) ?? state.hearts.at(-1)
  const jewel = state.diamonds.at(-1)
  return (
    <div className="grid shrink-0 grid-cols-3 items-center gap-2 px-4 pb-2 text-base leading-tight">
      <p className="relative flex items-center gap-2">
        <SuitShape suit="spades" className="w-8 text-glow-spades" />
        <span>
          <strong className="block font-display text-3xl leading-none font-normal lining-nums">
            {state.spades}
          </strong>
          spades
        </span>
        <Change value={state.spades} good="up" className="-top-1 left-14" />
      </p>
      <Drawer>
        <DrawerTrigger
          render={
            <Button variant="quiet" disabled={over} data-spot="trade">
              <span className="flex items-center gap-2 text-left text-base leading-tight">
                <span className="h-9 w-6.5 shrink-0 rounded-sm bg-black/30">
                  {jewel && (
                    <span key={jewel.id} style={travels(jewel.id)} className="block size-full">
                      <CardFace card={jewel} game="treasure" />
                    </span>
                  )}
                </span>
                <span>
                  {found(state)} of {DIAMONDS}
                  <span className="block text-sm">Trade</span>
                </span>
              </span>
            </Button>
          }
        />
        <TradeContent state={state} play={play} />
      </Drawer>
      <p className="flex items-center justify-end gap-2 text-right">
        <span>
          <strong className="block text-xl leading-none lining-nums">
            {state.clubs.length + state.hearts.length}
          </strong>
          to fill
        </span>
        <span className="h-9 w-6.5 rounded-sm bg-black/30">
          {filling && (
            <span key={filling.id} style={travels(filling.id)} className="block size-full">
              <CardFace card={filling} game="treasure" />
            </span>
          )}
        </span>
      </p>
    </div>
  )
}

function TradeContent({
  state,
  play,
}: {
  state: TreasureState
  play: (action: TreasureAction) => void
}) {
  const [ids, setIds] = useState<string[]>([])
  const cards = state.diamonds.filter((card) => ids.includes(card.id))
  const sum = worth(cards)
  const full = state.spades === SPADES
  return (
    <DrawerContent
      title="Trade treasure"
      description="Diamonds worth 15 points or more buy one spade. They still count as found, but not for your score."
      footer={
        <>
          <DrawerClose render={<Button variant="quiet">Keep it</Button>} />
          <DrawerClose
            render={
              <Button
                disabled={sum < 15 || full}
                onClick={() => {
                  play({ type: 'trade', cardIds: cards.map((card) => card.id) })
                  setIds([])
                }}
              >
                {sum < 15 ? `${sum} of 15 points` : `Buy a spade for ${sum}`}
              </Button>
            }
          />
        </>
      }
    >
      <p className="mt-3 text-lg font-bold">
        {full
          ? 'You still have all thirteen spades.'
          : state.diamonds.length === 0
            ? 'You have no diamonds yet.'
            : 'Jewels count 10, coins count 5.'}
      </p>
      <ul className="mt-3 grid grid-cols-5 gap-2.5">
        {state.diamonds.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              aria-pressed={ids.includes(card.id)}
              aria-label={`${cardName(card)}, ${pointsOf(card)} points`}
              onClick={() =>
                setIds(
                  ids.includes(card.id) ? ids.filter((id) => id !== card.id) : [...ids, card.id],
                )
              }
              className={cn(
                'aspect-[5/7] w-full rounded-card',
                ids.includes(card.id) && 'outline-4 outline-light',
              )}
            >
              <CardFace card={card} game="treasure" />
            </button>
          </li>
        ))}
      </ul>
    </DrawerContent>
  )
}

function Moves({
  state,
  chosen,
  options,
  way,
  play,
  onRestart,
}: {
  state: TreasureState
  chosen: number | null
  options: { main: Option | null; ways: Option[] } | null
  way: Option | null
  play: (action: TreasureAction) => void
  onRestart: () => void
}) {
  const skull = useProfile()?.skull ?? false
  const coach = useCoach()
  const untouched = !coach && isUntouched(state)
  if (chosen === null || !options)
    return (
      <ActionPanel
        hint={
          untouched
            ? 'Touch the ground. Soil is free, rock costs a spade, closed cards are a risk.'
            : 'Touch a card beside your tunnel, or the tunnel itself.'
        }
      >
        {untouched ? (
          <Button
            variant={skull ? 'glow' : 'quiet'}
            aria-pressed={skull}
            onClick={() => {
              updateProfile({ skull: !skull })
              onRestart()
            }}
          >
            <Skull /> {skull ? 'With the Captain’s Skull' : 'Add the Captain’s Skull'}
          </Button>
        ) : (
          <Button disabled>Nothing chosen</Button>
        )}
      </ActionPanel>
    )

  const place = state.grid[chosen]
  const { main, ways } = options
  const more = ways.length > 1 ? ' Touch it again for another way.' : ''
  /** An open card shows what will happen. A closed one keeps its secret. */
  const trial = main && place?.open ? playTreasure(state, main.action) : null
  const boom = trial?.ok && trial.state.end === 'blast'

  if (!place) {
    const filling = state.clubs.length + state.hearts.length > 0
    const cut = way?.kind === 'fill' && way.cut
    return (
      <ActionPanel
        hint={
          !way
            ? 'This tunnel is cut off from yours.'
            : !filling
              ? 'You have no soil or rock to fill it with.'
              : cut
                ? `Filling cuts the tunnel. You stay on the lit side.${more}`
                : 'Filling a hole keeps a trap quiet.'
        }
      >
        <Button
          disabled={!way || !filling || state.spades === 0}
          onClick={() => way && play(way.action)}
        >
          Fill it for a spade
        </Button>
      </ActionPanel>
    )
  }

  const { suit } = place.card
  const costs = suit === 'hearts'
  const hint = !main
    ? place.open && !suit
      ? 'The trap goes off when two places beside it are cleared.'
      : way
        ? `You cannot reach it yet, but a probe can.${more}`
        : 'You cannot reach it yet.'
    : !place.open
      ? `A rock costs a spade, a trap ends the dig.${way ? ` A probe looks first.${more}` : ''}`
      : boom
        ? 'Careful: this sets off the trap beside it.'
        : `${groundName(state, place.card)}.${costs ? ' Clearing it costs a spade.' : suit === 'diamonds' ? ` Worth ${pointsOf(place.card)} points.` : ' Clearing it is free.'}`
  const Arrow = way?.kind === 'probe' ? ARROW[way.direction] : null
  return (
    <ActionPanel hint={hint}>
      {way && Arrow && (
        <Button
          variant={main ? 'quiet' : 'primary'}
          disabled={state.spades === 0}
          onClick={() => play(way.action)}
        >
          <Arrow /> Probe {COUNT[way.cells.length]}, 1 spade
        </Button>
      )}
      {(main || !way) && (
        <Button
          variant={boom ? 'danger' : 'primary'}
          disabled={!main || (costs && place.open && state.spades === 0)}
          onClick={() => main && play(main.action)}
        >
          {!place.open
            ? 'Turn it over'
            : suit === 'diamonds'
              ? 'Take the treasure'
              : costs
                ? 'Break it, 1 spade'
                : 'Clear it'}
        </Button>
      )}
    </ActionPanel>
  )
}

const LAST = {
  dug: 'You dug right into a trap.',
  blast: 'Two holes beside the trap. It goes off.',
  rock: 'Rock, and no spade left.',
  stuck: 'Nothing is left to dig with.',
}

function TreasureEnding({
  state,
  won,
  onRestart,
}: {
  state: TreasureState
  won: boolean
  onRestart: () => void
}) {
  const trap = state.trap === null ? null : state.grid[state.trap]?.card
  const hero = won
    ? [...state.diamonds, ...state.traded].toSorted((a, b) => b.rank - a.rank)[0]
    : trap
  return (
    <SoloEnding
      what="dig"
      onRestart={onRestart}
      won={won}
      title={won ? 'Home with the treasure' : 'The dig is over'}
      last={won ? 'You climb out into the sun.' : LAST[state.end ?? 'stuck']}
      hero={
        hero && (
          <Hero won={won}>
            <CardFace card={hero} game="treasure" className="shadow-lift" />
          </Hero>
        )
      }
    >
      <p>
        Score <strong className="text-2xl">{scoreOf(state)}</strong>, with {found(state)} of{' '}
        {DIAMONDS} diamonds
      </p>
    </SoloEnding>
  )
}
