import { useState, type ReactNode } from 'react'

import { Ending, ToAllGames } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import type { MoveResult } from '#/games/cards'
import type { SoloGame } from '#/games/catalog'
import type { Cue } from '#/games/cues'
import { useCoach, useCoachMoves } from '#/lib/coach'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion, type Beat } from '#/lib/motion'
import { recordResult, saveGame, useSavedGame, type Saves } from '#/lib/profile'
import { ReplayContext, useReplay, type Replay } from '#/lib/replay'
import { playCues } from '#/lib/sound'
import { useDeal } from '#/lib/use-deal'

type State<G extends SoloGame> = NonNullable<Saves[G]>

export interface SoloRules<S, A> {
  create: () => S
  play: (state: S, action: A) => MoveResult<S>
  /** Nobody has moved yet, so the cards are dealt in front of the player. */
  isFresh: (state: S) => boolean
  /** Null while the game runs. */
  endOf: (state: S) => { won: boolean; score: number | null } | null
  cues: (before: S, action: A, after: S) => Cue[]
  /** The move in a few words, for whoever looks at it again. */
  tell: (before: S, action: A, after: S) => string | null
}

/** Everything a game for one player shares: saving, dealing, sounds, motion and the record. */
export function useSolo<G extends SoloGame, A extends object>(
  game: G,
  rules: SoloRules<State<G>, A>,
) {
  const coach = useCoach()
  const [state, setState] = useSavedGame(game, rules.create)
  const [last, setLast] = useState<{ before: State<G>; action: A; times: number } | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const dealt = useDeal(rules.isFresh(state))
  const end = rules.endOf(state)
  const replay = useReplay(state, (before) =>
    before && last ? rules.tell(last.before, last.action, state) : null,
  )

  /** Plays a move and tells whether the rules allowed it. */
  function act(action: A, beat?: Beat): boolean {
    if (changeWaits() || end || (coach && !coach.allows(action))) return false
    const result = rules.play(state, action)
    if (!result.ok) {
      setRefusal(result.reason)
      return false
    }
    const next = coach ? coach.stack(result.state) : result.state
    const ended = rules.endOf(next)
    playCues(rules.cues(state, action, next))
    if (!coach) {
      saveGame(game, ended ? null : next)
      if (ended) recordResult(game, ended.won, ended.score)
    }
    withCardMotion(
      () => {
        coach?.played()
        setState(next)
        setRefusal(null)
        setLast({ before: state, action, times: (last?.times ?? 0) + 1 })
      },
      { beat },
    )
    return true
  }
  useCoachMoves((action) => {
    // The coach only plays moves of this game.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    act(action as A)
  })
  return { state: replay.shown, final: state, last, dealt, end, refusal, act, replay }
}

/** The table of a game for one, with the way to start over in its menu. */
export function SoloFrame({
  game,
  /** What one game is called, such as a run or a dig. */
  what,
  over,
  replay,
  onRestart,
  children,
}: {
  game: SoloGame
  what: string
  over: boolean
  replay: Replay<unknown>
  onRestart: () => void
  children: ReactNode
}) {
  return (
    <GameFrame
      game={game}
      menu={
        !over && (
          <ConfirmButton
            label={t(`Start a new ${what}`, `Neues Spiel beginnen`)}
            title={t(`Start a new ${what}?`, `Neu beginnen?`)}
            description={t(
              `Your current ${what} will be erased and won’t count toward your record.`,
              `Dein aktuelles Spiel wird gelöscht und zählt nicht für deine Rekorde.`,
            )}
            confirm={t('Start over', 'Neu beginnen')}
            onConfirm={onRestart}
          />
        )
      }
    >
      <ReplayContext value={{ ...replay, game, counts: true }}>{children}</ReplayContext>
    </GameFrame>
  )
}

export function SoloEnding({
  what,
  onRestart,
  ...ending
}: Omit<Parameters<typeof Ending>[0], 'actions'> & { what: string; onRestart: () => void }) {
  return (
    <Ending
      {...ending}
      actions={
        <>
          <ToAllGames />
          <Button size="large" onClick={onRestart}>
            {t(<>New {what}</>, <>Neues Spiel</>)}
          </Button>
        </>
      }
    />
  )
}
