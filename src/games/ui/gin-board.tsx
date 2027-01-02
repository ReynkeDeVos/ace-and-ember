import { cn } from 'cn'
import { useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace } from '#/components/card-face'
import { Pile } from '#/components/deck'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, cardsOf, range, type Card } from '#/games/cards'
import {
  arrange,
  deadwoodWithout,
  isOpening,
  targetOf,
  totalOf,
  type GinAction,
  type GinSpread,
  type GinView,
} from '#/games/gin'
import { t } from '#/lib/language'
import { travels } from '#/lib/motion'

import { does, tut, namesOf, Players, Waiting, type BoardProps } from './table-parts'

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
  // A card that has left the hand is not chosen any more, should it ever come back.
  if (chosenId && !chosen) setChosenId(null)
  const can = (type: GinAction['type']) => !result && moves.some((move) => move.type === type)
  const { melds, deadwood } = arrange(view.hand)
  const waits = !view.pair.includes(view.me)

  return (
    <>
      {head ?? (
        <Players
          seats={seats}
          me={view.me}
          turn={result ? view.winner : view.step === 'scored' ? null : view.turn}
          holds={view.handCounts}
        >
          {(seat) => (
            <span className={cn(!view.pair.includes(seat) && 'text-sm')}>
              <strong className="lining-nums tabular-nums">{view.scores[seat]}</strong>/
              {targetOf(view.options)}
              {!view.pair.includes(seat) && t(' · waits', ' · Pause')}
            </span>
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
              aria-label={t(
                `Hidden cards, ${view.stockCount} left`,
                `Verdeckte Karten, noch ${view.stockCount}`,
              )}
              onClick={() => onAction({ type: 'draw' })}
              className={cn(
                'relative aspect-[5/7] h-full max-h-44 wide:max-h-56 max-w-full rounded-card text-light',
                can('draw') && 'animate-beckon',
              )}
            >
              <Pile game="gin" empty={view.stockCount === 0} className="size-full" />
              <span className="absolute inset-x-0 -bottom-1 mx-auto w-fit rounded-sm bg-ground/90 px-2 text-base font-bold text-paper">
                {t(<>{view.stockCount} left</>, <>noch {view.stockCount}</>)}
              </span>
            </button>
            <button
              type="button"
              disabled={!can('take')}
              aria-label={
                view.top
                  ? t(`Open card, ${cardName(view.top)}`, `Offene Karte, ${cardName(view.top)}`)
                  : t('No open card', 'Keine offene Karte')
              }
              onClick={() => onAction({ type: 'take' })}
              className={cn(
                'relative aspect-[5/7] h-full max-h-44 wide:max-h-56 max-w-full rounded-card bg-black/25 text-light',
                can('take') && 'animate-beckon',
              )}
            >
              {view.below && (
                <span
                  key={view.below.id}
                  style={travels(view.below.id, 'still')}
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
                  // Somebody else takes it. In your own hand it is seen anyway.
                  data-to={view.turn === view.me ? undefined : `seat-${view.turn}`}
                  style={travels(view.top.id, 'still')}
                  className="absolute inset-0"
                >
                  <CardFace card={view.top} game="gin" className="shadow-lift" />
                </span>
              )}
            </button>
          </div>
          {waits ? (
            <p className="flex flex-5 items-center justify-center px-8 text-center text-xl text-balance">
              {t(
                'You sit out this hand. When someone wins, you play them next.',
                'Du setzt diese Runde aus. Wer gewinnt, spielt danach gegen dich.',
              )}
            </p>
          ) : (
            <Hand
              view={view}
              melds={melds}
              deadwood={deadwood}
              chosen={chosen}
              playable={result ? [] : moves.flatMap((m) => ('cardId' in m ? m.cardId : []))}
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
  playable,
  onChoose,
}: {
  view: GinView
  melds: Card[][]
  deadwood: Card[]
  chosen: Card | null
  /** The cards that may leave the hand now. */
  playable: readonly string[]
  onChoose: (card: Card) => void
}) {
  const loose = deadwood.toSorted((a, b) => a.rank - b.rank)
  const cards = [
    ...melds.flatMap((meld, i) => meld.map((card) => ({ card, meld: i }))),
    ...loose.map((card) => ({ card, meld: -1 })),
  ]
  return (
    <section
      aria-label={t('Your hand', 'Deine Hand')}
      className="flex min-h-0 flex-5 flex-col px-3"
    >
      <p className="flex shrink-0 justify-between gap-2 pb-2.5 text-base leading-tight">
        <span>
          {t('Deadwood', 'Restpunkte')} <strong className="lining-nums">{totalOf(deadwood)}</strong>
        </span>
        <span className="text-right">
          {view.limit === 0
            ? t('Only gin ends this hand', 'Hier zählt nur Gin')
            : t(`Knock at ${view.limit} or less`, `Klopfen bis ${view.limit}`)}
          {view.double && t(' · 2× points', ' · doppelte Punkte')}
        </span>
      </p>
      <ul className="grid min-h-0 flex-1 card-row grid-cols-6 grid-rows-[repeat(2,minmax(0,auto))] content-center gap-x-1.5 gap-y-3 pb-3 [--fit:7.5rem]">
        {cards.map(({ card, meld }) => (
          <li key={card.id} className="relative card-place min-h-0">
            <CardButton
              card={card}
              game="gin"
              chosen={card === chosen}
              dim={playable.length > 0 && !playable.includes(card.id)}
              disabled={!playable.includes(card.id)}
              onClick={() => onChoose(card)}
              className="size-full"
            />
            {meld >= 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-x-0 -bottom-2 after-deal h-1.5 rounded-xs',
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
  const rival = nameOf(view.pair.find((seat) => seat !== view.turn) ?? view.turn)
  if (view.step === 'scored')
    return (
      <ActionPanel hint={notice ?? resultText(view, nameOf)}>
        <Button disabled={view.ready[view.me]} onClick={() => onAction({ type: 'next' })}>
          {view.ready[view.me]
            ? t('Waiting for the others', 'Warten auf die anderen')
            : t('Next hand', 'Nächste Runde')}
        </Button>
      </ActionPanel>
    )
  if (moves.length === 0)
    return <Waiting hint={notice ?? newsOf(view, nameOf)} who={nameOf(view.turn)} />
  switch (view.step) {
    case 'offer':
      return (
        <ActionPanel hint={notice ?? t(`Do you want the ${top}?`, `Willst du ${top}?`)}>
          <Button variant="quiet" onClick={() => onAction({ type: 'refuse' })}>
            {t('Leave it', 'Liegen lassen')}
          </Button>
          <Button onClick={() => onAction({ type: 'take' })}>{t('Take it', 'Nehmen')}</Button>
        </ActionPanel>
      )
    case 'draw':
      if (view.onlyKnock === 'last')
        return (
          <ActionPanel
            hint={
              notice ??
              t(
                `The deck is used up. You can take the ${top} and knock with it.`,
                `Der Stapel ist verbraucht. Mit ${top} kannst du noch klopfen.`,
              )
            }
          >
            <Button variant="quiet" onClick={() => onAction({ type: 'refuse' })}>
              {t('Leave it', 'Liegen lassen')}
            </Button>
            <Button onClick={() => onAction({ type: 'take' })}>
              {t('Take and knock', 'Nehmen und klopfen')}
            </Button>
          </ActionPanel>
        )
      return (
        <ActionPanel
          hint={
            notice ??
            (view.refused === 2
              ? t('Both passed. Draw from the deck.', 'Beide passen. Zieh vom Stapel.')
              : view.onlyKnock === 'back'
                ? t(
                    `${does(rival, 'throw')} your card back. You may only take it to knock.`,
                    `${tut(rival, 'wirfst', 'wirft')} deine Karte zurück. Nehmen darfst du sie nur zum Klopfen.`,
                  )
                : t(
                    `${does(rival, 'discard')} the ${top}.`,
                    `${tut(rival, 'wirfst', 'wirft')} ${top} ab.`,
                  ))
          }
        >
          <Button onClick={() => onAction({ type: 'draw' })}>{t('Draw', 'Ziehen')}</Button>
          <Button
            variant="quiet"
            disabled={!moves.some((move) => move.type === 'take')}
            onClick={() => onAction({ type: 'take' })}
          >
            {t('Take it', 'Nehmen')}
          </Button>
        </ActionPanel>
      )
    default: {
      const left = chosen && deadwoodWithout(view.hand, chosen)
      const cardId = chosen?.id ?? ''
      const knocks = moves.some((move) => move.type === 'knock' && move.cardId === cardId)
      const any = moves.some((move) => move.type === 'knock')
      const discards = moves.some((move) => move.type === 'discard')
      const opening = isOpening(view, view.stockCount, view.top !== null)
      return (
        <ActionPanel
          hint={
            notice ??
            (!chosen
              ? opening
                ? t(
                    'You begin with eleven cards. Choose one to discard.',
                    'Du beginnst mit elf Karten. Wähle eine zum Abwerfen.',
                  )
                : !discards
                  ? t(
                      'Now you have to knock. Choose a discard.',
                      'Jetzt musst du klopfen. Wähle eine Karte zum Abwerfen.',
                    )
                  : any
                    ? t(
                        'You can knock. Choose a discard.',
                        'Du kannst klopfen. Wähle eine Karte zum Abwerfen.',
                      )
                    : t('Choose a card to discard.', 'Wähle eine Karte zum Abwerfen.')
              : left === 0
                ? t(
                    'Every card is in a meld. That is gin.',
                    'Jede Karte gehört zu einer Kombination. Das ist Gin.',
                  )
                : t(
                    `${left} deadwood is left without the ${cardName(chosen)}.`,
                    `Ohne ${cardName(chosen)} bleiben ${left} Restpunkte.`,
                  ))
          }
        >
          {knocks && (
            <Button variant="glow" onClick={() => onAction({ type: 'knock', cardId })}>
              {left === 0 ? 'Gin!' : t(`Knock with ${left}`, `Klopfen mit ${left}`)}
            </Button>
          )}
          {(discards || !knocks) && (
            <Button
              variant={knocks ? 'quiet' : 'primary'}
              disabled={!chosen || !discards}
              onClick={() => onAction({ type: 'discard', cardId })}
            >
              {discards ? t('Discard', 'Abwerfen') : t('Knock', 'Klopfen')}
            </Button>
          )}
        </ActionPanel>
      )
    }
  }
}

/** What has just happened, for whoever did not do it. */
export function newsOf(
  view: GinView,
  nameOf: (seat: number) => string,
  before?: GinView | null,
): string {
  if (view.step === 'scored' || view.phase === 'over') return resultText(view, nameOf)
  const top = view.top && cardName(view.top)
  if (before && view.step !== 'discard') {
    const who = nameOf(before.turn)
    if (before.step === 'discard')
      return t(`${does(who, 'discard')} the ${top}.`, `${tut(who, 'legst', 'legt')} ${top} ab.`)
    if (before.step === 'offer')
      return t(`${does(who, 'leave')} the ${top}.`, `${tut(who, 'willst', 'will')} ${top} nicht.`)
  }
  if (isOpening(view, view.stockCount, view.top !== null))
    return t(
      `${does(nameOf(view.turn), 'begin')} with eleven cards.`,
      `${tut(nameOf(view.turn), 'beginnst', 'beginnt')} mit elf Karten.`,
    )
  /** Everybody saw which open card was taken. */
  const taken = cardsOf(range(1, 13)).find(({ id }) => id === view.taken)
  return view.step === 'discard'
    ? taken
      ? t(
          `${does(nameOf(view.turn), 'take')} the ${cardName(taken)}.`,
          `${tut(nameOf(view.turn), 'nimmst', 'nimmt')} ${cardName(taken)}.`,
        )
      : t(
          `${does(nameOf(view.turn), 'draw')} a card.`,
          `${tut(nameOf(view.turn), 'ziehst', 'zieht')} eine Karte.`,
        )
    : view.step === 'offer'
      ? t(
          `${does(nameOf(view.turn), 'look')} at the ${top}.`,
          `${tut(nameOf(view.turn), 'überlegst', 'überlegt')}: ${top}?`,
        )
      : t(`The ${top} lies open.`, `${top} liegt offen.`)
}

export function resultText({ result }: GinView, nameOf: (seat: number) => string) {
  if (!result?.knocker || result.winner === null)
    return t(
      'Only two cards remain in the deck. This hand doesn’t count.',
      'Nur noch zwei Karten im Stapel. Diese Runde zählt nicht.',
    )
  const winner = t(
    does(nameOf(result.winner), 'get'),
    tut(nameOf(result.winner), 'bekommst', 'bekommt'),
  )
  const knocker = nameOf(result.knocker.seat)
  switch (result.kind) {
    case 'gin':
      return t(
        `${does(knocker, 'go')} gin. ${winner} ${result.points} points.`,
        `${tut(knocker, 'hast', 'hat')} Gin. ${winner} ${result.points} Punkte.`,
      )
    case 'undercut':
      return t(
        `Undercut! ${winner} ${result.points} points.`,
        `Unterboten! ${winner} ${result.points} Punkte.`,
      )
    default:
      return t(
        `${does(knocker, 'knock')}. ${winner} ${result.points} points.`,
        `${tut(knocker, 'klopfst', 'klopft')}. ${winner} ${result.points} Punkte.`,
      )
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
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col justify-evenly gap-2 overflow-y-auto px-3 pb-2">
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
      what: t('Meld', 'Kombination'),
    })),
    { cards: spread.laidOff, ink: 'bg-paper', what: t('Added', 'Angelegt') },
    {
      cards: spread.deadwood,
      ink: 'bg-danger',
      what: t('Deadwood', 'Restpunkte'),
    },
  ].filter(({ cards }) => cards.length > 0)
  return (
    <section>
      <h2 className={cn('text-2xl leading-tight', won && 'text-light')}>{title}</h2>
      <div className="mt-1 flex gap-1.5">
        {groups.map(({ cards, ink, what }) => (
          <div key={cards[0]!.id} style={{ flex: cards.length }}>
            <ul aria-label={what} className="flex gap-0.5">
              {cards.map((card) => (
                <li
                  key={card.id}
                  aria-label={cardName(card)}
                  data-card={card.id}
                  data-from={`seat-${spread.seat}`}
                  style={travels(card.id)}
                  className="aspect-[5/8] min-w-0 flex-1"
                >
                  <CardFace card={card} game="gin" />
                </li>
              ))}
            </ul>
            <span aria-hidden="true" className={cn('mt-1 block h-1.5 rounded-xs', ink)} />
          </div>
        ))}
      </div>
      <p className="mt-1 flex justify-between gap-2 text-base leading-tight">
        {spread.melds.length > 0 && (
          <span>
            {t(
              `${spread.melds.length} ${spread.melds.length === 1 ? 'meld' : 'melds'}`,
              `${spread.melds.length} ${spread.melds.length === 1 ? 'Kombination' : 'Kombinationen'}`,
            )}
          </span>
        )}
        {spread.laidOff.length > 0 && (
          <span>{t(`${spread.laidOff.length} added`, `${spread.laidOff.length} angelegt`)}</span>
        )}
        <span className="only:ml-auto">
          {t('Deadwood', 'Restpunkte')} <strong>{totalOf(spread.deadwood)}</strong>
        </span>
      </p>
    </section>
  )
}
