import { cn } from 'cn'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Skull } from 'lucide-react'
import { useState } from 'react'

import { CardBack, CardFace, TurnedCard, useTurning } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck } from '#/components/deck'
import { Hero } from '#/components/ending'
import { ActionPanel } from '#/components/game-frame'
import { SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, newSeed, type Card } from '#/games/cards'
import { treasureCues } from '#/games/cues'
import { treasureTale } from '#/games/tales'
import {
  COLS,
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
  fillerOf,
} from '#/games/treasure'
import { useCoach } from '#/lib/coach'
import { spoken, t } from '#/lib/language'
import { travels } from '#/lib/motion'
import { getProfile, updateProfile, useProfile } from '#/lib/profile'
import { useRounds } from '#/lib/use-rounds'

import { SoloEnding, SoloFrame, useSolo, type SoloRules } from './solo'
import { cardsText } from './table-parts'

const isUntouched = ({ grid, spades }: TreasureState) =>
  spades === SPADES && grid.every((place, cell) => place?.open === cell < COLS)
const RULES: SoloRules<TreasureState, TreasureAction> = {
  create: () => createTreasure(newSeed(), getProfile().skull),
  play: playTreasure,
  isFresh: isUntouched,
  endOf: (state) =>
    state.phase === 'playing' ? null : { won: state.phase === 'won', score: scoreOf(state) },
  cues: treasureCues,
  tell: treasureTale,
}

const ARROW = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight }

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
  const { state, final, dealt, end, act, replay } = useSolo('treasure', RULES)
  const [chosen, setChosen] = useState<number | null>(null)
  const [turn, setTurn] = useState(0)
  const options = chosen === null ? null : optionsFor(state, chosen)
  const way = options?.ways[turn] ?? null
  const tunnel = tunnelOf(state.grid, state.at)
  const near = reachable(state)

  /** Touching the same place again shows its next way. After the last one nothing is chosen. */
  function choose(cell: number) {
    const again = cell === chosen
    setTurn(again ? turn + 1 : 0)
    setChosen(again && turn + 1 >= (options?.ways.length ?? 0) ? null : cell)
  }
  function play(action: TreasureAction) {
    if (!act(action)) return
    setChosen(null)
    setTurn(0)
  }

  return (
    <SoloFrame game="treasure" what="dig" over={!!end} replay={replay} onRestart={onRestart}>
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
        aria-label={t('The ground', 'Der Boden')}
        className="relative mx-3 mb-2 grid min-h-0 flex-1 grid-cols-5 grid-rows-8 gap-1 bg-black/40 p-1 short:mb-1 short:gap-y-0.5 short:py-0.5"
      >
        {!dealt && <Deck game="treasure" />}
        {(dealt ? state.grid : []).map((place, cell) => {
          const lit = way?.cells.includes(cell) ?? false
          const card = place?.card
          const where = t(
            `row ${Math.floor(cell / 5) + 1}, column ${(cell % 5) + 1}`,
            `Reihe ${Math.floor(cell / 5) + 1}, Spalte ${(cell % 5) + 1}`,
          )
          return (
            <button
              // A place in the ground never moves.
              // oxlint-disable-next-line react/no-array-index-key
              key={cell}
              type="button"
              disabled={!!end}
              data-lies=""
              data-cell={cell}
              aria-pressed={cell === chosen}
              aria-label={`${!place ? (tunnel.has(cell) ? t('Tunnel', 'Gang') : t('Cut off tunnel', 'Abgeschnittener Gang')) : place.open ? groundName(state, place.card) : t('Closed', 'Verdeckt')}, ${where}`}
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
              {card && (
                <GroundCard
                  key={card.id}
                  card={card}
                  open={place.open}
                  skull={isSkull(state, card)}
                />
              )}
            </button>
          )
        })}
      </div>

      {end ? (
        <TreasureEnding state={final} won={end.won} onRestart={onRestart} />
      ) : (
        <div inert={!dealt} className="contents">
          <Moves
            state={state}
            chosen={chosen}
            options={options}
            way={way}
            last={turn + 1 >= (options?.ways.length ?? 0)}
            play={play}
            onRestart={onRestart}
          />
        </div>
      )}
    </SoloFrame>
  )
}

function GroundCard({ card, open, skull }: { card: Card; open: boolean; skull: boolean }) {
  const [turning, turned] = useTurning(open)
  if (!open) return <CardBack game="treasure" />
  return (
    <span style={travels(card.id, ...(turning ? ['turned'] : []))} className="block size-full">
      <TurnedCard game="treasure" back="brightness-190" turns={turning} onTurned={turned}>
        {skull ? (
          <img
            src="/art/treasure/skull.webp"
            alt=""
            className="size-full rounded-card object-cover"
          />
        ) : (
          <CardFace card={card} game="treasure" />
        )}
      </TurnedCard>
    </span>
  )
}

const groundName = (state: TreasureState, card: Card) =>
  isSkull(state, card)
    ? t('The Captain’s Skull', 'Der Schädel des Kapitäns')
    : !card.suit
      ? t('Trap', 'Falle')
      : card.suit === 'diamonds'
        ? `${card.rank >= 10 ? t('Jewel', 'Juwel') : t('Coins', 'Münzen')}, ${cardName(card)}`
        : `${card.suit === 'hearts' ? t('Rock', 'Fels') : t('Soil', 'Erde')}, ${cardName(card)}`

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
  const filling = fillerOf(state)
  const jewel = state.diamonds.at(-1)
  return (
    <div className="flex shrink-0 items-center justify-between gap-1 px-3 pb-2 text-base leading-tight short:pb-1">
      <p className="relative flex items-center gap-2">
        <SuitShape suit="spades" className="w-8 text-glow-spades" />
        <span>
          <strong className="block font-display text-3xl leading-none font-normal lining-nums">
            {state.spades}
          </strong>
          {state.spades === 1 ? t('spade', 'Spaten') : t('spades', 'Spaten')}
        </span>
        <Change value={state.spades} good="up" className="-top-1 left-14" />
      </p>
      <Drawer>
        <DrawerTrigger
          render={
            <Button size="small" variant="quiet" disabled={over} data-spot="trade">
              <span className="flex items-center gap-1.5 text-left text-base leading-tight whitespace-nowrap">
                <span aria-hidden="true" className="h-9 w-6.5 shrink-0 rounded-sm bg-black/30">
                  {jewel && (
                    <span
                      key={jewel.id}
                      style={travels(jewel.id, 'still')}
                      className="block size-full"
                    >
                      <CardFace card={jewel} game="treasure" />
                    </span>
                  )}
                </span>
                <span>
                  {found(state)} {t('of', 'von')} {DIAMONDS}
                  <span className="block text-sm">{t('Trade', 'Tausch')}</span>
                </span>
              </span>
            </Button>
          }
        />
        <TradeContent state={state} play={play} />
      </Drawer>
      <p className="flex items-center justify-end gap-1.5 text-right">
        <span>
          <strong className="block text-xl leading-none lining-nums">
            {state.clubs.length + state.hearts.length}
          </strong>
          {t('to fill', 'zum Füllen')}
        </span>
        <span className="h-9 w-6.5 rounded-sm bg-black/30" data-spot="fill">
          {filling && (
            <span key={filling.id} style={travels(filling.id, 'still')} className="block size-full">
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
      title={t('Trade treasure', 'Schätze tauschen')}
      description={t(
        'Trade at least 15 points in diamonds for a spade. They still count as found, but you lose their points.',
        'Tausche Karokarten im Wert von mindestens 15 Punkten gegen einen Spaten. Sie zählen weiter als gefunden, aber ihre Punkte gehen verloren.',
      )}
      footer={
        <>
          <DrawerClose render={<Button variant="quiet">{t('Keep it', 'Behalten')}</Button>} />
          <DrawerClose
            render={
              <Button
                disabled={sum < 15 || full}
                onClick={() => {
                  play({ type: 'trade', cardIds: cards.map((card) => card.id) })
                  setIds([])
                }}
              >
                {sum < 15
                  ? t(`${sum} of 15 points`, `${sum} von 15 Punkten`)
                  : t(`Spade for ${sum}`, `Spaten für ${sum}`)}
              </Button>
            }
          />
        </>
      }
    >
      <p className="mt-3 text-lg font-bold">
        {full
          ? t('You still have all thirteen spades.', 'Du hast noch alle dreizehn Spaten.')
          : state.diamonds.length === 0
            ? t('You have no diamonds yet.', 'Du hast noch keine Karokarten.')
            : t('Jewels count 10, coins count 5.', 'Juwelen zählen 10, Münzen zählen 5.')}
      </p>
      <ul className="mt-3 grid grid-cols-5 gap-2.5">
        {state.diamonds.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              aria-pressed={ids.includes(card.id)}
              aria-label={t(
                `${cardName(card)}, ${pointsOf(card)} points`,
                `${cardName(card)}, ${pointsOf(card)} Punkte`,
              )}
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
  last,
  play,
  onRestart,
}: {
  state: TreasureState
  chosen: number | null
  options: { main: Option | null; ways: Option[] } | null
  way: Option | null
  /** The place has no further way to show. */
  last: boolean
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
            ? t(
                'Start at the top. Soil is free, rock costs a spade. Digging blind is risky.',
                'Beginne oben. Erde ist gratis, Fels kostet 1 Spaten. Blind graben ist riskant.',
              )
            : t(
                'Tap your tunnel or a card beside it.',
                'Tippe auf deinen Gang oder eine Karte daneben.',
              )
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
            <Skull />{' '}
            {skull
              ? t('Variant: with the Captain’s Skull', 'Variante: mit Schädel des Kapitäns')
              : t('Variant: add the Captain’s Skull', 'Variante: Schädel des Kapitäns dazu')}
          </Button>
        ) : (
          <Button disabled>{t('Choose a spot', 'Stelle wählen')}</Button>
        )}
      </ActionPanel>
    )

  const place = state.grid[chosen]
  const { main } = options
  const more = last ? '' : t(' Tap again to switch.', ' Erneut tippen zum Wechseln.')
  /** An open card shows what will happen. A closed one keeps its secret. */
  const trial = main && place?.open ? playTreasure(state, main.action) : null
  const boom = trial?.ok && trial.state.end === 'blast'

  if (!place) {
    const filling = fillerOf(state)
    const cut = way?.kind === 'fill' && way.cut
    return (
      <ActionPanel
        hint={
          !way
            ? chosen === state.at
              ? t(
                  'You stand here, and there is no other place to go.',
                  'Hier stehst du, und du kannst nirgends sonst hin.',
                )
              : t('This tunnel is cut off from yours.', 'Dieser Gang ist von deinem abgeschnitten.')
            : !filling
              ? t(
                  'You have no soil or rock to fill it with.',
                  'Du hast weder Erde noch Fels zum Füllen.',
                )
              : cut
                ? t(
                    `The tunnel splits. You stay on the lit side.${more}`,
                    `Der Gang teilt sich. Du bleibst auf der hellen Seite.${more}`,
                  )
                : t(
                    'Filling a hole keeps a trap quiet.',
                    'Ein gefülltes Loch hält eine Falle ruhig.',
                  )
        }
      >
        <Button
          disabled={!way || !filling || state.spades === 0}
          onClick={() => way && play(way.action)}
        >
          {filling
            ? t(
                `Fill with ${cardName(filling)}, 1 spade`,
                `Mit ${cardName(filling)} füllen, 1 Spaten`,
              )
            : t('Fill it for a spade', 'Für einen Spaten zuschütten')}
        </Button>
      </ActionPanel>
    )
  }

  const { suit } = place.card
  const costs = suit === 'hearts'
  const hint = !main
    ? place.open && !suit
      ? t(
          'The trap goes off when two places beside it are cleared.',
          'Die Falle löst aus, wenn zwei Stellen neben ihr frei sind.',
        )
      : way
        ? t(`Only a probe can reach it.${more}`, `Nur die Sonde reicht so weit.${more}`)
        : t('You cannot reach it yet.', 'Du kommst noch nicht heran.')
    : !place.open
      ? state.spades === 0
        ? t(
            'With no spades left, rock or a trap ends the dig.',
            'Ohne Spaten endet die Grabung bei Fels oder Falle.',
          )
        : t(
            `Rock costs 1 spade. Traps end the dig.${way ? (last ? ' Probe first to check.' : ' Tap again to switch probes.') : ''}`,
            `Fels kostet 1 Spaten. Fallen beenden die Grabung.${way ? (last ? ' Die Sonde prüft vorab.' : ' Erneut tippen dreht die Sonde.') : ''}`,
          )
      : boom
        ? t(
            'Careful: this sets off the trap beside it.',
            'Vorsicht: Das löst die Falle daneben aus.',
          )
        : `${groundName(state, place.card)}.${costs ? t(' Clearing it costs a spade.', ' Wegräumen kostet einen Spaten.') : suit === 'diamonds' ? t(` Worth ${pointsOf(place.card)} points.`, ` ${pointsOf(place.card)} Punkte wert.`) : t(' Clearing it is free.', ' Wegräumen kostet nichts.')}`
  /** A probe also passes open ground, but it only shows what is still closed. */
  const closedOf = (cells: readonly number[]) =>
    cells.filter((cell) => !state.grid[cell]?.open).length
  const Arrow = way?.kind === 'probe' ? ARROW[way.direction] : null
  const cost = (
    <span className="inline-flex items-center gap-0.5">
      1 <SuitShape suit="spades" className="size-4" />
      <span className="sr-only">{t('spade', 'Spaten')}</span>
    </span>
  )
  return (
    <ActionPanel hint={hint}>
      {way && Arrow && (
        <Button
          size="small"
          variant={main ? 'quiet' : 'primary'}
          disabled={state.spades === 0}
          onClick={() => play(way.action)}
        >
          <span className="flex items-center gap-1">
            <Arrow className="size-4" />
            {t('Probe', 'Sondieren')}
            {/* The glow on the ground shows how many. */}
            <span className="sr-only">: {cardsText(closedOf(way.cells))}, </span>
          </span>
          {cost}
        </Button>
      )}
      {(main || !way) && (
        <Button
          size="small"
          variant={boom ? 'danger' : 'primary'}
          disabled={!main || (costs && place.open && state.spades === 0)}
          onClick={() => main && play(main.action)}
        >
          {!place.open ? (
            t('Turn it over', 'Aufdecken')
          ) : suit === 'diamonds' ? (
            t('Take the treasure', 'Schatz nehmen')
          ) : costs ? (
            <>
              {isSkull(state, place.card)
                ? t('Clear it', 'Wegräumen')
                : t('Break rock', 'Zerschlagen')}{' '}
              {cost}
            </>
          ) : (
            t('Clear it', 'Wegräumen')
          )}
        </Button>
      )}
    </ActionPanel>
  )
}

const LAST = spoken(() => ({
  dug: t('You dug right into a trap.', 'Du hast direkt in eine Falle gegraben.'),
  blast: t('Two holes beside the trap. It goes off.', 'Zwei Löcher neben der Falle. Sie löst aus.'),
  rock: t('Rock, and no spade left.', 'Fels, und kein Spaten mehr.'),
  stuck: t('Nothing is left to dig with.', 'Zum Graben ist nichts mehr übrig.'),
}))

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
      title={
        won
          ? t('Home with the treasure', 'Mit dem Schatz nach Hause')
          : t('The dig is over', 'Die Grabung ist vorbei')
      }
      last={
        won
          ? t('You climb out into the sun.', 'Du kletterst hinaus in die Sonne.')
          : LAST()[state.end ?? 'stuck']
      }
      hero={
        hero && (
          <Hero won={won}>
            <CardFace card={hero} game="treasure" className="shadow-lift" />
          </Hero>
        )
      }
    >
      <p>
        {t(
          <>
            Score <strong className="text-2xl">{scoreOf(state)}</strong>, with {found(state)} of{' '}
            {DIAMONDS} diamonds
          </>,
          <>
            <strong className="text-2xl">{scoreOf(state)}</strong> Punkte, mit {found(state)} von{' '}
            {DIAMONDS} Karokarten
          </>,
        )}
      </p>
    </SoloEnding>
  )
}
