import { createFileRoute, notFound, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { GameFrame } from '#/components/game-frame'
import { PaperEdge } from '#/components/paper-edge'
import { Button } from '#/components/ui/button'
import { newSeed } from '#/games/cards'
import { GAME_INFO, isTableGame, type TableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import { ComputerTable } from '#/games/ui/computer-table'
import { Choice, TableSetup } from '#/games/ui/table-setup'
import { loadComputer, saveComputer, type ComputerSave } from '#/lib/computer-save'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { profileReady } from '#/lib/profile'

// The computer thinks on the phone, so only the phone can draw the table.
export const Route = createFileRoute('/computer/$game')({
  ssr: false,
  loader: async ({ params: { game } }) => {
    if (!isTableGame(game)) throw notFound()
    await profileReady()
    return { game }
  },
  head: ({ params: { game } }) => ({
    meta: [
      {
        title: t(
          `${isTableGame(game) ? GAME_INFO[game].name : 'A game'} with the computer | Ace & Ember`,
          `${isTableGame(game) ? GAME_INFO[game].name : 'Ein Spiel'} mit dem Computer | Ace & Ember`,
        ),
      },
    ],
  }),
  component: Computer,
})

function Computer() {
  const { game } = Route.useLoaderData()
  return <ComputerGame key={game} game={game} />
}

function ComputerGame({ game }: { game: TableGame }) {
  const [save, setSave] = useState<ComputerSave>(
    () =>
      loadComputer(game) ?? {
        level: 'easy',
        players: 2,
        options: { ...TABLES[game].options(null) },
        me: 0,
        state: null,
      },
  )
  /** Another number for every game, so each one starts clean. */
  const [round, setRound] = useState(0)

  function change(next: ComputerSave) {
    if (changeWaits()) return
    saveComputer(game, next)
    withCardMotion(() => {
      setSave(next)
      setRound(round + 1)
    })
  }
  function start() {
    const { players, options } = save
    change({
      ...save,
      // Nobody always goes first.
      me: options['rival'] === 'nemesis' ? 0 : Math.floor(Math.random() * players),
      state: TABLES[game].create(newSeed(), players, options),
    })
  }

  const { state } = save
  if (state)
    return (
      <ComputerTable
        key={round}
        game={game}
        save={{ ...save, state }}
        onLeave={() => change({ ...save, state: null })}
        onAgain={start}
      />
    )
  return <Setup game={game} save={save} onChange={setSave} onStart={start} />
}

function Setup({
  game,
  save,
  onChange,
  onStart,
}: {
  game: TableGame
  save: ComputerSave
  onChange: (save: ComputerSave) => void
  onStart: () => void
}) {
  const navigate = useNavigate()
  const { seats } = TABLES[game]
  const together = game === 'regicide'
  return (
    <GameFrame game={game} scrolls>
      <main className="mt-auto">
        <div className="px-5 pb-5">
          <h2 className="text-5xl text-balance">
            {together
              ? t('Play with the computer', 'Mit dem Computer spielen')
              : t('Play against the computer', 'Gegen den Computer spielen')}
          </h2>
        </div>
        <PaperEdge className="text-panel" />
        <div className="grid gap-4 bg-panel px-5 pt-3 pb-safe">
          <TableSetup
            game={game}
            options={save.options}
            players={save.players}
            alone
            onChange={(next, options) => {
              if (next === game) onChange({ ...save, options })
              else void navigate({ to: '/computer/$game', params: { game: next }, replace: true })
            }}
          />
          {seats.length > 1 && (
            <Choice
              label={t('Computer players', 'Computerspieler')}
              value={save.players}
              values={seats.map((count) => [count, String(count - 1), ''])}
              onChoose={(players) => onChange({ ...save, players })}
            />
          )}
          {!together && save.options['rival'] !== 'nemesis' && (
            <Choice
              label={t('Strength', 'Stärke')}
              value={save.level}
              values={[
                ['easy', t('Easy', 'Leicht'), t('Makes mistakes.', 'Macht Fehler.')],
                ['strong', t('Strong', 'Stark'), t('Thinks ahead.', 'Denkt voraus.')],
              ]}
              onChoose={(level) => onChange({ ...save, level })}
            />
          )}
          <Button size="large" onClick={onStart}>
            {t('Deal the cards', 'Karten austeilen')}
          </Button>
        </div>
      </main>
    </GameFrame>
  )
}
