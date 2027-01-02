import { useEffect, useRef, useState } from 'react'

import { levelOf, NAMES, nextComputer, tableTalk, timeToChoose } from '#/bots/company'
import { pick } from '#/bots/search'
import { choosingNext, heedSignals, withSignals } from '#/bots/signals'
import { think } from '#/bots/think'
import { PATIENCE, type Answer, type Question } from '#/bots/worker-protocol'
import { ToAllGames } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { isSolo, type TableGame } from '#/games/catalog'
import { greetings, patience, SIGNALS } from '#/games/chatter'
import { shownOf, timeToFollow, timeToShow } from '#/games/follow'
import type { Said } from '#/games/table-protocol'
import { isAcross, TABLES } from '#/games/tables'
import { t } from '#/lib/language'
import { changeWaits, isDealing, withCardMotion } from '#/lib/motion'
import { saveComputer, type ComputerSave } from '#/lib/phone-save'
import { recordResult } from '#/lib/profile'

import { useLocalTable } from './local-table'
import { Speeches, useSpeech } from './speech'
import type { Spot } from './spotlight'
import { TableBoard } from './table-board'
import { you } from './table-parts'

/** The first computer looks at its cards. */
const FIRST_LOOK = 1000
/** During my turn a game beside mine goes on at about this pace, so it lasts as long as mine. */
const BESIDE_ME = 3000
/** Even when it is late, it leaves me a moment to see what I did. */
const BESIDE_LEAST = 600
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
  const isComputer = (seat: number) => seat !== me
  /** The Nemesis follows fixed rules. It is nobody, so it has no name of a person and does not talk. */
  const automaton = save.options['rival'] === 'nemesis'
  const others = NAMES.values()
  const names = Array.from({ length: players }, (_, seat) =>
    seat === me ? you() : automaton ? 'Nemesis' : (others.next().value ?? t('Someone', 'Jemand')),
  )
  const { state, play, set, board } = useLocalTable(game, save.state, me, names, (next) =>
    withSignals(game, next, isComputer),
  )
  // With two games at once, somebody at your own greets you and waits for you.
  const neighbourIn = (now: object) =>
    names.findIndex((_, seat) => seat !== me && TABLES[game].sharesTable(now, me, seat))
  const [hello] = useState(() => (automaton ? [] : greeting(game, neighbourIn(save.state))))
  const { said, speak, hear, hush } = useSpeech(hello)
  const ask = useComputer()
  /** The cards of a computer before its move takes effect. They belong to one state of the table. */
  const [spot, setSpot] = useState<(Spot & { state: object; go: () => void }) | null>(null)
  /** How long the last move has to be looked at. */
  const follow = useRef(FIRST_LOOK)
  /** When the game beside mine last moved. My own moves do not start its time again. */
  const aside = useRef(0)
  const over = TABLES[game].isDone(state, me)
  // Where two games run at once, the one beside me goes on during my turn.
  const { seat: mover, beside = false } =
    (over ? null : nextComputer(game, state, players, isComputer)) ?? {}
  const myTurn = TABLES[game].turnsOf(state).includes(me)

  function move(action: object, seat: number) {
    play(
      action,
      (next) => {
        const ended = TABLES[game].isDone(next, me)
        // A move at the table beside this one needs no look.
        const views = [TABLES[game].viewFor(state, me), TABLES[game].viewFor(next, me)] as const
        if (!isAcross(...views)) follow.current = timeToFollow(game, ...views)
        saveComputer(game, { ...save, state: ended ? null : next })
        // The records of the other games belong to the game for one.
        if (ended && !isSolo(game)) recordResult(game, TABLES[game].hasWon(next, me), null)
        if (ended) return hush()
        const signals = choosingNext(game, next)
        const answers = (signals?.signals ?? []).flatMap((signal, from) =>
          signal ? [{ seat: from, text: pick(SIGNALS()[signal], Math.random) }] : [],
        )
        if (answers.length > 0) void speak(answers)
        else hear(tableTalk(game, [state, next], seat, players, isComputer))
      },
      seat,
    )
  }

  /** Shows the cards of a computer, or plays at once when there is nothing to show. Returns the wait. */
  function present(action: object, seat: number, go: () => void): number {
    const rules = TABLES[game]
    const result = rules.play(state, seat, action)
    if (!result.ok || document.visibilityState === 'hidden') return 0
    // Whoever has nothing to add says so at once, like in the move itself.
    const next = withSignals(game, result.state, isComputer)
    const [before, after] = [rules.viewFor(state, me), rules.viewFor(next, me)]
    const shown = shownOf(game, before, after)
    if (!shown) return 0
    withCardMotion(() => setSpot({ state, shown, before, after, go }))
    return timeToShow(shown)
  }

  // The newest functions for a timer that was set in an earlier drawing.
  const latest = useRef({ ask, move, hear, neighbourIn, present })
  useEffect(() => {
    latest.current = { ask, move, hear, neighbourIn, present }
  })
  useEffect(() => {
    if (mover === undefined) return
    const choice = timeToChoose(game, state, players, (seat) => seat !== me) ?? 0
    // Whoever is asked something after a Jester has all the time they want. The answer changes the table.
    if (choice === Infinity) return
    const start = performance.now()
    let timer: ReturnType<typeof setTimeout> | undefined
    const cancel = latest.current.ask(
      {
        game,
        state,
        seat: mover,
        level: levelOf(game, level, beside),
      },
      (action) => {
        // Fast answers wait, so everybody can follow what happens. A game beside this one goes along
        // with it, and only hurries when I have to wait for it.
        const late = Math.max(BESIDE_LEAST, aside.current + BESIDE_ME - start)
        const rest = !beside ? follow.current : myTurn ? late : 120
        const pause = Math.max(choice, rest) - (performance.now() - start)
        const heeded = heedSignals(game, state, action, (seat) => seat !== me)
        let dealing = false
        const act = () => {
          if (changeWaits() || isDealing()) {
            dealing ||= isDealing()
            timer = setTimeout(act, 60)
          } else if (dealing) {
            // A short look at the new cards.
            dealing = false
            timer = setTimeout(act, 500)
          } else if (heeded) {
            let gone = false
            const go = () => {
              if (gone) return
              gone = true
              clearTimeout(timer)
              if (beside) aside.current = performance.now()
              latest.current.move(heeded, mover)
            }
            const wait = latest.current.present(heeded, mover, go)
            if (wait > 0) timer = setTimeout(go, wait)
            else go()
          }
        }
        timer = setTimeout(act, pause)
      },
    )
    return () => {
      cancel()
      clearTimeout(timer)
    }
  }, [beside, game, level, me, mover, myTurn, players, state])
  useEffect(() => {
    if (over || automaton || mover !== undefined || !state) return
    const timer = setTimeout(
      () =>
        latest.current.hear([
          { seat: latest.current.neighbourIn(state), weight: 2, lines: patience() },
        ]),
      LONG_THOUGHT,
    )
    return () => clearTimeout(timer)
  }, [automaton, mover, over, state])

  return (
    <GameFrame
      game={game}
      menu={
        !over && (
          <ConfirmButton
            label={t('End this game', 'Dieses Spiel beenden')}
            title={t('End the game?', 'Spiel beenden?')}
            description={t(
              'You can’t resume this game. It won’t count toward your record.',
              'Du kannst dieses Spiel nicht fortsetzen. Es zählt nicht für deine Rekorde.',
            )}
            confirm={t('End game', 'Spiel beenden')}
            onConfirm={onLeave}
          />
        )
      }
    >
      <TableBoard
        {...board}
        alone
        spot={spot?.state === state ? spot : null}
        onSkip={() => spot?.go()}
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
