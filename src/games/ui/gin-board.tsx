import { cn } from 'cn'
import { useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace } from '#/components/card-face'
import { Pile } from '#/components/deck'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, type Card } from '#/games/cards'
import {
  arrange,
  deadwoodWithout,
  targetOf,
  totalOf,
  type GinAction,
  type GinSpread,
  type GinView,
} from '#/games/gin'
import { travels } from '#/lib/motion'

import { does, namesOf, Players, Waiting, type BoardProps } from './table-parts'

const MELD_INK = ['bg-glow-spades', 'bg-glow-diamonds', 'bg-glow-clubs']

export function GinBoard({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
  head,
}: BoardProps<GinView, GinAction> & {
  /** Stands above the hand instead of the players and their points. */
  head?: ReactNode
}) {
  const [chosenId, setChosenId] = useState<string | null>(null)
  const nameOf = namesOf(seats, view.me)
  const chosen = view.hand.find((card) => card.id === chosenId) ?? null
  const can = (type: GinAction['type']) => !result && moves.some((move) => move.type === type)
  const { melds, deadwood } = arrange(view.hand)
  const waits = !view.pair.includes(view.me)

  return (
    <>
      {head ?? (
        <Players
          seats={seats}
          me={view.me}
          turn={result || view.step === 'scored' ? null : view.turn}
        >
          {(seat) => (
            <>
              <strong className="lining-nums">{view.scores[seat]}</strong> of{' '}
              {targetOf(view.options)}
              {!view.pair.includes(seat) && ', waits'}
            </>
          )}
        </Players>
      )}

      {view.result ? (
        <Showdown view={view} nameOf={nameOf} />
      ) : (
        <>
          <div className="grid min-h-0 flex-4 grid-cols-2 place-items-center gap-4 px-10 pb-2">
            <button
              type="button"
              disabled={!can('draw')}
              aria-label={`Hidden cards, ${view.stockCount} left`}
              onClick={() => onAction({ type: 'draw' })}
              className={cn(
                'relative aspect-[5/7] h-full max-h-44 max-w-full rounded-card text-light',
                can('draw') && 'animate-beckon',
              )}
            >
              <Pile game="gin" empty={view.stockCount === 0} className="size-full" />
              <span className="absolute inset-x-0 -bottom-1 mx-auto w-fit rounded-sm bg-ground/90 px-2 text-base font-bold text-paper">
                {view.stockCount} left
              </span>
            </button>
            <button
              type="button"
              disabled={!can('take')}
              aria-label={view.top ? `Open card, ${cardName(view.top)}` : 'No open card'}
              onClick={() => onAction({ type: 'take' })}
              className={cn(
                'relative aspect-[5/7] h-full max-h-44 max-w-full rounded-card bg-black/25 text-light',
                can('take') && 'animate-beckon',
              )}
            >
              {view.below && (
                <span
                  key={view.below.id}
                  style={travels(view.below.id)}
                  className="absolute inset-0"
                >
                  <CardFace card={view.below} game="gin" />
                </span>
              )}
              {view.top && (
                <span
                  key={view.top.id}
                  data-card={view.top.id}
                  data-from={`seat-${view.pair.find((seat) => seat !== view.turn) ?? ''}`}
                  style={travels(view.top.id)}
                  className="absolute inset-0"
                >
                  <CardFace card={view.top} game="gin" className="shadow-lift" />
                </span>
              )}
            </button>
          </div>
          {waits ? (
            <p className="flex flex-5 items-center justify-center px-8 text-center text-xl text-balance">
              You sit this hand out and play against the winner next.
            </p>
          ) : (
            <Hand
              view={view}
              melds={melds}
              deadwood={deadwood}
              chosen={chosen}
              active={can('discard')}
              onChoose={(card) => setChosenId(card.id === chosenId ? null : card.id)}
            />
          )}
        </>
      )}

      {result ?? (
        <Moves
          view={view}
          moves={moves}
          notice={notice}
          chosen={chosen}
          nameOf={nameOf}
          onAction={onAction}
        />
      )}
    </>
  )
}

function Hand({
  view,
  melds,
  deadwood,
  chosen,
  active,
  onChoose,
}: {
  view: GinView
  melds: Card[][]
  deadwood: Card[]
  chosen: Card | null
  active: boolean
  onChoose: (card: Card) => void
}) {
  const loose = deadwood.toSorted((a, b) => a.rank - b.rank)
  const cards = [
    ...melds.flatMap((meld, i) => meld.map((card) => ({ card, meld: i }))),
    ...loose.map((card) => ({ card, meld: -1 })),
  ]
  return (
    <section aria-label="Your hand" className="flex min-h-0 flex-5 flex-col px-3">
      <p className="flex shrink-0 justify-between pb-1.5 text-base">
        <span>
          Deadwood <strong className="lining-nums">{totalOf(deadwood)}</strong>
        </span>
        <span>
          Knock with {view.limit} or less{view.double && ', counts double'}
        </span>
      </p>
      <ul className="grid min-h-0 flex-1 grid-cols-6 grid-rows-[repeat(2,minmax(0,auto))] content-center gap-x-1.5 gap-y-3 pb-3">
        {cards.map(({ card, meld }) => (
          <li key={card.id} className="relative card-place min-h-0">
            <CardButton
              card={card}
              game="gin"
              chosen={card === chosen}
              dim={active && card.id === view.taken}
              disabled={!active || card.id === view.taken}
              onClick={() => onChoose(card)}
              className="size-full"
            />
            {meld >= 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-x-0 -bottom-2 h-1.5 rounded-xs',
                  MELD_INK[meld % MELD_INK.length],
                )}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Moves({
  view,
  moves,
  notice,
  chosen,
  nameOf,
  onAction,
}: Pick<BoardProps<GinView, GinAction>, 'view' | 'moves' | 'notice' | 'onAction'> & {
  chosen: Card | null
  nameOf: (seat: number) => string
}) {
  const top = view.top && cardName(view.top)
  if (view.step === 'scored')
    return (
      <ActionPanel hint={notice ?? resultText(view, nameOf)}>
        <Button disabled={view.ready[view.me]} onClick={() => onAction({ type: 'next' })}>
          {view.ready[view.me] ? 'Waiting for the others' : 'Next hand'}
        </Button>
      </ActionPanel>
    )
  if (moves.length === 0)
    return (
      <Waiting
        hint={
          notice ??
          (view.step === 'discard'
            ? `${does(nameOf(view.turn), 'draw')} a card.`
            : view.step === 'offer'
              ? `${does(nameOf(view.turn), 'look')} at the ${top}.`
              : `The ${top} lies open.`)
        }
        who={nameOf(view.turn)}
      />
    )
  switch (view.step) {
    case 'offer':
      return (
        <ActionPanel hint={notice ?? `Do you want the ${top}?`}>
          <Button variant="quiet" onClick={() => onAction({ type: 'refuse' })}>
            Leave it
          </Button>
          <Button onClick={() => onAction({ type: 'take' })}>Take it</Button>
        </ActionPanel>
      )
    case 'draw':
      return (
        <ActionPanel
          hint={
            notice ??
            (view.refused === 2
              ? 'Nobody wanted that card. Draw one.'
              : 'Draw, or take the open card.')
          }
        >
          <Button onClick={() => onAction({ type: 'draw' })}>Draw</Button>
          <Button
            variant="quiet"
            disabled={!moves.some((move) => move.type === 'take')}
            onClick={() => onAction({ type: 'take' })}
          >
            Take the {top}
          </Button>
        </ActionPanel>
      )
    default: {
      const left = chosen && deadwoodWithout(view.hand, chosen)
      const cardId = chosen?.id ?? ''
      const knocks = moves.some((move) => move.type === 'knock' && move.cardId === cardId)
      const any = moves.some((move) => move.type === 'knock')
      return (
        <ActionPanel
          hint={
            notice ??
            (!chosen
              ? any
                ? 'You could knock. Choose the card you throw away.'
                : 'Choose a card to throw away.'
              : left === 0
                ? 'Every card is in a meld. That is gin.'
                : `${left} deadwood is left without the ${cardName(chosen)}.`)
          }
        >
          {knocks && (
            <Button variant="glow" onClick={() => onAction({ type: 'knock', cardId })}>
              {left === 0 ? 'Gin!' : `Knock with ${left}`}
            </Button>
          )}
          <Button
            variant={knocks ? 'quiet' : 'primary'}
            disabled={!chosen}
            onClick={() => onAction({ type: 'discard', cardId })}
          >
            Throw it away
          </Button>
        </ActionPanel>
      )
    }
  }
}

export function resultText({ result }: GinView, nameOf: (seat: number) => string) {
  if (!result?.knocker || result.winner === null) return 'No cards left. This hand does not count.'
  const winner = does(nameOf(result.winner), 'get')
  const knocker = nameOf(result.knocker.seat)
  switch (result.kind) {
    case 'gin':
      return `${does(knocker, 'go').replace('gos', 'goes')} gin. ${winner} ${result.points} points.`
    case 'undercut':
      return `Undercut! ${winner} ${result.points} points.`
    default:
      return `${does(knocker, 'knock')}. ${winner} ${result.points} points.`
  }
}

/** Both hands lie open: melds first, then what is left over. */
function Showdown({ view, nameOf }: { view: GinView; nameOf: (seat: number) => string }) {
  const { result } = view
  if (!result?.knocker || !result.rival)
    return (
      <div className="grid min-h-0 flex-1 place-items-center">
        <div className="h-40 w-28 opacity-50">
          <CardBack game="gin" />
        </div>
      </div>
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-evenly gap-3 overflow-y-auto px-3 pb-2">
      {[result.knocker, result.rival].map((spread) => (
        <Spread
          key={spread.seat}
          spread={spread}
          title={`${nameOf(spread.seat)}${spread.seat === result.winner ? `, +${result.points}` : ''}`}
          won={spread.seat === result.winner}
        />
      ))}
    </div>
  )
}

function Spread({ spread, title, won }: { spread: GinSpread; title: string; won: boolean }) {
  const groups = [
    ...spread.melds.map((cards, i) => ({
      cards,
      ink: MELD_INK[i % MELD_INK.length],
      what: 'Meld',
    })),
    { cards: spread.laidOff, ink: 'bg-paper', what: 'Added' },
    { cards: spread.deadwood, ink: 'bg-danger', what: `Deadwood ${totalOf(spread.deadwood)}` },
  ].filter(({ cards }) => cards.length > 0)
  return (
    <section>
      <h2 className={cn('text-3xl', won && 'text-light')}>{title}</h2>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2">
        {groups.map(({ cards, ink, what }) => (
          <div key={cards[0]!.id}>
            <ul className="flex gap-0.5">
              {cards.map((card) => (
                <li
                  key={card.id}
                  aria-label={cardName(card)}
                  style={travels(card.id)}
                  className="h-20 w-10 short:h-16 short:w-9"
                >
                  <CardFace card={card} game="gin" />
                </li>
              ))}
            </ul>
            <span aria-hidden="true" className={cn('mt-1 block h-1.5 rounded-xs', ink)} />
            <span className="text-sm">{what}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
