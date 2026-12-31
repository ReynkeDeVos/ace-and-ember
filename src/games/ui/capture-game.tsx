import { cn } from 'cn'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Change } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { Hero } from '#/components/ending'
import { ActionPanel, ConfirmButton } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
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
import { t } from '#/lib/language'
import { travels } from '#/lib/motion'
import { useRounds } from '#/lib/use-rounds'

import { SoloEnding, SoloFrame, useSolo, type SoloRules } from './solo'

const RULES: SoloRules<CaptureState, CaptureAction> = {
  create: () => createCapture(newSeed()),
  play: playCapture,
  isFresh: ({ round, step, lost, discard }) =>
    round === 1 && step === 'act' && lost.length === 0 && discard.length === 0,
  endOf: (state) =>
    state.phase === 'playing' ? null : { won: state.phase === 'won', score: royalsWon(state) },
  cues: captureCues,
}

const nameOf = (card: Card) => (isJoker(card) ? 'Joker' : cardName(card))

export function CaptureGame() {
  const [round, restart] = useRounds('capture')
  return <Hunt key={round} onRestart={restart} />
}

function Hunt({ onRestart }: { onRestart: () => void }) {
  const { state, last, dealt, end, act } = useSolo('capture', RULES)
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

  return (
    <SoloFrame game="capture" what="hunt" over={!!end} onRestart={onRestart}>
      <div className="flex shrink-0 items-center justify-between px-4 pb-2 text-base">
        <span className="flex items-center gap-2">
          {dealt ? (
            <Pile
              game="capture"
              name="enemies"
              empty={state.enemies.length === 0}
              className="h-9 w-6.5"
            />
          ) : (
            <span className="h-9 w-6.5" />
          )}
          <span className="leading-tight">
            {t(
              <>
                <strong className="lining-nums tabular-nums">{state.enemies.length}</strong> beasts
                to come
              </>,
              <>
                noch <strong className="lining-nums tabular-nums">{state.enemies.length}</strong>{' '}
                Wesen
              </>,
            )}
          </span>
        </span>
        <span className="relative text-right leading-tight">
          {t(
            <>
              <Change value={royalsWon(state)} good="up" className="-top-2 right-full mr-2" />
              <strong className="font-display text-2xl leading-none font-normal lining-nums">
                {royalsWon(state)}
              </strong>{' '}
              of {ROYALS} nobles caught
            </>,
            <>
              <Change value={royalsWon(state)} good="up" className="-top-2 right-full mr-2" />{' '}
              <strong className="font-display text-2xl leading-none font-normal lining-nums">
                {royalsWon(state)}
              </strong>{' '}
              von {ROYALS} Adligen
            </>,
          )}
        </span>
      </div>

      <ol
        aria-label={t('Enemies', 'Gegner')}
        className="grid min-h-0 flex-5 card-row grid-cols-4 gap-2 px-4 [--fit:8.5rem] wide:gap-4"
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
                  'text-center text-sm leading-5',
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
                  kinds={['foe']}
                  chosen={card.id === enemyId}
                  label={t(
                    `${cardName(card)}, strength ${valueOf(card)}${place === 0 ? ', in front' : ''}`,
                    `${cardName(card)}, Stärke ${valueOf(card)}${place === 0 ? ', ganz vorn' : ''}`,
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

      <Piles state={state} dealt={dealt} caught={last?.action.type === 'capture'} />

      <div className="relative grid min-h-0 flex-5 card-row grid-cols-4 gap-2 px-4 pt-2 pb-3 [--fit:8.5rem] wide:gap-4">
        {!dealt && <Deck game="capture" />}
        {(dealt ? state.hand : []).map((card) => (
          <CardButton
            key={card.id}
            card={card}
            game="capture"
            chosen={chosen.includes(card)}
            dim={!fits(card)}
            label={nameOf(card)}
            disabled={!!end}
            onClick={() => toggle(card)}
            className="card-place"
          />
        ))}
      </div>

      {end ? (
        <CaptureEnding state={state} won={end.won} last={last} onRestart={onRestart} />
      ) : (
        <div inert={!dealt} className="contents">
          <Moves state={state} chosen={chosen} enemy={enemy} play={play} />
        </div>
      )}
    </SoloFrame>
  )
}

/** Between the two lines: the cards you own. A caught beast turns to your side here. */
function Piles({ state, dealt, caught }: { state: CaptureState; dealt: boolean; caught: boolean }) {
  const top = state.discard.at(-1)
  return (
    <Drawer>
      <DrawerTrigger className="mt-2 h-16 shrink-0 text-left text-base leading-tight short:h-12">
        <span className="flex h-full items-center gap-3 px-4">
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
            {t(
              <>
                <Change value={state.deck.length} className="-top-3 left-6" />
                <strong className="lining-nums tabular-nums">{state.deck.length}</strong> to draw
              </>,
              <>
                <Change value={state.deck.length} className="-top-3 left-6" /> noch{' '}
                <strong className="lining-nums tabular-nums">{state.deck.length}</strong>
              </>,
            )}
          </span>
          <span className="flex-1 text-right underline decoration-paper/50 underline-offset-3">
            {t(
              <>
                <strong className="lining-nums tabular-nums">{state.discard.length}</strong>{' '}
                discarded
                <span className="block text-paper-dim">{state.lost.length} lost for good</span>
              </>,
              <>
                <strong className="lining-nums tabular-nums">{state.discard.length}</strong>{' '}
                abgelegt <span className="block text-paper-dim">{state.lost.length} verloren</span>
              </>,
            )}
          </span>
          <span className="h-full w-11.5 shrink-0 rounded-card bg-black/25 short:w-9">
            {top && (
              <span
                key={top.id}
                style={travels(top.id, ...(caught ? ['caught'] : []))}
                className="block size-full"
              >
                <CardFace card={top} game="capture" />
              </span>
            )}
          </span>
        </span>
      </DrawerTrigger>
      <DrawerContent
        title={t('Your cards', 'Deine Karten')}
        description={t(
          'When the deck is empty, the discarded cards are shuffled and become the new deck.',
          'Wenn das Deck leer ist, werden die abgelegten Karten gemischt und bilden das neue Deck.',
        )}
        footer={
          <DrawerClose render={<Button>{t('Back to the hunt', 'Zurück zur Jagd')}</Button>} />
        }
      >
        {(
          [
            [t('Still to draw, sorted', 'Noch zu ziehen, sortiert'), state.deck],
            [t('Discarded', 'Abgelegt'), state.discard],
            [t('Lost for good', 'Endgültig verloren'), state.lost],
          ] as const
        ).map(([title, cards]) => (
          <section key={title}>
            <h3 className="mt-5 text-2xl">
              {title} ({cards.length})
            </h3>
            <ul className="mt-2 grid grid-cols-6 gap-2">
              {cards
                .toSorted(
                  (a, b) => (a.suit ?? '').localeCompare(b.suit ?? '') || valueOf(a) - valueOf(b),
                )
                .map((card) => (
                  <li key={card.id} aria-label={nameOf(card)} className="aspect-[5/7]">
                    <CardFace card={card} game="capture" />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </DrawerContent>
    </Drawer>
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
    const missing = 4 - state.hand.length + chosen.length
    return (
      <ActionPanel
        hint={t(
          'Tap cards you want to throw away. Then your hand fills up to four.',
          'Tippe Karten an, die du abwerfen willst. Dann füllt sich deine Hand auf vier auf.',
        )}
      >
        <Button onClick={() => play({ type: 'draw', cardIds })}>
          {chosen.length > 0
            ? t(
                `Throw ${chosen.length} away, draw ${missing}`,
                `${chosen.length} abwerfen, ${missing} ziehen`,
              )
            : missing > 0
              ? t(`Keep all, draw ${missing}`, `Alle behalten, ${missing} ziehen`)
              : t('Keep all four', 'Alle vier behalten')}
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
          'Tap a beast you want to catch and cards of its suit.',
          'Tippe ein Wesen an, das du fangen willst, und Karten seiner Farbe.',
        )
      : t(
          'Now tap a beast, or give one card to the front.',
          'Tippe jetzt ein Wesen an, oder gib eine Karte an das vorderste.',
        )
    : chosen.length === 0
      ? t(
          `Needs ${valueOf(enemy)} in ${suitName(enemy.suit ?? 'clubs')}.`,
          `Braucht ${valueOf(enemy)} in ${suitName(enemy.suit ?? 'clubs')}.`,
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
          label={t('Yield', 'Aufgeben')}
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
                  `The ${front ? cardName(front) : 'beast'} leaves and takes your ${first ? nameOf(first) : 'card'} with it, both for good.`,
                  `${front ? cardName(front) : 'Das Wesen'} geht und nimmt ${first ? nameOf(first) : 'deine Karte'} mit, beide endgültig.`,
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
      hero={
        hero && (
          <Hero won={won}>
            <CardFace card={hero} game="capture" foe={!won} className="shadow-lift" />
          </Hero>
        )
      }
    >
      <p>
        {won
          ? t(
              'Every ace and every royal is on your side.',
              'Alle Asse und Bildkarten stehen auf deiner Seite.',
            )
          : t(
              `You had ${royalsWon(state)} of ${ROYALS} nobles on your side.`,
              `Du hattest ${royalsWon(state)} von ${ROYALS} Adligen auf deiner Seite.`,
            )}
      </p>
    </SoloEnding>
  )
}
