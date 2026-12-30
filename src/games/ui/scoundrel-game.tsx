import { cn } from 'cn'
import { useState } from 'react'

import { CardFace } from '#/components/card-face'
import { Change, HitFlash, useChange } from '#/components/change'
import { ActionPanel, ConfirmButton, GameFrame, Meter, ResultPanel } from '#/components/game-frame'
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
import { changeWaits, travels, withCardMotion, type Beat } from '#/lib/motion'
import { getProfile, recordResult, saveGame, useProfile } from '#/lib/profile'
import { playCues } from '#/lib/sound'

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function ScoundrelGame() {
  const [state, setState] = useState(
    () => getProfile().saves.scoundrel ?? createScoundrel(newSeed()),
  )
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [run, setRun] = useState(0)
  const best = useProfile()?.records.scoundrel.best ?? null
  const chosen = state.room.find((card) => card?.id === chosenId) ?? null
  const over = state.phase !== 'playing'

  function show(next: ScoundrelState, nextRun: number, beat?: Beat) {
    withCardMotion(() => {
      setState(next)
      setRun(nextRun)
      setChosenId(null)
    }, beat)
  }
  function play(action: ScoundrelAction) {
    if (changeWaits()) return
    const result = playScoundrel(state, action)
    if (!result.ok) return
    playCues(scoundrelCues(state, action, result.state))
    const ended = result.state.phase !== 'playing'
    saveGame('scoundrel', ended ? null : result.state)
    if (ended) recordResult('scoundrel', result.state.phase === 'won', result.state.score)
    show(result.state, run, action.type === 'avoid' ? 'avoid' : undefined)
  }
  function restart() {
    saveGame('scoundrel', null)
    show(createScoundrel(newSeed()), run + 1)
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
            onConfirm={restart}
          />
        )
      }
    >
      <Health key={run} state={state} chosen={chosen} />

      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3 px-4">
        {state.room.map((card, place) =>
          card ? (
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
                style={travels(card.id, kindOf(card), `at-${place}`)}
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
      </div>

      <WeaponRack state={state} />

      {over ? (
        <ResultPanel
          won={state.phase === 'won'}
          title={state.phase === 'won' ? 'You made it out' : 'The dungeon wins'}
          actions={<Button onClick={restart}>New run</Button>}
        >
          <p>
            Score <strong className="text-2xl">{state.score}</strong>
            {best !== null && best !== state.score && `, your best is ${best}`}
            {best !== null && best === state.score && ', your best so far'}
          </p>
        </ResultPanel>
      ) : (
        <Moves state={state} chosen={chosen} play={play} />
      )}
    </GameFrame>
  )
}

const expectedLoss = (state: ScoundrelState, monster: Card) =>
  weaponBlocked(state, monster) ? strengthOf(monster) : damageWithWeapon(state, monster)

function Health({ state, chosen }: { state: ScoundrelState; chosen: Card | null }) {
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
          <span>{state.dungeon.length} cards left in the dungeon</span>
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
