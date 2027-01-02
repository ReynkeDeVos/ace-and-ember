import { z } from 'zod'

import { isSolo, type TableGame } from '#/games/catalog'
import { ReplayContext, useReplay } from '#/lib/replay'

import { looksSame, type DuelTableProps } from './look-parts'
import { LOOKS } from './looks'
import { Spotlight, type Spot } from './spotlight'
import { namesOf } from './table-parts'

const seatSchema = z.looseObject({ me: z.int().catch(0) }).catch({ me: 0 })

/** The board of any game for a table, with its last scene, and the cards somebody else plays now. */
export function TableBoard({
  game,
  spot,
  onSkip,
  ...props
}: DuelTableProps & {
  game: TableGame
  spot?: Spot | null
  onSkip?: () => void
}) {
  const { Table, tell } = LOOKS[game]
  const { me } = seatSchema.parse(props.view)
  const replay = useReplay(
    props.view,
    (before, after) => tell(before, after, namesOf(props.seats, props.seating ? -1 : me)),
    looksSame,
  )
  const table = {
    ...props,
    view: replay.shown,
    final: props.view,
    moves: replay.back > 0 ? [] : props.moves,
  }
  return (
    // The records of a game for one belong to that game.
    <ReplayContext value={{ ...replay, game, counts: !!props.alone && !isSolo(game) }}>
      <Table {...table} />
      {spot && (
        // It is never your own move, so the seat of the player does not matter.
        <Spotlight game={game} spot={spot} nameOf={namesOf(props.seats, -1)} onSkip={onSkip} />
      )}
    </ReplayContext>
  )
}
