import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Bot, Share2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { NameField } from '#/components/name-field'
import { PaperEdge } from '#/components/paper-edge'
import { Button, buttonVariants } from '#/components/ui/button'
import { friendsFor, GAME_INFO, isTeam } from '#/games/catalog'
import { codeSchema, type TableState } from '#/games/table-protocol'
import { isOver, TABLES } from '#/games/tables'
import { Speeches, useSpeech } from '#/games/ui/speech'
import { TableBoard } from '#/games/ui/table-board'
import { ComputerLevel, Choice, TableSetup } from '#/games/ui/table-setup'
import { t } from '#/lib/language'
import { changeWaits } from '#/lib/motion'
import { profileReady, updateProfile, useProfile } from '#/lib/profile'
import { useTable, type TableConnection } from '#/lib/use-table'

export const Route = createFileRoute('/table/$code')({
  ssr: false,
  beforeLoad: profileReady,
  params: { parse: ({ code }) => ({ code: code.trim().toUpperCase() }) },
  head: ({ params }) => ({
    meta: [
      { title: t(`Table ${params.code} | Ace & Ember`, `Tisch ${params.code} | Ace & Ember`) },
    ],
  }),
  component: TablePage,
})

function TablePage() {
  const { code } = Route.useParams()
  const name = useProfile()?.name
  // A friend who opens the invitation link has no name yet.
  if (!codeSchema.safeParse(code).success)
    return (
      <NoTable
        title={t('No seat for you', 'Kein Platz für dich')}
        reason={t(
          'This is not a table code. Check the link.',
          'Das ist kein Tischcode. Prüfe den Link.',
        )}
      />
    )
  return name ? <Table key={code} code={code} name={name} /> : <Introduce />
}

function NoTable({ title, reason }: { title: string; reason: string }) {
  return (
    <GameFrame game="regicide" scrolls>
      <div className="mt-auto grid gap-5 px-5 pb-8">
        <h2 className="text-5xl">{title}</h2>
        <p className="text-xl">{reason}</p>
        <Link to="/together" className={buttonVariants({ variant: 'quiet' })}>
          {t('Choose another table', 'Anderen Tisch wählen')}
        </Link>
      </div>
    </GameFrame>
  )
}

function Introduce() {
  const [name, setName] = useState('')
  return (
    <GameFrame game="regicide" scrolls>
      <form
        className="mt-auto"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim()) updateProfile({ name: name.trim() })
        }}
      >
        <h2 className="px-5 pb-5 text-5xl">{t('Take a seat', 'Nimm Platz')}</h2>
        <PaperEdge className="text-panel" />
        <div className="grid gap-5 bg-panel px-5 pt-3 pb-safe">
          <NameField value={name} onChange={setName} />
          <Button type="submit" size="large" disabled={!name.trim()}>
            {t('Join the table', 'An den Tisch')}
          </Button>
        </div>
      </form>
    </GameFrame>
  )
}

function Table({ code, name }: { code: string; name: string }) {
  const { state, spot, onSkip, online, said, refusal, closed, send } = useTable(code, name)

  if (closed) return <NoTable title={t('No seat for you', 'Kein Platz für dich')} reason={closed} />
  if (!state)
    return (
      <NoTable
        title={t('Finding your seat', 'Dein Platz wird gesucht')}
        reason={t(`Connecting to table ${code}.`, `Verbindung zu Tisch ${code} wird aufgebaut.`)}
      />
    )
  if (!state.game)
    return <Lobby code={code} state={state} online={online} refusal={refusal} send={send} />
  return (
    <Playing
      state={state}
      spot={spot}
      onSkip={onSkip}
      online={online}
      said={said}
      refusal={refusal}
      send={send}
    />
  )
}

/** Every game says in its view whether it is over. */

function Playing({
  state,
  spot,
  onSkip,
  online,
  said: words,
  refusal,
  send,
}: LobbyProps & Pick<TableConnection, 'said' | 'spot' | 'onSkip'>) {
  const { game, gameId, moves, seats, rev } = state
  const over = isOver(game)
  // "Play again" deals a new game on the same table. Its numbers did not change, they start over.
  const [round, setRound] = useState({ over, count: 0 })
  if (round.over !== over) setRound({ over, count: round.count + (over ? 0 : 1) })

  const { said, speak, hush } = useSpeech()
  const latest = useRef(hush)
  const heard = useRef<typeof words>(null)
  useEffect(() => {
    if (words && words !== heard.current) void speak(words)
    heard.current = words
    latest.current = hush
  })
  // The seats turn before the next game, so no bubble may stay.
  useEffect(() => {
    if (over) latest.current()
  }, [over])

  const notice = online
    ? refusal
    : t('Connection lost. Trying to get you back.', 'Verbindung verloren. Wir holen dich zurück.')
  const onAction = (action: unknown) => {
    // The second tap on "Start" must not play a card that is still in the deck.
    if (!changeWaits()) send({ type: 'move', rev, action })
  }
  const actions = (
    <>
      <Button variant="quiet" onClick={() => send({ type: 'finish', after: true })}>
        {t('To the lobby', 'Zur Lobby')}
      </Button>
      <Button onClick={() => send({ type: 'start' })}>{t('Play again', 'Noch einmal')}</Button>
    </>
  )
  return (
    <GameFrame
      game={gameId}
      menu={
        !over && (
          <ConfirmButton
            label={t('End this game for everyone', 'Spiel für alle beenden')}
            title={t('End the game?', 'Spiel beenden?')}
            description={t(
              'All players return to the lobby and this game is lost.',
              'Alle kehren in die Lobby zurück, und dieses Spiel ist verloren.',
            )}
            confirm={t('End it', 'Beenden')}
            onConfirm={() => send({ type: 'finish', after: false })}
          />
        )
      }
    >
      <TableBoard
        key={round.count}
        game={gameId}
        view={game}
        moves={moves}
        seats={seats}
        notice={notice}
        spot={spot}
        onSkip={onSkip}
        onAction={onAction}
        onSignal={(signal) => send({ type: 'signal', signal })}
        actions={actions}
      />
      {!over && <Speeches said={said} names={seats.map((seat) => seat.name)} />}
    </GameFrame>
  )
}

interface LobbyProps {
  state: TableState
  online: boolean
  refusal: string | null
  send: ReturnType<typeof useTable>['send']
}

function Lobby({
  code,
  state: { seats, me, gameId, options, level },
  online,
  refusal,
  send,
}: LobbyProps & { code: string }) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const present = seats.filter((seat) => seat.online).length
  const sizes = TABLES[gameId].seats
  const fits = sizes.includes(present)
  const computers = seats.filter((seat) => seat.computer).length
  const room = Math.max(...sizes) - (seats.length - computers)

  async function invite() {
    const url = location.href
    try {
      if (navigator.share)
        await navigator.share({
          title: t(
            `${GAME_INFO[gameId].name} at Ace & Ember`,
            `${GAME_INFO[gameId].name} bei Ace & Ember`,
          ),
          url,
        })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch {
      // The player closed the share sheet. The code above still works.
    }
  }

  return (
    <GameFrame
      game={gameId}
      scrolls
      menu={
        <Button
          variant="quiet"
          onClick={() => {
            send({ type: 'leave' })
            void navigate({ to: '/together', search: { game: gameId } })
          }}
        >
          {t('Leave the table', 'Tisch verlassen')}
        </Button>
      }
    >
      <main className="mt-auto">
        <div className="px-5 pb-5">
          <p className="text-lg">{t('Table code', 'Tischcode')}</p>
          <h2 className="font-display text-7xl tracking-wider">{code}</h2>
        </div>
        <PaperEdge className="text-panel" />
        <div className="grid gap-4 bg-panel px-5 pt-3 pb-safe">
          <ul className="grid gap-2">
            {Array.from({ length: Math.max(...sizes, seats.length) }, (_, i) => {
              const seat = seats[i]
              return (
                <li
                  key={i}
                  className={
                    seat
                      ? 'flex min-h-12 items-center justify-between rounded-md bg-mid px-4 text-xl font-bold'
                      : 'flex min-h-12 items-center rounded-md bg-black/25 px-4 text-lg text-paper-dim'
                  }
                >
                  {seat ? (
                    <>
                      <span className="truncate">{seat.name}</span>
                      <span className="flex items-center gap-1.5 text-base font-medium">
                        {seat.computer && <Bot className="size-5" />}
                        {i === me
                          ? t('You', 'Du')
                          : seat.computer
                            ? 'Computer'
                            : seat.online
                              ? t('Ready', 'Bereit')
                              : 'Offline'}
                      </span>
                    </>
                  ) : (
                    t('Free seat', 'Freier Platz')
                  )}
                </li>
              )
            })}
          </ul>
          <TableSetup
            game={gameId}
            options={options}
            players={present}
            onChange={(game, next) => send({ type: 'setup', game, options: next })}
          />
          {room > 0 && (
            <Choice
              label={t('Computer players', 'Computerspieler')}
              value={computers}
              values={Array.from({ length: room + 1 }, (_, count) => [count, String(count), ''])}
              onChoose={(count) => send({ type: 'computers', count, level })}
            />
          )}
          {computers > 0 && !isTeam(gameId) && (
            <ComputerLevel
              level={level}
              onChoose={(next) => send({ type: 'computers', count: computers, level: next })}
            />
          )}
          <p aria-live="polite" className="min-h-6 text-center text-lg font-bold">
            {!online
              ? t(
                  'Connection lost. Trying to get you back.',
                  'Verbindung verloren. Wir holen dich zurück.',
                )
              : (refusal ??
                (fits
                  ? t('Any player can start the game.', 'Jeder am Tisch kann das Spiel starten.')
                  : present < Math.min(...sizes)
                    ? t(
                        'Invite somebody or add a computer player.',
                        'Lade jemanden ein oder nimm einen Computerspieler dazu.',
                      )
                    : t(
                        `${GAME_INFO[gameId].name} is for ${friendsFor(gameId)}.`,
                        `${GAME_INFO[gameId].name} ist für ${friendsFor(gameId)}.`,
                      )))}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button size="large" variant="quiet" onClick={invite}>
              <Share2 /> {copied ? t('Link copied', 'Link kopiert') : t('Invite', 'Einladen')}
            </Button>
            <Button
              size="large"
              disabled={!fits || !online}
              onClick={() => send({ type: 'start' })}
            >
              Start
            </Button>
          </div>
        </div>
      </main>
    </GameFrame>
  )
}
