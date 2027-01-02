import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Bot, Share2 } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { NameField } from '#/components/name-field'
import { PaperEdge } from '#/components/paper-edge'
import { PasswordGate } from '#/components/password-gate'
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
        title={t('Invalid table code', 'Ungültiger Tischcode')}
        reason={t(
          'Check the invitation link or enter the code by hand.',
          'Prüfe den Einladungslink oder gib den Code von Hand ein.',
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
        <p role="status" className="text-xl">
          {reason}
        </p>
        <Link to="/together" className={buttonVariants({ variant: 'quiet' })}>
          {t('Open or join a table', 'Tisch öffnen oder beitreten')}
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
        <h2 className="px-5 pb-4 text-5xl short:pb-2">{t('Take a seat', 'Nimm Platz')}</h2>
        <PaperEdge className="text-panel" />
        <div className="grid gap-5 bg-panel px-5 pt-3 pb-safe">
          <NameField value={name} onChange={setName} />
          <Button type="submit" size="large" disabled={!name.trim()}>
            {t('Join table', 'Beitreten')}
          </Button>
        </div>
      </form>
    </GameFrame>
  )
}

function watchConnection(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

function Table({ code, name }: { code: string; name: string }) {
  const { state, locked, spot, onSkip, online, said, refusal, closed, send } = useTable(code, name)
  const connected = useSyncExternalStore(watchConnection, () => navigator.onLine)

  if (closed)
    return <NoTable title={t('Can’t join this table', 'Beitritt nicht möglich')} reason={closed} />
  if (!state) {
    const connecting = (
      <NoTable
        title={t(`Table ${code}`, `Tisch ${code}`)}
        reason={
          connected
            ? t('Connecting…', 'Verbindung wird aufgebaut…')
            : t(
                'You are offline, and a shared table needs a connection. It opens by itself once you have one.',
                'Du bist offline, und ein gemeinsamer Tisch braucht eine Verbindung. Sobald du eine hast, geht er von selbst auf.',
              )
        }
      />
    )
    return locked ? <PasswordGate game={locked}>{connecting}</PasswordGate> : connecting
  }
  return state.game ? (
    <Playing
      state={state}
      spot={spot}
      onSkip={onSkip}
      online={online}
      said={said}
      refusal={refusal}
      send={send}
    />
  ) : (
    <Lobby code={code} state={state} online={online} refusal={refusal} send={send} />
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
    : t('Connection lost. Reconnecting…', 'Verbindung verloren. Neuer Versuch…')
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
            disabled={!online}
            title={t('End the game for everyone?', 'Spiel für alle beenden?')}
            description={t(
              'Everyone returns to the lobby. You can’t resume this game.',
              'Alle kehren in die Lobby zurück. Dieses Spiel lässt sich nicht fortsetzen.',
            )}
            confirm={t('End game', 'Spiel beenden')}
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
  const [invited, setInvited] = useState<{ how: 'copied' | 'failed'; table: string } | null>(null)
  const present = seats.filter((seat) => seat.online).length
  const sizes = TABLES[gameId].seats
  const fits = sizes.includes(present)
  const computers = seats.filter((seat) => seat.computer).length
  const room = Math.max(...sizes) - (seats.length - computers)
  /** Once somebody comes or the game changes, other things matter more than the last invitation. */
  const table = `${gameId} ${seats.length} ${present}`
  const inviteStatus = invited?.table === table ? invited.how : null

  async function invite() {
    setInvited(null)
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
        setInvited({ how: 'copied', table })
      }
    } catch (error) {
      // Whoever closes the share sheet knows it.
      if (!(error instanceof Error && error.name === 'AbortError'))
        setInvited({ how: 'failed', table })
    }
  }

  return (
    <GameFrame
      game={gameId}
      scrolls
      menu={
        <Button
          variant="quiet"
          disabled={!online}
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
        <div className="px-5 pb-4 short:pb-2">
          <p className="text-lg">{t('Table code', 'Tischcode')}</p>
          <h2 className="text-[min(14vw,4.5rem)] leading-none tracking-wider">{code}</h2>
        </div>
        <PaperEdge className="text-panel" />
        <div className="grid gap-4 bg-panel px-5 pt-3 pb-safe short:gap-2">
          <ul className="grid gap-2 short:gap-1">
            {Array.from({ length: Math.max(...sizes, seats.length) }, (_, i) => {
              const seat = seats[i]
              return (
                <li
                  key={i}
                  className={
                    seat
                      ? 'flex min-h-12 items-center justify-between gap-2 rounded-md bg-mid px-4 text-xl font-bold short:min-h-9'
                      : 'flex min-h-12 items-center rounded-md bg-black/25 px-4 text-lg text-paper-dim short:min-h-9'
                  }
                >
                  {seat ? (
                    <>
                      <span className="truncate">{seat.name}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-base font-medium">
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
          <fieldset disabled={!online} className="grid min-w-0 gap-4 short:gap-2">
            <TableSetup
              game={gameId}
              options={options}
              players={present}
              disabled={!online}
              onChange={(game, next) => send({ type: 'setup', game, options: next })}
            />
            <Choice
              label={t('Computer players', 'Computer am Tisch')}
              value={computers}
              // You sit at the table yourself. Seats that people have taken are not free.
              values={Array.from({ length: Math.max(...sizes) }, (_, n) => [n, String(n), ''])}
              allows={(count) => count <= room}
              onChoose={(count) => send({ type: 'computers', count, level })}
            />
            {!isTeam(gameId) && (
              <ComputerLevel
                level={computers > 0 ? level : null}
                when={t('if one sits here', 'wenn einer mitspielt')}
                onChoose={(next) => send({ type: 'computers', count: computers, level: next })}
              />
            )}
          </fieldset>
          <p
            aria-live="polite"
            className="grid min-h-[2lh] place-items-center text-center text-lg leading-tight font-bold text-balance"
          >
            {!online
              ? t('Connection lost. Reconnecting…', 'Verbindung verloren. Neuer Versuch…')
              : (refusal ??
                (inviteStatus === 'failed'
                  ? t(
                      `Can’t share the link. Pass on code ${code} instead.`,
                      `Link ließ sich nicht teilen. Gib den Code ${code} weiter.`,
                    )
                  : fits
                    ? t('Anyone at the table can start.', 'Alle am Tisch können starten.')
                    : present < Math.min(...sizes)
                      ? t(
                          'Invite someone or add a computer.',
                          'Lade jemanden ein oder füge einen Computer hinzu.',
                        )
                      : t(
                          `${GAME_INFO[gameId].name} is for ${friendsFor(gameId)}.`,
                          `${GAME_INFO[gameId].name} ist für ${friendsFor(gameId)}.`,
                        )))}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button size="stage" variant="quiet" onClick={invite} aria-live="polite">
              {inviteStatus !== 'copied' && <Share2 />}
              {inviteStatus === 'copied'
                ? t('Link copied', 'Link kopiert')
                : t('Invite', 'Einladen')}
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
