import { cn } from 'cn'
import { useState } from 'react'

import { CardFace } from '#/components/card-face'
import { Change, HitFlash, useChange } from '#/components/change'
import { Deck, Pile } from '#/components/deck'
import { Ending, Hero, ToAllGames } from '#/components/ending'
import { ActionPanel, ConfirmButton, GameFrame, Meter } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, newSeed, type Card } from '#/games/cards'
import { scoundrelName } from '#/games/catalog'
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
import { changeWaits, travels, withCardMotion } from '#/lib/motion'
import { recordResult, saveGame, useProfile, useSavedGame } from '#/lib/profile'
import { playCues } from '#/lib/sound'
import { useDeal } from '#/lib/use-deal'
import { useRounds } from '#/lib/use-rounds'

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function ScoundrelGame() {
  const [run, restart] = useRounds('scoundrel')
  return <Run key={run} onRestart={restart} />
}

const isFresh = ({ dungeon, discarded, taken, avoidedLast }: ScoundrelState) =>
  dungeon.length === 40 && discarded === 0 && taken === 0 && !avoidedLast

function Run({ onRestart }: { onRestart: () => void }) {
  const [state, setState] = useSavedGame('scoundrel', () => createScoundrel(newSeed()))
  const dealt = useDeal(isFresh(state))
  /** The last monster that was faced. It stands in the light when the run ends. */
  const [foe, setFoe] = useState<Card | null>(null)
  const [chosenId, setChosenId] = useState<string | null>(null)
  const best = useProfile()?.records.scoundrel.best ?? null
  const chosen = state.room.find((card) => card?.id === chosenId) ?? null
  const over = state.phase !== 'playing'
  const hero = state.phase === 'won' ? (state.weapon?.card ?? foe) : foe

  function play(action: ScoundrelAction) {
    if (changeWaits()) return
    const result = playScoundrel(state, action)
    if (!result.ok) return
    playCues(scoundrelCues(state, action, result.state))
    const ended = result.state.phase !== 'playing'
    saveGame('scoundrel', ended ? null : result.state)
    if (ended) recordResult('scoundrel', result.state.phase === 'won', result.state.score)
    withCardMotion(
      () => {
        setState(result.state)
        setChosenId(null)
        if (chosen && kindOf(chosen) === 'monster') setFoe(chosen)
      },
      action.type === 'avoid' ? 'avoid' : undefined,
    )
  }

  return (
    <GameFrame
      game="scoundrel"
      menu={
        !over && (
          <ConfirmButton
            label="Start a new run"
            title="Leave this run?"
            description="The current dungeon is lost and does not count for your record."
            confirm="Start over"
            onConfirm={onRestart}
          />
        )
      }
    >
      <Health state={state} chosen={chosen} dealt={dealt} />

      <div className="relative grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3 px-4">
        {state.room.map((card, place) =>
          card && dealt ? (
            <button
              key={card.id}
              type="button"
              aria-pressed={card.id === chosenId}
              aria-label={`${cardName(card)}, ${scoundrelName(card)}`}
              disabled={over}
              onClick={() => setChosenId(card.id === chosenId ? null : card.id)}
              className={cn(
                'min-h-0 rounded-card transition-[translate] duration-200 ease-paper',
                card.id === chosenId && '-translate-y-1.5 outline-4 outline-offset-0 outline-light',
              )}
            >
              <span
                data-card={card.id}
                style={travels(card.id, kindOf(card))}
                className="block size-full"
              >
                <CardFace card={card} game="scoundrel" />
              </span>
            </button>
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
        <Ending
          won={state.phase === 'won'}
          title={state.phase === 'won' ? 'You made it out' : 'The dungeon wins'}
          last={
            state.phase === 'won'
              ? 'The dungeon is empty.'
              : `The ${foe ? scoundrelName(foe) : 'dungeon'} strikes you down.`
          }
          hero={
            hero && (
              <Hero won={state.phase === 'won'}>
                <CardFace card={hero} game="scoundrel" className="shadow-lift" />
              </Hero>
            )
          }
          actions={
            <>
              <ToAllGames />
              <Button size="large" onClick={onRestart}>
                New run
              </Button>
            </>
          }
        >
          <p>
            Score <strong className="text-2xl">{state.score}</strong>
            {best !== null && best !== state.score && `, your best is ${best}`}
            {best !== null && best === state.score && ', your best so far'}
          </p>
        </Ending>
      ) : (
        <div inert={!dealt} className="contents">
          {/* A second tap on the button that started the game must not play a move. */}
          <Moves state={state} chosen={chosen} play={play} />
        </div>
      )}
    </GameFrame>
  )
}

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
            Health
            <Change value={state.health} good="up" className="-top-2.5 left-full ml-2" />
          </span>
          <span className="flex items-center gap-2">
            {dealt ? (
              <Pile game="scoundrel" empty={state.dungeon.length === 0} className="-my-1 h-7 w-5" />
            ) : (
              <span className="-my-1 h-7 w-5" />
            )}
            {state.dungeon.length} cards left in the dungeon
          </span>
        </div>
        <Meter
          label="Health"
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
    <div className="flex h-24 shrink-0 items-center gap-4 px-4 py-2">
      {weapon ? (
        <>
          <div className="flex h-full">
            <span className="h-full w-15" style={travels(weapon.card.id)}>
              <CardFace card={weapon.card} game="scoundrel" />
            </span>
            {weapon.slain.slice(-3).map((card) => (
              <span key={card.id} className="-ml-6 h-full w-15" style={travels(card.id)}>
                <CardFace card={card} game="scoundrel" />
              </span>
            ))}
          </div>
          <p className="text-lg leading-tight">
            <strong className="block">
              {capital(scoundrelName(weapon.card))} {weapon.card.rank}
            </strong>
            <span key={last?.id} className={cn('inline-block', last && 'animate-pop')}>
              {last ? `Hits only below ${strengthOf(last)}` : 'Fresh, hits everything'}
            </span>
          </p>
        </>
      ) : (
        <p className="text-lg text-paper-dim">No weapon yet. Diamonds are weapons.</p>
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
            : `Choose a card to face. ${left} to go in this room.`
        }
      >
        <Button variant="quiet" disabled={!!blocked} onClick={() => play({ type: 'avoid' })}>
          Avoid this room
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
            weapon
              ? `Replaces your ${scoundrelName(weapon.card)} ${weapon.card.rank}.`
              : `Takes ${chosen.rank} off every hit.`
          }
        >
          <Button onClick={() => take()}>
            Take the {scoundrelName(chosen)} {chosen.rank}
          </Button>
        </ActionPanel>
      )
    }
    case 'potion': {
      const gain = Math.min(chosen.rank, MAX_HEALTH - state.health)
      return (
        <ActionPanel
          hint={
            state.potionUsed
              ? 'Only one potion heals per room. This one is wasted.'
              : gain < chosen.rank
                ? `Your health stops at ${MAX_HEALTH}.`
                : 'One potion per room.'
          }
        >
          <Button onClick={() => take()}>
            {state.potionUsed ? 'Throw it away' : `Drink, gain ${gain} health`}
          </Button>
        </ActionPanel>
      )
    }
    case 'monster': {
      const blocked = weaponBlocked(state, chosen)
      const armed = damageWithWeapon(state, chosen)
      const bare = strengthOf(chosen)
      return (
        <ActionPanel hint={blocked ?? `${capital(scoundrelName(chosen))} with strength ${bare}.`}>
          <Button
            variant={bare >= state.health ? 'danger' : blocked ? 'primary' : 'quiet'}
            onClick={() => take(true)}
          >
            <Outcome how="Bare hands" loss={bare} health={state.health} />
          </Button>
          {!blocked && (
            <Button variant={armed >= state.health ? 'danger' : 'primary'} onClick={() => take()}>
              <Outcome how="Use weapon" loss={armed} health={state.health} />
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
        {loss >= health ? 'You die' : loss === 0 ? 'No damage' : `Lose ${loss} health`}
      </span>
    </span>
  )
}
