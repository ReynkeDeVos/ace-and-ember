import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Share2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { z } from 'zod'

import { CardFace } from '#/components/card-face'
import { Ending, Hero } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { NameField } from '#/components/name-field'
import { PaperEdge } from '#/components/paper-edge'
import { Button, buttonVariants } from '#/components/ui/button'
import { GAME_INFO } from '#/games/catalog'
import { defeatedCount, ENEMIES, regicideViewSchema } from '#/games/regicide'
import { codeSchema, type TableState } from '#/games/table-protocol'
import { TABLES } from '#/games/tables'
import { DUEL_TABLES } from '#/games/ui/duel-tables'
import { lastWords, RegicideBoard } from '#/games/ui/regicide-board'
import { TableSetup } from '#/games/ui/table-setup'
import { profileReady, updateProfile, useProfile } from '#/lib/profile'
import { useTable } from '#/lib/use-table'

export const Route = createFileRoute('/table/$code')({
  ssr: false,
  beforeLoad: profileReady,
  params: { parse: ({ code }) => ({ code: code.trim().toUpperCase() }) },
  head: ({ params }) => ({ meta: [{ title: `Table ${params.code} | Ace & Ember` }] }),
  component: TablePage,
})

function TablePage() {
  const { code } = Route.useParams()
  const name = useProfile()?.name
  // A friend who opens the invitation link has no name yet.
  if (!codeSchema.safeParse(code).success)
    return <NoTable title="No seat for you" reason="This is not a table code. Check the link." />
  return name ? <Table key={code} code={code} name={name} /> : <Introduce />
}

function NoTable({ title, reason }: { title: string; reason: string }) {
  return (
    <GameFrame game="regicide" scrolls>
      <div className="mt-auto grid gap-5 px-5 pb-8">
        <h2 className="text-5xl">{title}</h2>
        <p className="text-xl">{reason}</p>
        <Link to="/together" className={buttonVariants({ variant: 'quiet' })}>
          Choose another table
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
        <h2 className="px-5 pb-5 text-5xl">Take a seat</h2>
        <PaperEdge className="text-panel" />
        <div className="grid gap-5 bg-panel px-5 pt-3 pb-safe">
          <NameField value={name} onChange={setName} />
          <Button type="submit" size="large" disabled={!name.trim()}>
            Join the table
          </Button>
        </div>
      </form>
    </GameFrame>
  )
}

function Table({ code, name }: { code: string; name: string }) {
  const { state, online, refusal, closed, send } = useTable(code, name)

  if (closed) return <NoTable title="No seat for you" reason={closed} />
  if (!state) return <NoTable title="Finding your seat" reason={`Connecting to table ${code}.`} />
  if (!state.game)
    return <Lobby code={code} state={state} online={online} refusal={refusal} send={send} />
  return <Playing state={state} online={online} refusal={refusal} send={send} />
}

/** Every game says in its view whether it is over. */
const stageSchema = z.object({ phase: z.string() })

function Playing({ state, online, refusal, send }: LobbyProps) {
  const { game, gameId, moves, seats, rev } = state
  const phase = stageSchema.safeParse(game).data?.phase
  const over = phase === 'won' || phase === 'lost' || phase === 'over'
  // "Play again" deals a new game on the same table. Its numbers did not change, they start over.
  const [round, setRound] = useState({ over, count: 0 })
  if (round.over !== over) setRound({ over, count: round.count + (over ? 0 : 1) })

  const notice = online ? refusal : 'Connection lost. Trying to get you back.'
  const onAction = (action: unknown) => send({ type: 'move', rev, action })
  const actions = (
    <>
      <Button variant="quiet" onClick={() => send({ type: 'finish', after: true })}>
        To the lobby
      </Button>
      <Button onClick={() => send({ type: 'start' })}>Play again</Button>
    </>
  )
  const Duel = gameId === 'regicide' ? null : DUEL_TABLES[gameId]
  return (
    <GameFrame
      game={gameId}
      menu={
        !over && (
          <ConfirmButton
            label="End this game for everyone"
            title="End the game?"
            description="All players return to the lobby and this game is lost."
            confirm="End it"
            onConfirm={() => send({ type: 'finish', after: false })}
          />
        )
      }
    >
      {Duel ? (
        <Duel
          key={round.count}
          view={game}
          moves={moves}
          seats={seats}
          notice={notice}
          onAction={onAction}
          actions={actions}
        />
      ) : (
        <RegicideTable
          key={round.count}
          game={game}
          seats={seats}
          notice={notice}
          onAction={onAction}
          onSignal={(signal) => send({ type: 'signal', signal })}
          actions={actions}
        />
      )}
    </GameFrame>
  )
}

function RegicideTable({
  game,
  actions,
  ...props
}: Omit<Parameters<typeof RegicideBoard>[0], 'view' | 'result'> & {
  game: unknown
  actions: ReactNode
}) {
  const view = regicideViewSchema.safeParse(game).data
  if (!view) return null
  const won = view.phase === 'won'
  return (
    <RegicideBoard
      {...props}
      view={view}
      result={
        (won || view.phase === 'lost') && (
          <Ending
            won={won}
            title={won ? 'The realm is free' : 'All have fallen'}
            last={lastWords(view)}
            hero={
              <Hero won={won}>
                <CardFace card={view.enemy} game="regicide" className="shadow-lift" />
              </Hero>
            }
            actions={actions}
          >
            <p>
              {won
                ? 'You defeated the last King together.'
                : `${defeatedCount(view)} of ${ENEMIES} royals defeated.`}
            </p>
            {props.notice && <p className="font-bold text-light">{props.notice}</p>}
          </Ending>
        )
      }
    />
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
  state: { seats, me, gameId, options },
  online,
  refusal,
  send,
}: LobbyProps & { code: string }) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const present = seats.filter((seat) => seat.online).length
  const sizes = TABLES[gameId].seats
  const fits = sizes.includes(present)

  async function invite() {
    const url = location.href
    try {
      if (navigator.share)
        await navigator.share({ title: `${GAME_INFO[gameId].name} at Ace & Ember`, url })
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
          Leave the table
        </Button>
      }
    >
      <main className="mt-auto">
        <div className="px-5 pb-5">
          <p className="text-lg">Table code</p>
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
                      <span className="text-base font-medium">
                        {i === me ? 'You' : seat.online ? 'Ready' : 'Offline'}
                      </span>
                    </>
                  ) : (
                    'Free seat'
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
          <p aria-live="polite" className="min-h-6 text-center text-lg font-bold">
            {!online
              ? 'Connection lost. Trying to get you back.'
              : (refusal ??
                (fits
                  ? 'Any player can start the game.'
                  : present < Math.min(...sizes)
                    ? 'Invite at least one more player.'
                    : `${GAME_INFO[gameId].name} is for ${GAME_INFO[gameId].players.replace('Solo or ', '')}.`))}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button size="large" variant="quiet" onClick={invite}>
              <Share2 /> {copied ? 'Link copied' : 'Invite'}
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
