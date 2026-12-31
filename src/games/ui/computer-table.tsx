import { useEffect, useRef, useState } from 'react'

import { choosingNext, heedSignal, withSignals } from '#/bots/signals'
import { think, type Level } from '#/bots/think'
import { PATIENCE, type Answer, type Question } from '#/bots/worker-protocol'
import { ToAllGames } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { isSolo, type TableGame } from '#/games/catalog'
import { greetings, patience, SIGNALS } from '#/games/chatter'
import { TABLES } from '#/games/tables'
import { beatLength } from '#/lib/beat'
import { saveComputer, type ComputerSave } from '#/lib/computer-save'
import { t } from '#/lib/language'
import { changeWaits } from '#/lib/motion'
import { recordResult } from '#/lib/profile'

import { useLocalTable } from './local-table'
import { Speeches, useSpeech, type Said } from './speech'
import { TableBoard } from './table-board'
import { you } from './table-parts'

const NAMES = ['Mia', 'Ben', 'Kim']
/** Time to say whether you would like to go next, before a computer chooses. */
const TIME_TO_SIGNAL = 6000
/** After this long somebody says that there is no hurry. */
const LONG_THOUGHT = 40_000

/**
 * Asks the computer for a move. It thinks in a worker that lives as long as the table. When the
 * worker cannot be loaded, such as without a network, the page thinks by itself.
 */
function useComputer() {
  const worker = useRef<Worker | null>(null)
  const asked = useRef(0)
  useEffect(() => {
    const own = new Worker(new URL('../../bots/worker.ts', import.meta.url), { type: 'module' })
    worker.current = own
    own.addEventListener('error', () => {
      worker.current = null
    })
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
    const alone = () => {
      const { game, state, seat, level } = question
      onAnswer(think(game, state, level, { seat, until: performance.now() + PATIENCE }))
    }
    if (!own) {
      const timer = setTimeout(alone)
      return () => clearTimeout(timer)
    }
    const id = (asked.current += 1)
    const listen = ({ data }: MessageEvent<Answer>) => {
      if (data.id === id) onAnswer(data.action)
    }
    own.addEventListener('message', listen)
    own.addEventListener('error', alone)
    // A worker has no origin.
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    own.postMessage({ ...question, id })
    return () => {
      own.removeEventListener('message', listen)
      own.removeEventListener('error', alone)
    }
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
    seat === me ? you() : (others.next().value ?? t('Someone', 'Jemand')),
  )
  const { state, play, set, board } = useLocalTable(game, save.state, me, names, (next) =>
    withSignals(game, next, me),
  )
  // With two games at once, only those at your own table can be seen talking.
  const neighbourIn = (now: object) =>
    names.findIndex((_, seat) => seat !== me && TABLES[game].sharesTable(now, me, seat))
  const [hello] = useState(() => greeting(game, neighbourIn(save.state)))
  const { said, speak, hear, hush } = useSpeech(hello)
  const ask = useComputer()
  const over = TABLES[game].isDone(state, me)
  // Where two games run at once, the one beside me goes on during my turn. My own comes first.
  const waiting = over ? [] : TABLES[game].turnsOf(state).filter((seat) => seat !== me)
  const mover = waiting.find((seat) => TABLES[game].sharesTable(state, me, seat)) ?? waiting[0]

  function move(action: object, seat: number) {
    play(
      action,
      (next) => {
        const ended = TABLES[game].isDone(next, me)
        saveComputer(game, { ...save, state: ended ? null : next })
        // The records of the other games belong to the game for one.
        if (ended && !isSolo(game)) recordResult(game, TABLES[game].hasWon(next, me), null)
        if (ended) return hush()
        const signals = choosingNext(game, next)
        const answers = (signals?.turn === me ? signals.signals : []).flatMap((signal, from) =>
          signal ? [{ seat: from, text: SIGNALS()[signal] }] : [],
        )
        if (answers.length > 0) speak(answers)
        else
          hear(TABLES[game].talk(TABLES[game].viewFor(state, me), TABLES[game].viewFor(next, me)))
      },
      seat,
    )
  }

  // The newest functions for a timer that was set in an earlier drawing.
  const latest = useRef({ ask, move, hear, neighbourIn })
  useEffect(() => {
    latest.current = { ask, move, hear, neighbourIn }
  })
  useEffect(() => {
    if (mover === undefined) return
    // Nobody watches a game beside this one, so it is quick and never holds up the worker.
    const beside = !TABLES[game].sharesTable(state, me, mover)
    const start = performance.now()
    let timer: ReturnType<typeof setTimeout> | undefined
    const cancel = latest.current.ask(
      {
        game,
        state,
        seat: mover,
        level: beside && game === 'duel52' ? 'easy' : levelOf(game, level),
      },
      (action) => {
        // Fast answers wait, so everybody can follow what happens.
        const pause = (beside ? 120 : 350 + beatLength() * 1.5) - (performance.now() - start)
        const choice = choosingNext(game, state)
        const heeded = choice ? heedSignal(choice, action, me) : action
        const act = () => {
          if (changeWaits()) timer = setTimeout(act, 60)
          else if (heeded) latest.current.move(heeded, mover)
        }
        timer = setTimeout(act, Math.max(choice?.signals[me] === null ? TIME_TO_SIGNAL : 0, pause))
      },
    )
    return () => {
      cancel()
      clearTimeout(timer)
    }
  }, [game, level, me, mover, state])
  useEffect(() => {
    if (over || mover !== undefined || !state) return
    const timer = setTimeout(
      () =>
        latest.current.hear([
          { seat: latest.current.neighbourIn(state), weight: 2, lines: patience() },
        ]),
      LONG_THOUGHT,
    )
    return () => clearTimeout(timer)
  }, [mover, over, state])

  return (
    <GameFrame
      game={game}
      menu={
        !over && (
          <ConfirmButton
            label={t('End this game', 'Dieses Spiel beenden')}
            title={t('End the game?', 'Spiel beenden?')}
            description={t(
              'This game is lost and does not count for your record.',
              'Dieses Spiel ist verloren und zählt nicht für deine Rekorde.',
            )}
            confirm={t('End it', 'Beenden')}
            onConfirm={onLeave}
          />
        )
      }
    >
      <TableBoard
        {...board}
        alone
        onSignal={(signal) => {
          const table = choosingNext(game, state)
          if (table)
            set({ ...table, signals: table.signals.map((old, i) => (i === me ? signal : old)) })
        }}
        onAction={(action) => {
          // The next hand can start before the others are ready, so the rules decide whose turn it is.
          if (!changeWaits() && typeof action === 'object' && action) move(action, me)
        }}
        actions={
          <>
            <ToAllGames />
            <Button size="large" onClick={onAgain}>
              {t('Play again', 'Noch einmal')}
            </Button>
          </>
        }
      />
      <Speeches said={said} names={names} />
    </GameFrame>
  )
}

/** Now and then somebody says hello. */
function greeting(game: TableGame, seat: number): Said[] {
  const lines = greetings(game)
  const text = lines[Math.floor(Math.random() * lines.length * 1.6)]
  return text ? [{ seat, text }] : []
}

/** A companion always does its best. */
const levelOf = (game: TableGame, level: Level): Level => (game === 'regicide' ? 'strong' : level)
