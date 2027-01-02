import { cn } from 'cn'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { ActionPanel, ConfirmButton } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import {
  captureBlocked,
  createCapture,
  isJoker,
  isRoyal,
  playCapture,
  ROYALS,
  royalsWon,
  strengthAgainst,
  valueOf,
  type CaptureAction,
  type CaptureState,
} from '#/games/capture'
import { cardName, newSeed, suitName, type Card } from '#/games/cards'
import { captureCues } from '#/games/cues'
import { captureTale } from '#/games/tales'
import { t } from '#/lib/language'
import { useMat } from '#/lib/mat'
import { listOf, travels } from '#/lib/motion'
import { useRounds } from '#/lib/use-rounds'

import { Field } from './mat-parts'
import { SoloEnding, SoloFrame, useSolo, type SoloRules } from './solo'
import { cardsText } from './table-parts'

const RULES: SoloRules<CaptureState, CaptureAction> = {
  create: () => createCapture(newSeed()),
  play: playCapture,
  isFresh: ({ round, step, lost, discard }) =>
    round === 1 && step === 'act' && lost.length === 0 && discard.length === 0,
  endOf: (state) =>
    state.phase === 'playing' ? null : { won: state.phase === 'won', score: royalsWon(state) },
  cues: captureCues,
  tell: captureTale,
}

const nameOf = (card: Card) => (isJoker(card) ? 'Joker' : cardName(card))

export function CaptureGame() {
  const [round, restart] = useRounds('capture')
  return <Hunt key={round} onRestart={restart} />
}

function Hunt({ onRestart }: { onRestart: () => void }) {
  const { state, final, last, dealt, end, act, replay } = useSolo('capture', RULES)
  const mat = useMat()
  const [ids, setIds] = useState<string[]>([])
  const [enemyId, setEnemyId] = useState<string | null>(null)
  const chosen = state.hand.filter((card) => ids.includes(card.id))
  const enemy = state.row.find((card) => card.id === enemyId) ?? null
  const throwing = state.step === 'discard'

  function toggle(card: Card) {
    setIds(
      chosen.includes(card)
        ? ids.filter((id) => id !== card.id)
        : [...chosen.map((c) => c.id), card.id],
    )
  }
  function play(action: CaptureAction) {
    if (!act(action)) return
    setIds([])
    setEnemyId(null)
  }
  const fits = (card: Card) => throwing || !enemy || isJoker(card) || card.suit === enemy.suit

  const enemies = (
    <ol
      aria-label={t('Enemies', 'Gegner')}
      className="grid min-h-0 flex-5 card-row mat-row grid-cols-4 gap-2 px-4 [--fit:8.5rem] wide:gap-4 mat:px-0 mat:[--fit:12rem]"
    >
      {[0, 1, 2, 3].map((place) => {
        const card = dealt ? state.row[place] : undefined
        return (
          <li
            key={card?.id ?? place}
            className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)]"
          >
            <span
              className={cn(
                'mb-3 text-center text-sm leading-5',
                place === 0 ? 'font-extrabold text-light' : 'text-paper-dim',
              )}
            >
              {place === 0 ? t('Front', 'Vorn') : place + 1}
            </span>
            {card ? (
              <CardButton
                card={card}
                game="capture"
                foe
                from="enemies"
                to="enemies"
                chosen={card.id === enemyId}
                label={t(
                  `${cardName(card)}${place === 0 ? ', in front' : ''}`,
                  `${cardName(card)}${place === 0 ? ', ganz vorn' : ''}`,
                )}
                disabled={!!end || throwing}
                onClick={() => setEnemyId(card.id === enemyId ? null : card.id)}
                className="card-place self-start"
              />
            ) : (
              <span className="card-place self-start rounded-card bg-black/25" />
            )}
          </li>
        )
      })}
    </ol>
  )
  const own = (
    <div className="relative grid min-h-0 flex-5 card-row mat-row grid-cols-4 gap-2 px-4 pt-2 pb-3 [--fit:8.5rem] wide:gap-4 mat:px-0 mat:py-0 mat:[--fit:12rem]">
      {!dealt && <Deck game="capture" />}
      {(dealt ? state.hand : []).map((card) => (
        <CardButton
          key={card.id}
          card={card}
          game="capture"
          chosen={chosen.includes(card)}
          dim={!fits(card) && !chosen.includes(card)}
          label={nameOf(card)}
          disabled={!!end}
          onClick={() => toggle(card)}
          className="card-place"
        />
      ))}
    </div>
  )
  return (
    <SoloFrame game="capture" what="hunt" over={!!end} replay={replay} onRestart={onRestart}>
      {mat ? (
        <div
          className={cn(
            'grid min-h-0 flex-1 gap-3 px-3 pb-3',
            mat === 'wide'
              ? 'grid-cols-[12rem_minmax(0,1fr)_12rem] grid-rows-[minmax(0,1.1fr)_minmax(0,1fr)]'
              : 'grid-cols-2 grid-rows-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.8fr)]',
          )}
        >
          <Field title={t('To come', 'Es kommen')}>
            <div className={LYING}>
              <span className={PLACE}>
                {dealt && (
                  <Pile
                    game="capture"
                    name="enemies"
                    cards={state.enemies}
                    empty={state.enemies.length === 0}
                    className="size-full"
                  />
                )}
              </span>
              <span className="text-center text-base leading-tight">
                {t(
                  `${state.enemies.length} ${state.enemies.length === 1 ? 'beast' : 'beasts'}`,
                  `${state.enemies.length} Wesen`,
                )}
              </span>
            </div>
          </Field>
          <div className="flex min-h-0 tall:order-1 tall:col-span-2">{enemies}</div>
          <Nobles won={royalsWon(state)} />
          <Field title={t('Deck', 'Deck')} className="tall:order-1">
            <div className={LYING}>
              <span className={PLACE}>
                {dealt && (
                  <Pile game="capture" empty={state.deck.length === 0} className="size-full" />
                )}
              </span>
              <span className="relative text-center text-base leading-tight">
                <Change value={state.deck.length} className="-top-2 right-2" />
                {cardsText(state.deck.length)}
              </span>
            </div>
          </Field>
          <div className="flex min-h-0 tall:order-2 tall:col-span-2">{own}</div>
          <Field title={t('Discard', 'Ablage')} className="tall:order-1">
            <div className={LYING}>
              <Discarded
                state={state}
                className={cn(PLACE, 'rounded-card border-2 border-dashed border-paper/20')}
              />
              <span className="text-center text-base leading-tight">
                {cardsText(state.discard.length)}
                <span className="block text-paper-dim">
                  {state.lost.length} {t('lost for good', 'verloren')}
                </span>
              </span>
            </div>
          </Field>
        </div>
      ) : (
        <>
          <div className="flex shrink-0 items-center justify-between px-4 pb-2 text-base">
            <span className="flex items-center gap-2">
              {dealt ? (
                <Pile
                  game="capture"
                  name="enemies"
                  // An enemy that is given up does not come back.
                  cards={state.enemies}
                  empty={state.enemies.length === 0}
                  className="h-9 w-6.5"
                />
              ) : (
                <span className="h-9 w-6.5" />
              )}
              <span className="leading-tight">
                {t(
                  <>
                    <strong className="lining-nums tabular-nums">{state.enemies.length}</strong>{' '}
                    {state.enemies.length === 1 ? 'beast' : 'beasts'} to come
                  </>,
                  <>
                    noch{' '}
                    <strong className="lining-nums tabular-nums">{state.enemies.length}</strong>{' '}
                    Wesen
                  </>,
                )}
              </span>
            </span>
            <span className="relative text-right leading-tight">
              <Change value={royalsWon(state)} good="up" className="-top-2 right-full mr-2" />
              <strong className="font-display text-2xl leading-none font-normal lining-nums">
                {royalsWon(state)}
              </strong>{' '}
              {t(`of ${ROYALS} nobles caught`, `von ${ROYALS} Adligen`)}
            </span>
          </div>

          {enemies}
          <Piles state={state} dealt={dealt} />
          {own}
        </>
      )}

      {end ? (
        <CaptureEnding state={final} won={end.won} last={last} onRestart={onRestart} />
      ) : (
        <div inert={!dealt} className="contents until-dealt">
          <Moves state={state} chosen={chosen} enemy={enemy} play={play} />
        </div>
      )}
    </SoloFrame>
  )
}

/**
 * Between the two lines: the cards you own, as numbers only. The rules forbid looking through them.
 * A caught beast turns to your side here.
 */
function Piles({ state, dealt }: { state: CaptureState; dealt: boolean }) {
  return (
    <div className="mt-2 flex h-16 shrink-0 items-center gap-3 px-4 text-base leading-tight short:h-12">
      {dealt ? (
        <Pile
          game="capture"
          empty={state.deck.length === 0}
          className="h-12 w-8.5 short:h-10 short:w-7"
        />
      ) : (
        <span className="h-12 w-8.5 short:h-10 short:w-7" />
      )}
      <span className="relative flex-1">
        <Change value={state.deck.length} className="-top-3 left-6" />
        <strong className="lining-nums tabular-nums">{state.deck.length}</strong>{' '}
        {t('to draw', 'im Deck')}
      </span>
      <span className="flex-1 text-right">
        <strong className="lining-nums tabular-nums">{state.discard.length}</strong>{' '}
        {t('discarded', 'abgelegt')}
        <span className="block text-paper-dim">
          {state.lost.length} {t('lost for good', 'verloren')}
        </span>
      </span>
      <Discarded
        state={state}
        className="h-full w-11.5 shrink-0 rounded-card bg-black/25 short:w-9"
      />
    </div>
  )
}

const PLACE =
  'relative mx-auto block aspect-[5/7] min-h-0 max-w-full flex-1 wide:max-h-60 tall:mx-0 tall:h-full tall:flex-none'
/** A pile with its number, which lies beside it where the place is wider than high. */
const LYING =
  'flex min-h-0 flex-1 flex-col gap-1.5 tall:flex-row tall:items-center tall:justify-center tall:gap-4'

/** The cards you have thrown away. Only the last one is seen. */
function Discarded({ state, className }: { state: CaptureState; className: string }) {
  const top = state.discard.at(-1)
  return (
    <span
      data-pile="discard"
      // Everything else that leaves the hand is lost for good.
      data-cards={listOf([...state.discard, ...state.deck])}
      className={className}
    >
      {top && (
        <span
          key={top.id}
          style={travels(top.id, 'still')}
          className="block size-full mat:absolute mat:-inset-0.5 mat:size-auto"
        >
          <CardFace card={top} game="capture" />
        </span>
      )}
    </span>
  )
}

/** How many aces and court cards are on your side, one mark for each. */
function Nobles({ won }: { won: number }) {
  return (
    <Field title={t('Nobles', 'Adlige')}>
      <p className="relative text-lg leading-tight">
        <Change value={won} good="up" className="-top-2 right-2" />
        <strong className="font-display text-4xl leading-none font-normal lining-nums">
          {won}
        </strong>{' '}
        {t(`of ${ROYALS} caught`, `von ${ROYALS} gefangen`)}
      </p>
      <span
        aria-hidden="true"
        className="mt-1 grid grid-cols-4 gap-1.5 tall:mt-0 tall:grid-flow-col tall:grid-cols-none tall:gap-1"
      >
        {Array.from({ length: ROYALS }, (_, i) => (
          <span
            // oxlint-disable-next-line react/no-array-index-key
            key={i}
            className={cn('h-3 rounded-xs', i < won ? 'bg-light' : 'bg-paper/15')}
          />
        ))}
      </span>
    </Field>
  )
}

function Moves({
  state,
  chosen,
  enemy,
  play,
}: {
  state: CaptureState
  chosen: Card[]
  enemy: Card | null
  play: (action: CaptureAction) => void
}) {
  const cardIds = chosen.map((card) => card.id)
  if (state.step === 'discard') {
    // Late in the game there can be fewer cards left than places in the hand.
    const missing = Math.min(
      4 - state.hand.length + chosen.length,
      state.deck.length + state.discard.length + chosen.length,
    )
    return (
      <ActionPanel
        hint={
          state.hand.length === 0
            ? t('Your hand is empty.', 'Deine Hand ist leer.')
            : t(
                'Choose any cards to discard, then draw back up to four.',
                'Wähle, was du abwirfst. Zieh dann auf vier Karten nach.',
              )
        }
      >
        <Button onClick={() => play({ type: 'draw', cardIds })}>
          {chosen.length > 0
            ? t(
                `Discard ${chosen.length}, draw ${missing}`,
                `${chosen.length} abwerfen, ${missing} ziehen`,
              )
            : state.hand.length === 0
              ? t(`Draw ${missing}`, `${missing} ziehen`)
              : missing > 0
                ? state.hand.length === 1
                  ? t(`Keep it, draw ${missing}`, `Behalten, ${missing} ziehen`)
                  : t(`Keep all, draw ${missing}`, `Alle behalten, ${missing} ziehen`)
                : state.hand.length === 1
                  ? t('Keep it', 'Behalten')
                  : t('Keep them all', 'Alle behalten')}
        </Button>
      </ActionPanel>
    )
  }

  const front = state.row[0]
  const [first] = chosen
  const blocked = enemy && captureBlocked(state.hand, chosen, enemy)
  const strength = enemy && strengthAgainst(state.hand, chosen, enemy)
  const fatal = !!front && (isRoyal(front) || (!!first && isRoyal(first)))
  const canSacrifice = !!enemy && chosen.length === 2 && !chosen.some(isRoyal)
  const hint = !enemy
    ? chosen.length === 0
      ? t(
          'Choose a beast and cards of the same suit.',
          'Wähle ein Wesen und Karten derselben Farbe.',
        )
      : chosen.length === 1
        ? t(
            'Choose a beast or give this card to the front beast.',
            'Wähle ein Wesen oder gib diese Karte dem vordersten.',
          )
        : t('Choose a beast for these cards.', 'Wähle ein Wesen für diese Karten.')
    : chosen.length === 0
      ? t(
          `You need at least ${valueOf(enemy)} in ${suitName(enemy.suit ?? 'clubs')}.`,
          `Du brauchst mindestens ${valueOf(enemy)} in ${suitName(enemy.suit ?? 'clubs')}.`,
        )
      : canSacrifice && blocked
        ? t(
            `Give up both, and the ${cardName(enemy)} goes back under the pile.`,
            `Opfere beide, dann kommt ${cardName(enemy)} wieder unter den Stapel.`,
          )
        : (blocked ??
          t(
            `${strength} against ${valueOf(enemy)}. It joins you.`,
            `${strength} gegen ${valueOf(enemy)}. Es schließt sich dir an.`,
          ))

  return (
    <ActionPanel hint={hint}>
      {canSacrifice ? (
        <ConfirmButton
          label={t('Lose both', 'Beide opfern')}
          title={t('Drive it away?', 'Vertreiben?')}
          description={t(
            `Both cards are lost for good, and the ${cardName(enemy)} returns to the bottom of the pile.`,
            `Beide Karten sind endgültig verloren, und ${cardName(enemy)} kommt wieder unter den Stapel.`,
          )}
          confirm={t('Lose both cards', 'Beide Karten opfern')}
          onConfirm={() => play({ type: 'sacrifice', enemyId: enemy.id, cardIds })}
        />
      ) : (
        <ConfirmButton
          label={t('Yield', 'Ziehen lassen')}
          disabled={chosen.length !== 1 || !front}
          title={
            fatal
              ? t('This loses the game', 'Damit verlierst du das Spiel')
              : t('Let the front pass?', 'Das vorderste ziehen lassen?')
          }
          description={
            fatal
              ? t(
                  'An ace or a court card would be lost. Without all sixteen you cannot win any more.',
                  'Ein Ass oder eine Bildkarte wäre verloren. Ohne alle sechzehn kannst du nicht mehr gewinnen.',
                )
              : t(
                  `You lose both the ${front ? cardName(front) : 'beast'} and your ${first ? nameOf(first) : 'card'} for good.`,
                  `Du verlierst ${front ? cardName(front) : 'das Wesen'} und ${first ? nameOf(first) : 'deine Karte'} endgültig.`,
                )
          }
          confirm={fatal ? t('Give up', 'Aufgeben') : t('Let it pass', 'Ziehen lassen')}
          onConfirm={() => first && play({ type: 'yield', cardId: first.id })}
        />
      )}
      <Button
        disabled={!enemy || !!blocked}
        onClick={() => enemy && play({ type: 'capture', enemyId: enemy.id, cardIds })}
      >
        {t('Capture', 'Fangen')}
      </Button>
    </ActionPanel>
  )
}

function CaptureEnding({
  state,
  won,
  last,
  onRestart,
}: {
  state: CaptureState
  won: boolean
  last: { before: CaptureState } | null
  onRestart: () => void
}) {
  const fallen = state.lost.toReversed().find(isRoyal) ?? last?.before.row[0] ?? state.lost.at(-1)
  const hero = won ? state.discard.at(-1) : fallen
  return (
    <SoloEnding
      what="hunt"
      onRestart={onRestart}
      won={won}
      title={
        won
          ? t('The wild is yours', 'Die Wildnis gehört dir')
          : t('The hunt is over', 'Die Jagd ist vorbei')
      }
      last={
        won
          ? t('The last one joins you.', 'Das letzte Wesen schließt sich dir an.')
          : fallen
            ? t(`The ${cardName(fallen)} is lost.`, `${cardName(fallen)} ist verloren.`)
            : t('No card is left.', 'Keine Karte ist übrig.')
      }
      scores={[
        {
          value: royalsWon(state),
          label: t(`of ${ROYALS} nobles on your side`, `von ${ROYALS} Adligen bei dir`),
        },
      ]}
      hero={hero && <CardFace card={hero} game="capture" foe={!won} className="shadow-lift" />}
    >
      {won && (
        <p>
          {t(
            'Every ace and every royal is on your side.',
            'Alle Asse und Bildkarten stehen auf deiner Seite.',
          )}
        </p>
      )}
    </SoloEnding>
  )
}
