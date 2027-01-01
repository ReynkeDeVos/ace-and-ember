import { cn } from 'cn'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Change, HitFlash, useChange } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { Hero } from '#/components/ending'
import { ActionPanel, Meter } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, newSeed, type Card } from '#/games/cards'
import { scoundrelWord } from '#/games/catalog'
import { scoundrelCues } from '#/games/cues'
import {
  avoidBlocked,
  createScoundrel,
  damageWithWeapon,
  kindOf,
  MAX_HEALTH,
  playScoundrel,
  strengthOf,
  weaponBlocked,
  type ScoundrelAction,
  type ScoundrelState,
} from '#/games/scoundrel'
import { scoundrelTale } from '#/games/tales'
import { capital, t } from '#/lib/language'
import { travels } from '#/lib/motion'
import { useProfile } from '#/lib/profile'
import { useRounds } from '#/lib/use-rounds'

import { SoloEnding, SoloFrame, useSolo, type SoloRules } from './solo'

export function ScoundrelGame() {
  const [run, restart] = useRounds('scoundrel')
  return <Run key={run} onRestart={restart} />
}

const RULES: SoloRules<ScoundrelState, ScoundrelAction> = {
  create: () => createScoundrel(newSeed()),
  play: playScoundrel,
  isFresh: ({ dungeon, discarded, taken, avoidedLast }) =>
    dungeon.length === 40 && discarded === 0 && taken === 0 && !avoidedLast,
  endOf: ({ phase, score }) => (phase === 'playing' ? null : { won: phase === 'won', score }),
  cues: scoundrelCues,
  tell: scoundrelTale,
}

function Run({ onRestart }: { onRestart: () => void }) {
  const { state, final, dealt, act, replay } = useSolo('scoundrel', RULES)
  /** The last monster that was faced. It stands in the light when the run ends. */
  const [foe, setFoe] = useState<Card | null>(null)
  const [chosenId, setChosenId] = useState<string | null>(null)
  const best = useProfile()?.records.scoundrel.best ?? null
  const chosen = state.room.find((card) => card?.id === chosenId) ?? null
  const over = final.phase !== 'playing'
  const hero = final.phase === 'won' ? (final.weapon?.card ?? foe) : foe

  function touch(card: Card) {
    if (isPlainGain(state, card)) play({ type: 'take', cardId: card.id, barehanded: false })
    else setChosenId(card.id === chosenId ? null : card.id)
  }
  function play(action: ScoundrelAction) {
    if (!act(action, action.type === 'avoid' ? 'avoid' : undefined)) return
    setChosenId(null)
    if (action.type === 'take' && action.cardId === chosen?.id && kindOf(chosen) === 'monster')
      setFoe(chosen)
  }

  return (
    <SoloFrame game="scoundrel" what="run" over={over} replay={replay} onRestart={onRestart}>
      <Health state={state} chosen={chosen} dealt={dealt} />

      <div className="relative grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3 px-4 wide:grid-cols-4 wide:grid-rows-1 wide:gap-4 wide:py-2">
        {state.room.map((card, place) =>
          card && dealt ? (
            <CardButton
              key={card.id}
              card={card}
              game="scoundrel"
              chosen={card.id === chosenId}
              label={`${cardName(card)}, ${scoundrelWord(card)}`}
              kinds={[kindOf(card)]}
              disabled={over}
              onClick={() => touch(card)}
            />
          ) : (
            <span
              // The place itself is the identity of an empty space.
              // oxlint-disable-next-line react/no-array-index-key
              key={`empty-${place}`}
              className="rounded-card bg-black/25"
            />
          ),
        )}
        {!dealt && <Deck game="scoundrel" />}
      </div>

      <WeaponRack state={state} />

      {over ? (
        <SoloEnding
          what="run"
          onRestart={onRestart}
          won={final.phase === 'won'}
          title={
            final.phase === 'won'
              ? t('You made it out', 'Du hast es geschafft')
              : t('The dungeon wins', 'Der Dungeon gewinnt')
          }
          last={
            final.phase === 'won'
              ? t('The dungeon is empty.', 'Der Dungeon ist leer.')
              : t(
                  `The ${foe ? scoundrelWord(foe) : 'dungeon'} struck you down.`,
                  `Das war zu viel: ${foe ? scoundrelWord(foe) : 'der Dungeon'}.`,
                )
          }
          hero={
            hero && (
              <Hero won={final.phase === 'won'}>
                <CardFace card={hero} game="scoundrel" className="shadow-lift" />
              </Hero>
            )
          }
        >
          <p>
            {t('Score', 'Punkte:')} <strong className="text-2xl">{final.score}</strong>
            {best !== null &&
              (best === final.score
                ? t(', your best so far', ', dein bisheriger Rekord')
                : t(`, your best is ${best}`, `, dein Rekord ist ${best}`))}
          </p>
        </SoloEnding>
      ) : (
        <div inert={!dealt} className="contents">
          {/* A second tap on the button that started the game must not play a move. */}
          <Moves state={state} chosen={chosen} play={play} />
        </div>
      )}
    </SoloFrame>
  )
}

/** Nothing to weigh and nothing to lose, so one tap is enough: a first weapon, or a potion that heals in full. */
const isPlainGain = (state: ScoundrelState, card: Card) =>
  kindOf(card) === 'weapon'
    ? !state.weapon
    : kindOf(card) === 'potion' && !state.potionUsed && state.health + card.rank <= MAX_HEALTH

const expectedLoss = (state: ScoundrelState, monster: Card) =>
  weaponBlocked(state, monster) ? strengthOf(monster) : damageWithWeapon(state, monster)

function Health({
  state,
  chosen,
  dealt,
}: {
  state: ScoundrelState
  chosen: Card | null
  dealt: boolean
}) {
  const health = useChange(state.health)
  return (
    <div className="flex shrink-0 items-end gap-4 px-4 pb-3">
      {health.by < 0 && <HitFlash key={health.times} />}
      <p className="font-display text-5xl leading-none lining-nums tabular-nums">
        <span
          key={health.times}
          className={cn('block', health.by < 0 && 'animate-shake', health.by > 0 && 'animate-pop')}
        >
          {state.health}
        </span>
      </p>
      <div className="flex-1 pb-1">
        <div className="mb-1 flex justify-between text-base">
          <span className="relative">
            {t('Health', 'Leben')}
            <Change value={state.health} good="up" className="-top-2.5 left-full ml-2" />
          </span>
          <span className="flex items-center gap-2">
            {dealt ? (
              <Pile game="scoundrel" empty={state.dungeon.length === 0} className="-my-1 h-7 w-5" />
            ) : (
              <span className="-my-1 h-7 w-5" />
            )}
            {t(
              `${state.dungeon.length} left in the dungeon`,
              `noch ${state.dungeon.length} im Dungeon`,
            )}
          </span>
        </div>
        <Meter
          label={t('Health', 'Leben')}
          value={state.health}
          max={MAX_HEALTH}
          preview={chosen && kindOf(chosen) === 'monster' ? expectedLoss(state, chosen) : 0}
        />
      </div>
    </div>
  )
}

function WeaponRack({ state: { weapon } }: { state: ScoundrelState }) {
  const last = weapon?.slain.at(-1)
  return (
    <div className="flex h-24 shrink-0 items-center gap-4 px-4 py-2 max-[380px]:gap-2">
      {weapon ? (
        <>
          <div className="flex h-full gap-1">
            <span
              data-card={weapon.card.id}
              className="h-full w-15"
              style={travels(weapon.card.id)}
            >
              <CardFace card={weapon.card} game="scoundrel" />
            </span>
            {weapon.slain.slice(-3).map((card) => (
              <span
                key={card.id}
                data-card={card.id}
                className="h-full w-10 max-[380px]:w-8"
                style={travels(card.id)}
              >
                <CardFace card={card} game="scoundrel" />
              </span>
            ))}
          </div>
          <p className="text-lg leading-tight">
            <strong className="block">
              {capital(scoundrelWord(weapon.card))} {weapon.card.rank}
            </strong>
            <span key={last?.id} className={cn('inline-block', last && 'animate-pop')}>
              {last
                ? t(`Hits only below ${strengthOf(last)}`, `Trifft nur unter ${strengthOf(last)}`)
                : t('Fresh, hits everything', 'Frisch, trifft alles')}
            </span>
          </p>
        </>
      ) : (
        <p className="text-lg text-paper-dim">
          {t('No weapon yet. Diamonds are weapons.', 'Noch keine Waffe. Karokarten sind Waffen.')}
        </p>
      )}
    </div>
  )
}

function Moves({
  state,
  chosen,
  play,
}: {
  state: ScoundrelState
  chosen: Card | null
  play: (action: ScoundrelAction) => void
}) {
  if (!chosen) {
    const blocked = avoidBlocked(state)
    const left = Math.min(3 - state.taken, state.room.filter(Boolean).length)
    return (
      <ActionPanel
        hint={
          blocked && state.taken === 0
            ? blocked
            : state.taken === 0
              ? t(
                  `Face ${left} ${left === 1 ? 'card' : 'cards'} in this room or avoid it.`,
                  `Nimm ${left} ${left === 1 ? 'Karte' : 'Karten'} in diesem Raum, oder lass ihn aus.`,
                )
              : t(
                  `Face ${left} more ${left === 1 ? 'card' : 'cards'} in this room.`,
                  `Nimm noch ${left} ${left === 1 ? 'Karte' : 'Karten'} in diesem Raum.`,
                )
        }
      >
        <Button variant="quiet" disabled={!!blocked} onClick={() => play({ type: 'avoid' })}>
          {t('Avoid this room', 'Diesen Raum auslassen')}
        </Button>
      </ActionPanel>
    )
  }

  const take = (barehanded = false) => play({ type: 'take', cardId: chosen.id, barehanded })
  switch (kindOf(chosen)) {
    case 'weapon': {
      const { weapon } = state
      return (
        <ActionPanel
          hint={
            weapon &&
            t(
              `Replaces your ${scoundrelWord(weapon.card)} ${weapon.card.rank}.`,
              `Ersetzt deine Waffe: ${scoundrelWord(weapon.card)} ${weapon.card.rank}.`,
            )
          }
        >
          <Button onClick={() => take()}>
            {t(
              <>
                Take the {scoundrelWord(chosen)} {chosen.rank}
              </>,
              <>
                {scoundrelWord(chosen)} {chosen.rank} nehmen
              </>,
            )}
          </Button>
        </ActionPanel>
      )
    }
    case 'potion': {
      const gain = state.potionUsed ? 0 : Math.min(chosen.rank, MAX_HEALTH - state.health)
      /** The very last card of a healthy winner counts on top of the score. */
      const bonus =
        state.dungeon.length === 0 &&
        state.room.filter(Boolean).length === 1 &&
        state.health + gain === MAX_HEALTH
      return (
        <ActionPanel
          hint={
            bonus
              ? t(
                  `The last card. With full health it counts ${chosen.rank} extra points.`,
                  `Die letzte Karte. Bei vollem Leben zählt sie ${chosen.rank} Punkte extra.`,
                )
              : state.potionUsed
                ? t(
                    'You already used a potion in this room. This one won’t heal you.',
                    'Du hast hier schon einen Trank benutzt. Dieser heilt dich nicht.',
                  )
                : gain === 0
                  ? t('You’re already at full health.', 'Du hast schon volles Leben.')
                  : t(
                      `This brings you to ${MAX_HEALTH} health.`,
                      `Damit hast du wieder ${MAX_HEALTH} Leben.`,
                    )
          }
        >
          <Button onClick={() => take()}>
            {bonus && gain === 0
              ? t('Take it', 'Nehmen')
              : state.potionUsed
                ? t('Throw it away', 'Wegwerfen')
                : gain === 0
                  ? t('Drink without healing', 'Ohne Heilung trinken')
                  : t(`Drink, gain ${gain} health`, `Trinken, ${gain} Leben dazu`)}
          </Button>
        </ActionPanel>
      )
    }
    case 'monster': {
      const blocked = weaponBlocked(state, chosen)
      const armed = damageWithWeapon(state, chosen)
      const bare = strengthOf(chosen)
      return (
        <ActionPanel
          hint={
            blocked ??
            t(
              `${capital(scoundrelWord(chosen))} with strength ${bare}.`,
              `${capital(scoundrelWord(chosen))} mit Stärke ${bare}.`,
            )
          }
        >
          <Button
            variant={bare >= state.health ? 'danger' : blocked ? 'primary' : 'quiet'}
            onClick={() => take(true)}
          >
            <Outcome how={t('Bare hands', 'Bloße Hände')} loss={bare} health={state.health} />
          </Button>
          {!blocked && (
            <Button variant={armed >= state.health ? 'danger' : 'primary'} onClick={() => take()}>
              <Outcome how={t('Use weapon', 'Mit Waffe')} loss={armed} health={state.health} />
            </Button>
          )}
        </ActionPanel>
      )
    }
  }
}

function Outcome({ how, loss, health }: { how: string; loss: number; health: number }) {
  return (
    <span>
      {how}
      <span className="block text-base font-bold">
        {loss >= health
          ? t('You die', 'Du stirbst')
          : loss === 0
            ? t('No damage', 'Kein Schaden')
            : t(`Lose ${loss} health`, `${loss} Leben weniger`)}
      </span>
    </span>
  )
}
