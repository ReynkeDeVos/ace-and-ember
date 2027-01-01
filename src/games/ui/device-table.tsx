import { ToAllGames } from '#/components/ending'
import { ConfirmButton, GameFrame } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { range } from '#/games/cards'
import type { OpenGame } from '#/games/catalog'
import { collapsiSchema, readyForAll } from '#/games/collapsi'
import { TABLES } from '#/games/tables'
import { t } from '#/lib/language'
import { changeWaits } from '#/lib/motion'
import { saveDevice, type DeviceSave } from '#/lib/phone-save'

import { PAWNS } from './collapsi-board'
import { useLocalTable } from './local-table'
import { TableBoard } from './table-board'

/** The table belongs to whoever is on turn, and in the end to whoever has won. */
function holderOf(game: OpenGame, players: number, state: object) {
  const rules = TABLES[game]
  const winner = range(0, players - 1).find((seat) => rules.hasWon(state, seat))
  return rules.turnOf(state) ?? winner ?? 0
}

/** One game for everybody around this device. Nobody needs a name, the figures have some. */
export function DeviceTable({
  game,
  save,
  onLeave,
  onAgain,
}: {
  game: OpenGame
  save: DeviceSave & { state: object }
  /** Back to the choice of table. */
  onLeave: () => void
  onAgain: () => void
}) {
  const { players, seating } = save
  const { state, play, board } = useLocalTable(
    game,
    save.state,
    (now) => holderOf(game, players, now),
    PAWNS().slice(0, players),
    (next) => readyForAll(collapsiSchema.parse(next)),
  )
  const over = TABLES[game].turnOf(state) === null
  return (
    <GameFrame
      game={game}
      menu={
        !over && (
          <ConfirmButton
            label={t('End this game', 'Dieses Spiel beenden')}
            title={t('End the game?', 'Spiel beenden?')}
            description={t(
              'You can’t resume this game.',
              'Ihr könnt dieses Spiel nicht fortsetzen.',
            )}
            confirm={t('End game', 'Spiel beenden')}
            onConfirm={onLeave}
          />
        )
      }
    >
      <TableBoard
        {...board}
        seating={players === 2 ? seating : 'beside'}
        onAction={(action) => {
          if (changeWaits() || typeof action !== 'object' || !action) return
          play(action, (next) =>
            saveDevice(game, { ...save, state: TABLES[game].turnOf(next) === null ? null : next }),
          )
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
    </GameFrame>
  )
}
