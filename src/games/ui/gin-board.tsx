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
import { useMat } from '#/lib/mat'
import { travels } from '#/lib/motion'

import { Field } from './mat-parts'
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
  const mat = useMat()
  const [chosenId, setChosenId] = useState<string | null>(null)
  const nameOf = namesOf(seats, view.me)
  const chosen = view.hand.find((card) => card.id === chosenId) ?? null
  // A card that has left the hand is not chosen any more, should it ever come back.
  if (chosenId && !chosen) setChosenId(null)
  const can = (type: GinAction['type']) => !result && moves.some((move) => move.type === type)
  const { melds, deadwood } = arrange(view.hand)
  const waits = !view.pair.includes(view.me)

  const who = head ?? (
    <Players
      seats={seats}
      me={view.me}
      turn={result ? view.winner : view.step === 'scored' ? null : view.turn}
      holds={view.handCounts}
      stacked={mat === 'wide'}
      className="mat:px-0 mat:pb-0"
    >
      {(seat) => (
        <span className={cn(!view.pair.includes(seat) && 'text-sm')}>
          <strong className="lining-nums tabular-nums">{view.scores[seat]}</strong>/
          {targetOf(view.options)}
          {!view.pair.includes(seat) && t(' · waits', ' · Pause')}
        </span>
      )}
    </Players>
  )
  const stock = (
    <button
      type="button"
      disabled={!can('draw')}
      aria-label={t(
        `Hidden cards, ${view.stockCount} left`,
        `Verdeckte Karten, noch ${view.stockCount}`,
      )}
      onClick={() => onAction({ type: 'draw' })}
      className={cn(
        'relative aspect-[5/7] h-full max-h-44 wide:max-h-56 mat:h-auto mat:max-h-none mat:w-[min(100cqw,100cqh*5/7)] max-w-full rounded-card text-light',
        can('draw') && 'animate-beckon',
      )}
    >
      <Pile game="gin" empty={view.stockCount === 0} className="size-full" />
      <span className="absolute inset-x-0 -bottom-1 mx-auto w-fit rounded-sm bg-ground/90 px-2 text-base font-bold text-paper">
        {t(<>{view.stockCount} left</>, <>noch {view.stockCount}</>)}
      </span>
    </button>
  )
  const pile = (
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
        'relative aspect-[5/7] h-full max-h-44 wide:max-h-56 mat:h-auto mat:max-h-none mat:w-[min(100cqw,100cqh*5/7)] max-w-full rounded-card bg-black/25 text-light',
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
  )
  const own = waits ? (
    <p className="flex flex-5 items-center justify-center px-8 text-center text-xl text-balance">
      {t(
        'You sit out this hand. When someone wins, you play them next.',
        'Du setzt diese Runde aus. Wer gewinnt, spielt danach gegen dich.',
      )}
    </p>
  ) : (
    <Hand
      mat={mat !== null}
      view={view}
      melds={melds}
      deadwood={deadwood}
      chosen={chosen}
      playable={result ? [] : moves.flatMap((m) => ('cardId' in m ? m.cardId : []))}
      onChoose={(card) => setChosenId(card.id === chosenId ? null : card.id)}
    />
  )
  const place = '@container-size grid min-h-0 flex-1 place-items-center pb-1'
  return (
    <>
      {mat ? (
        <div
          className={cn(
            'grid min-h-0 flex-1 gap-3 px-3 pb-3',
            mat === 'wide'
              ? 'grid-cols-[16rem_minmax(0,1fr)_16rem] grid-rows-[minmax(0,1.1fr)_minmax(0,1fr)]'
              : 'grid-rows-[auto_minmax(0,1fr)_minmax(0,1.5fr)]',
            view.result && (mat === 'wide' ? 'grid-rows-1' : 'grid-rows-[auto_minmax(0,1fr)]'),
          )}
        >
          <div>{who}</div>
          {view.result ? (
            <div className="flex min-h-0 wide:col-span-2">
              <Showdown view={view} nameOf={nameOf} />
            </div>
          ) : (
            <>
              <div
                className={cn(
                  'grid min-h-0 grid-cols-2 gap-3',
                  mat === 'tall' && 'grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem]',
                )}
              >
                <Field title={t('Deck', 'Stapel')}>
                  <div className={place}>{stock}</div>
                </Field>
                <Field title={t('Discard', 'Ablage')}>
                  <div className={place}>{pile}</div>
                </Field>
                {mat === 'tall' && (
                  <Knocking view={view} deadwood={waits ? null : totalOf(deadwood)} />
                )}
              </div>
              {mat === 'wide' && (
                <Knocking view={view} deadwood={waits ? null : totalOf(deadwood)} />
              )}
              <div className="flex min-h-0 min-w-0 flex-col wide:col-span-3">{own}</div>
            </>
          )}
        </div>
      ) : (
        <>
          {who}
          {view.result ? (
            <Showdown view={view} nameOf={nameOf} />
          ) : (
            <>
              <div className="grid min-h-0 flex-4 grid-cols-2 place-items-center gap-4 px-10 pb-2">
                {stock}
                {pile}
              </div>
              {own}
            </>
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

/** When you may knock, and how far away you are. */
function Knocking({ view, deadwood }: { view: GinView; deadwood: number | null }) {
  return (
    <Field title={t('Knocking', 'Klopfen')}>
      <p className="text-lg leading-tight">
        {view.limit === 0
          ? t('Only gin ends this hand', 'Hier zählt nur Gin')
          : t(
              <>
                with{' '}
                <strong className="font-display text-3xl font-normal lining-nums">
                  {view.limit}
                </strong>{' '}
                deadwood or less
              </>,
              <>
                bis{' '}
                <strong className="font-display text-3xl font-normal lining-nums">
                  {view.limit}
                </strong>{' '}
                Restpunkte
              </>,
            )}
      </p>
      {deadwood !== null && (
        <p className="text-lg leading-tight">
          {t('You have', 'Du hast')}{' '}
          <strong
            className={cn(
              'font-display text-3xl font-normal lining-nums',
              deadwood <= view.limit && 'text-light',
            )}
          >
            {deadwood}
          </strong>
        </p>
      )}
      {view.double && (
        <p className="text-lg leading-tight text-light">{t('Double points', 'Doppelte Punkte')}</p>
      )}
    </Field>
  )
}

function Hand({
  mat,
  view,
  melds,
  deadwood,
  chosen,
  playable,
  onChoose,
}: {
  mat: boolean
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
  const place = ({ card, meld }: { card: Card; meld: number }) => (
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
  )
  const row = 'flex min-h-0 min-w-0 flex-1 items-center justify-center gap-1.5 pb-2 *:max-w-30'
  if (mat)
    return (
      // What belongs together lies together, so the rest is seen at once.
      <section
        aria-label={t('Your hand', 'Deine Hand')}
        className="flex min-h-0 flex-1 flex-col gap-3 wide:flex-row"
      >
        {melds.length > 0 && (
          <Field
            title={t('Melds', 'Kombinationen')}
            style={{ flexGrow: cards.length - loose.length }}
            className="basis-0 tall:grow!"
          >
            <div className="flex min-h-0 flex-1 gap-5">
              {melds.map((meld, i) => (
                <ul
                  key={meld[0]!.id}
                  style={{ flexGrow: meld.length }}
                  className={cn(row, 'basis-0')}
                >
                  {meld.map((card) => place({ card, meld: i }))}
                </ul>
              ))}
            </div>
          </Field>
        )}
        {loose.length > 0 && (
          <Field
            title={t('Deadwood', 'Restpunkte')}
            aside={<strong className="text-xl">{totalOf(deadwood)}</strong>}
            style={{ flexGrow: loose.length }}
            className="min-w-40! basis-0 tall:grow!"
          >
            <ul className={row}>{loose.map((card) => place({ card, meld: -1 }))}</ul>
          </Field>
        )}
      </section>
    )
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
        {cards.map(place)}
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
    default: {
      // Gin and an undercut always bring more than one.
      const one = result.points === 1
      return t(
        `${does(knocker, 'knock')}. ${winner} ${result.points} ${one ? 'point' : 'points'}.`,
        `${tut(knocker, 'klopfst', 'klopft')}. ${winner} ${result.points} ${one ? 'Punkt' : 'Punkte'}.`,
      )
    }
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
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col justify-evenly gap-2 overflow-y-auto px-3 pb-2 mat:max-w-4xl">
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
