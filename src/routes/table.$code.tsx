import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Share2 } from 'lucide-react'
import { useState } from 'react'

import { CardFace } from '#/components/card-face'
import { Ending, Hero } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { NameField } from '#/components/name-field'
import { PaperEdge } from '#/components/paper-edge'
import { Button, buttonVariants } from '#/components/ui/button'
import { defeatedCount, ENEMIES } from '#/games/regicide'
import { codeSchema, MAX_SEATS, type TableState } from '#/games/table-protocol'
import { lastWords, RegicideBoard } from '#/games/ui/regicide-board'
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
  const phase = state?.game?.phase
  const over = phase === 'won' || phase === 'lost'
  // "Play again" deals a new game on the same table. Its numbers did not change, they start over.
  const [round, setRound] = useState({ over, count: 0 })
  if (round.over !== over) setRound({ over, count: round.count + (over ? 0 : 1) })

  if (closed) return <NoTable title="No seat for you" reason={closed} />
  if (!state) return <NoTable title="Finding your seat" reason={`Connecting to table ${code}.`} />

  const { game, seats, rev } = state
  if (!game)
    return <Lobby code={code} state={state} online={online} refusal={refusal} send={send} />

  return (
    <GameFrame
      game="regicide"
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
      <RegicideBoard
        key={round.count}
        view={game}
        seats={seats}
        notice={online ? refusal : 'Connection lost. Trying to get you back.'}
        onAction={(action) => send({ type: 'move', rev, action })}
        onSignal={(signal) => send({ type: 'signal', signal })}
        result={
          over && (
            <Ending
              won={game.phase === 'won'}
              title={game.phase === 'won' ? 'The realm is free' : 'All have fallen'}
              last={lastWords(game)}
              hero={
                <Hero won={game.phase === 'won'}>
                  <CardFace card={game.enemy} game="regicide" className="shadow-lift" />
                </Hero>
              }
              actions={
                <>
                  <Button variant="quiet" onClick={() => send({ type: 'finish', after: true })}>
                    To the lobby
                  </Button>
                  <Button onClick={() => send({ type: 'start' })}>Play again</Button>
                </>
              }
            >
              <p>
                {game.phase === 'won'
                  ? 'You defeated the last King together.'
                  : `${defeatedCount(game)} of ${ENEMIES} royals defeated.`}
              </p>
              {refusal && <p className="font-bold text-light">{refusal}</p>}
            </Ending>
          )
        }
      />
    </GameFrame>
  )
}

function Lobby({
  code,
  state: { seats, me },
  online,
  refusal,
  send,
}: {
  code: string
  state: TableState
  online: boolean
  refusal: string | null
  send: ReturnType<typeof useTable>['send']
}) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const present = seats.filter((seat) => seat.online).length

  async function invite() {
    const url = location.href
    try {
      if (navigator.share) await navigator.share({ title: 'Regicide at Ace & Ember', url })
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
      game="regicide"
      scrolls
      menu={
        <Button
          variant="quiet"
          onClick={() => {
            send({ type: 'leave' })
            void navigate({ to: '/together' })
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
            {Array.from({ length: MAX_SEATS }, (_, i) => {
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
          <p aria-live="polite" className="min-h-6 text-center text-lg font-bold">
            {!online
              ? 'Connection lost. Trying to get you back.'
              : (refusal ??
                (present < 2
                  ? 'Invite at least one more player.'
                  : 'Any player can start the game.'))}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button size="large" variant="quiet" onClick={invite}>
              <Share2 /> {copied ? 'Link copied' : 'Invite'}
            </Button>
            <Button
              size="large"
              disabled={present < 2 || !online}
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
