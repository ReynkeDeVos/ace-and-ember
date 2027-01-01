import type { ReactNode } from 'react'
import { z } from 'zod'

import { CardFace } from '#/components/card-face'
import { Ending, Hero } from '#/components/ending'
import type { AnyCard } from '#/games/cards'
import { isSolo, type TableGame } from '#/games/catalog'
import * as inferno from '#/games/inferno'
import { defeatedCount, ENEMIES, regicideViewSchema, type Signal } from '#/games/regicide'
import { t } from '#/lib/language'
import { ReplayContext, useReplay } from '#/lib/replay'

import { DUEL_TABLES, type DuelTableProps } from './duel-tables'
import { InfernoBoard, lastWords as lastOfInferno } from './inferno-board'
import { lastWords, RegicideBoard } from './regicide-board'
import { Spotlight, type Spot } from './spotlight'
import { namesOf } from './table-parts'
import { looksSame, tableTale } from './table-tale'

const seatSchema = z.looseObject({ me: z.int().catch(0) }).catch({ me: 0 })

/** The board of any game for a table, with its last scene, and the cards somebody else plays now. */
export function TableBoard({
  game,
  onSignal,
  spot,
  onSkip,
  ...props
}: DuelTableProps & {
  game: TableGame
  onSignal?: (signal: Signal) => void
  spot?: Spot | null
  onSkip?: () => void
}) {
  const Duel = game === 'regicide' || game === 'inferno' ? null : DUEL_TABLES[game]
  const { me } = seatSchema.parse(props.view)
  const replay = useReplay(
    props.view,
    (before, after) => tableTale(game, before, after, namesOf(props.seats, me)),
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
      {Duel ? (
        <Duel {...table} />
      ) : game === 'inferno' ? (
        <InfernoTable {...table} />
      ) : (
        <RegicideTable {...table} onSignal={onSignal} />
      )}
      {spot && (
        // It is never your own move, so the seat of the player does not matter.
        <Spotlight game={game} spot={spot} nameOf={namesOf(props.seats, -1)} onSkip={onSkip} />
      )}
    </ReplayContext>
  )
}

function RegicideTable({
  view: seen,
  final,
  moves: _moves,
  actions,
  ...props
}: DuelTableProps & { onSignal?: (signal: Signal) => void }) {
  const view = regicideViewSchema.safeParse(seen).data
  const end = regicideViewSchema.safeParse(final).data
  if (!view || !end) return null
  return (
    <RegicideBoard
      {...props}
      view={view}
      result={teamEnding({
        game: 'regicide',
        view: end,
        beaten: `${defeatedCount(end)} ${t('of', 'von')} ${ENEMIES}`,
        last: lastWords(end),
        notice: props.notice,
        actions,
      })}
    />
  )
}

function InfernoTable({ view: seen, final, moves: _moves, actions, ...props }: DuelTableProps) {
  const view = inferno.infernoViewSchema.safeParse(seen).data
  const end = inferno.infernoViewSchema.safeParse(final).data
  if (!view || !end) return null
  return (
    <InfernoBoard
      {...props}
      view={view}
      result={teamEnding({
        game: 'inferno',
        view: end,
        beaten: `${inferno.defeatedCount(end)} ${t('of', 'von')} ${inferno.ENEMIES}`,
        last: lastOfInferno(end),
        notice: props.notice,
        actions,
      })}
    />
  )
}

/** The last scene of a game that all win or lose together. Null while it runs. */
function teamEnding({
  game,
  view: { phase, enemy },
  beaten,
  last,
  notice,
  actions,
}: {
  game: 'regicide' | 'inferno'
  view: { phase: string; enemy: AnyCard }
  beaten: string
  last: ReactNode
  notice: string | null | undefined
  actions: ReactNode
}) {
  const won = phase === 'won'
  return (
    (won || phase === 'lost') && (
      <Ending
        won={won}
        title={
          won
            ? t('The realm is free', 'Das Reich ist frei')
            : t('All have fallen', 'Alle sind gefallen')
        }
        last={last}
        hero={
          <Hero won={won}>
            <CardFace card={enemy} game={game} className="shadow-lift" />
          </Hero>
        }
        actions={actions}
      >
        <p>
          {won
            ? t(
                'You defeated the last King together.',
                'Ihr habt den letzten König gemeinsam besiegt.',
              )
            : t(`${beaten} royals defeated.`, `${beaten} Adligen besiegt.`)}
        </p>
        {notice && <p className="font-bold text-light">{notice}</p>}
      </Ending>
    )
  )
}
