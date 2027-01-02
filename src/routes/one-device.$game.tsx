import { createFileRoute, notFound } from '@tanstack/react-router'
import { cn } from 'cn'
import { useState } from 'react'

import { GameFrame } from '#/components/game-frame'
import { PaperEdge } from '#/components/paper-edge'
import { Button } from '#/components/ui/button'
import { newSeed } from '#/games/cards'
import { GAME_INFO, isOpenGame, OPEN_GAMES, type OpenGame } from '#/games/catalog'
import { TABLES } from '#/games/tables'
import { pawnArt } from '#/games/ui/collapsi-board'
import { DeviceTable } from '#/games/ui/device-table'
import { loadLook } from '#/games/ui/looks'
import { Choice, TableSetup } from '#/games/ui/table-setup'
import { t } from '#/lib/language'
import { changeWaits, withCardMotion } from '#/lib/motion'
import { loadDevice, saveDevice, type DeviceSave, type Seating } from '#/lib/phone-save'

// The whole table lives on this device, so only the device can draw it.
export const Route = createFileRoute('/one-device/$game')({
  ssr: false,
  loader: async ({ params: { game } }) => {
    if (!isOpenGame(game)) throw notFound()
    await loadLook(game)
    return { game }
  },
  head: ({ params: { game } }) => {
    const name = isOpenGame(game) ? GAME_INFO[game].name : t('A game', 'Ein Spiel')
    return {
      meta: [
        { title: t(`${name} on one device | Ace & Ember`, `${name} an einem Gerät | Ace & Ember`) },
      ],
    }
  },
  component: OneDevice,
})

function OneDevice() {
  const { game } = Route.useLoaderData()
  return <DeviceGame key={game} game={game} />
}

function DeviceGame({ game }: { game: OpenGame }) {
  const [save, setSave] = useState<DeviceSave>(
    () =>
      loadDevice(game) ?? {
        players: 2,
        options: { ...TABLES[game].options(null) },
        // A phone lies between two people. In front of a desktop everybody sits on the same side.
        seating: matchMedia('(pointer: coarse)').matches ? 'across' : 'beside',
        first: Math.floor(Math.random() * 2),
        state: null,
      },
  )
  /** Another number for every game, so each one starts clean. */
  const [round, setRound] = useState(0)

  function change(next: DeviceSave) {
    if (changeWaits()) return
    saveDevice(game, next)
    withCardMotion(
      () => {
        setSave(next)
        setRound(round + 1)
      },
      { deals: next.state !== null },
    )
  }
  function start() {
    const { players, options, first } = save
    change({
      ...save,
      first: (first + 1) % players,
      state: TABLES[game].create(newSeed(), players, options, first),
    })
  }

  const { state } = save
  if (state)
    return (
      <DeviceTable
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
  game: OpenGame
  save: DeviceSave
  onChange: (save: DeviceSave) => void
  onStart: () => void
}) {
  const { players, seating, options } = save
  return (
    <GameFrame game={game} scrolls>
      <main className="mt-auto">
        <div className="px-5 pb-4 short:pb-2">
          <h2 className="text-5xl short:text-4xl">{t('On one device', 'An einem Gerät')}</h2>
          <p className="mt-2 text-lg leading-tight text-pretty short:mt-1 short:text-base">
            {t(
              'You take turns. Whoever is up has the light sheet of paper in front of them.',
              'Ihr spielt abwechselnd. Wer dran ist, hat das helle Blatt vor sich.',
            )}
          </p>
        </div>
        <PaperEdge className="text-panel" />
        <div className="grid gap-3 bg-panel px-5 pt-3 pb-safe short:gap-3">
          <Choice
            label={t('How many are you?', 'Wie viele seid ihr?')}
            value={players}
            values={TABLES[game].seats.map((count) => [count, String(count), ''])}
            onChoose={(count) => onChange({ ...save, players: count, first: save.first % count })}
          />
          <Choice<Seating>
            label={t('How do you sit?', 'Wie sitzt ihr?')}
            value={players === 2 ? seating : 'beside'}
            values={[
              [
                'across',
                t('Face to face', 'Gegenüber'),
                t('The board turns.', 'Das Brett dreht sich.'),
              ],
              [
                'beside',
                t('Side by side', 'Nebeneinander'),
                t('Or pass it on.', 'Oder weitergeben.'),
              ],
            ]}
            when={t('face to face only with two', 'Gegenüber nur zu zweit')}
            allows={() => players === 2}
            picture={seatingPicture}
            onChoose={(next) => onChange({ ...save, seating: next })}
          />
          <TableSetup
            game={game}
            games={OPEN_GAMES}
            options={options}
            players={players}
            onChange={(_, next) => onChange({ ...save, options: next })}
          />
          <Button size="large" onClick={onStart}>
            {t('Deal the cards', 'Karten austeilen')}
          </Button>
        </div>
      </main>
    </GameFrame>
  )
}

/** The phone from above, with both players at their ends of it. */
function seatingPicture(seating: Seating) {
  const across = seating === 'across'
  const pawn = 'h-6 object-contain'
  return (
    <span aria-hidden="true" className="mx-auto mb-1 flex h-22 flex-col items-center justify-end">
      {across && <img src={pawnArt(1)} alt="" className={cn(pawn, 'rotate-180')} />}
      <span className="my-1 flex h-9 w-5.5 justify-center rounded-sm border-2 border-current pt-0.5 after:h-0.5 after:w-1.5 after:bg-current" />
      <span className="flex gap-1">
        <img src={pawnArt(0)} alt="" className={pawn} />
        {!across && <img src={pawnArt(1)} alt="" className={pawn} />}
      </span>
    </span>
  )
}
