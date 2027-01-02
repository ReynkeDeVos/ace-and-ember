import { createFileRoute, Link, notFound, useNavigate } from '@tanstack/react-router'
import { GraduationCap } from 'lucide-react'
import { useState } from 'react'

import { GameFrame } from '#/components/game-frame'
import { PaperEdge } from '#/components/paper-edge'
import { PasswordGate } from '#/components/password-gate'
import { Button, buttonVariants } from '#/components/ui/button'
import { newSeed } from '#/games/cards'
import { GAME_INFO, isTableGame, isTeam, type TableGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import { ComputerTable } from '#/games/ui/computer-table'
import { loadLook } from '#/games/ui/looks'
import { Choice, ComputerLevel, TableSetup } from '#/games/ui/table-setup'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { loadComputer, saveComputer, type ComputerSave } from '#/lib/phone-save'
import { profileReady } from '#/lib/profile'

// The computer thinks on the phone, so only the phone can draw the table.
export const Route = createFileRoute('/computer/$game')({
  ssr: false,
  // The lesson about the Nemesis ends at its table.
  validateSearch: (search): { rival?: 'nemesis' } =>
    search['rival'] === 'nemesis' ? { rival: 'nemesis' } : {},
  loader: async ({ params: { game } }) => {
    if (!isTableGame(game)) throw notFound()
    await Promise.all([profileReady(), loadLook(game)])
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
  return (
    <PasswordGate game={game}>
      <ComputerGame key={game} game={game} />
    </PasswordGate>
  )
}

function ComputerGame({ game }: { game: TableGame }) {
  const { rival } = Route.useSearch()
  const [save, setSave] = useState<ComputerSave>(() => {
    const last = loadComputer(game) ?? {
      level: 'easy',
      players: 2,
      options: { ...TABLES[game].options(null) },
      me: 0,
      state: null,
    }
    // A running game goes on, whoever it is against.
    return game === 'duels' && rival && !last.state
      ? { ...last, options: { ...last.options, rival } }
      : last
  })
  /** Another number for every game, so each one starts clean. */
  const [round, setRound] = useState(0)

  function change(next: ComputerSave) {
    if (changeWaits()) return
    saveComputer(game, next)
    withCardMotion(
      () => {
        setSave(next)
        setRound(round + 1)
      },
      { deals: next.state !== null },
    )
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
  const together = isTeam(game)
  const automaton = save.options['rival'] === 'nemesis'
  return (
    <GameFrame game={game} scrolls>
      <main className="mt-auto">
        <div className="px-5 pb-4 short:pb-2">
          {/* Both texts share one place, so nothing moves when the other one is chosen. */}
          <div className="grid *:[grid-area:1/1]">
            {(game === 'duels' ? [false, true] : [false]).map((fixed) => (
              <div key={String(fixed)} className={fixed === automaton ? undefined : 'invisible'}>
                <h2 className="text-5xl short:text-4xl">
                  {fixed
                    ? t('Against the Nemesis', 'Gegen die Nemesis')
                    : together
                      ? t('With the computer', 'Mit dem Computer')
                      : t('Against the computer', 'Gegen den Computer')}
                </h2>
                <p className="mt-2 text-lg leading-tight text-pretty short:mt-1 short:text-base">
                  {fixed
                    ? t(
                        'An automaton from the rulebook. It doesn’t think, it always follows the same fixed steps.',
                        'Ein Automat aus der Spielregel. Er überlegt nicht, sondern folgt immer denselben festen Schritten.',
                      )
                    : t(
                        'The computer thinks about every move itself. It only sees what a person in its seat would see.',
                        'Der Computer überlegt jeden Zug selbst. Er sieht nur, was auch ein Mensch an seinem Platz sähe.',
                      )}
                </p>
              </div>
            ))}
          </div>
        </div>
        <PaperEdge className="text-panel" />
        <div className="grid gap-4 bg-panel px-5 pt-3 pb-safe short:gap-3">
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
              label={t('Computer players', 'Computer am Tisch')}
              value={save.players}
              values={seats.map((count) => [count, String(count - 1), ''])}
              onChoose={(players) => onChange({ ...save, players })}
            />
          )}
          {!together && (
            <ComputerLevel
              level={automaton ? null : save.level}
              when={
                game === 'duels' ? t('not for the Nemesis', 'nicht bei der Nemesis') : undefined
              }
              onChoose={(level) => onChange({ ...save, level })}
            />
          )}
          {game === 'duels' && (
            <Link
              to="/learn/$game"
              params={{ game }}
              search={{ topic: 'nemesis' }}
              className={buttonVariants({ variant: 'quiet' })}
            >
              <GraduationCap />
              {t('How the Nemesis works', 'So funktioniert die Nemesis')}
            </Link>
          )}
          <Button size="large" onClick={onStart}>
            {t('Deal the cards', 'Karten austeilen')}
          </Button>
        </div>
      </main>
    </GameFrame>
  )
}
