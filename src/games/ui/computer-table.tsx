import { useEffect, useRef } from 'react'

import type { Level } from '#/bots/think'
import type { Answer, Question } from '#/bots/worker'
import { ToAllGames } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { isSolo, type TableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import { beatLength } from '#/lib/beat'
import { saveComputer, type ComputerSave } from '#/lib/computer-save'
import { changeWaits } from '#/lib/motion'
import { recordResult } from '#/lib/profile'

import { useLocalTable } from './local-table'
import { TableBoard } from './table-board'

const NAMES = ['Mia', 'Ben', 'Kim']

/** Asks the computer for a move. It thinks in a worker that lives as long as the table. */
function useComputer() {
  const worker = useRef<Worker | null>(null)
  const asked = useRef(0)
  useEffect(() => {
    const own = new Worker(new URL('../../bots/worker.ts', import.meta.url), { type: 'module' })
    worker.current = own
    return () => {
      own.terminate()
      worker.current = null
    }
  }, [])
  return (
    question: Omit<Question, 'id'>,
    onAnswer: (action: object | null) => void,
  ): (() => void) => {
    const own = worker.current
    const id = (asked.current += 1)
    const listen = ({ data }: MessageEvent<Answer>) => {
      if (data.id === id) onAnswer(data.action)
    }
    own?.addEventListener('message', listen)
    // A worker has no origin.
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    own?.postMessage({ ...question, id })
    return () => own?.removeEventListener('message', listen)
  }
}

/** One game with computer players at the other seats. */
export function ComputerTable({
  game,
  save,
  onLeave,
  onAgain,
}: {
  game: TableGame
  save: ComputerSave & { state: object }
  /** Back to the choice of table. */
  onLeave: () => void
  onAgain: () => void
}) {
  const { me, players, level } = save
  const others = NAMES.values()
  const names = Array.from({ length: players }, (_, seat) =>
    seat === me ? 'You' : (others.next().value ?? 'Someone'),
  )
  const { state, turn, play, board } = useLocalTable(game, save.state, me, names)
  const ask = useComputer()
  const over = turn === null

  function move(action: object) {
    play(action, (next) => {
      const ended = TABLES[game].turnOf(next) === null
      saveComputer(game, { ...save, state: ended ? null : next })
      // The records of the other games belong to the game for one.
      if (ended && !isSolo(game)) recordResult(game, TABLES[game].hasWon(next, me), null)
    })
  }

  // The newest functions for a timer that was set in an earlier drawing.
  const latest = useRef({ ask, move })
  useEffect(() => {
    latest.current = { ask, move }
  })
  useEffect(() => {
    if (turn === null || turn === me) return
    const start = performance.now()
    let timer: ReturnType<typeof setTimeout> | undefined
    const cancel = latest.current.ask({ game, state, level: levelOf(game, level) }, (action) => {
      // Fast answers wait, so everybody can follow what happens.
      const pause = 350 + beatLength() * 1.5 - (performance.now() - start)
      const act = () => {
        if (changeWaits()) timer = setTimeout(act, 60)
        else if (action) latest.current.move(action)
      }
      timer = setTimeout(act, Math.max(0, pause))
    })
    return () => {
      cancel()
      clearTimeout(timer)
    }
  }, [game, level, me, state, turn])

  return (
    <GameFrame
      game={game}
      menu={
        !over && (
          <ConfirmButton
            label="End this game"
            title="End the game?"
            description="This game is lost and does not count for your record."
            confirm="End it"
            onConfirm={onLeave}
          />
        )
      }
    >
      <TableBoard
        {...board}
        onAction={(action) => {
          if (!changeWaits() && turn === me && typeof action === 'object' && action) move(action)
        }}
        actions={
          <>
            <ToAllGames />
            <Button size="large" onClick={onAgain}>
              Play again
            </Button>
          </>
        }
      />
    </GameFrame>
  )
}

/** A companion always does its best. */
const levelOf = (game: TableGame, level: Level): Level => (game === 'regicide' ? 'strong' : level)
