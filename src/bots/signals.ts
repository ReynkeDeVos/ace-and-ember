import type { TableGame } from '#/games/catalog'
import { infernoSchema } from '#/games/inferno'
import {
  healthOf,
  previewAttack,
  regicideSchema,
  type RegicideState,
  type Signal,
} from '#/games/regicide'

import { withPasses } from './inferno'
import { attacksOf, survives } from './minds'

/**
 * After a Jester everybody may say whether they would like to go next, but not why. The computer
 * says it from its own hand: a strong attack it survives, or none at all.
 */
export function signalFor(state: RegicideState, seat: number): Signal | null {
  const hand = state.hands[seat]!
  const left = healthOf(state.enemy) - state.damage
  const shares = attacksOf(hand).flatMap(({ cardIds }) => {
    const cards = hand.filter(({ id }) => cardIds.includes(id))
    if (cards[0]?.rank === 0) return []
    return survives(state, hand, cards) ? [previewAttack(state, cards).damage / left] : []
  })
  if (shares.length === 0) return 'pass'
  return Math.max(...shares) >= 0.5 ? 'ready' : null
}

/** The table while somebody has to choose the next player in Regicide, otherwise null. */
export function choosingNext(game: TableGame, state: unknown): RegicideState | null {
  const table = game === 'regicide' ? regicideSchema.safeParse(state).data : null
  return table?.phase === 'chooseNext' ? table : null
}

/** Lets the computers answer at once when everybody at the table is asked something. */
export function withSignals(
  game: TableGame,
  state: object,
  isComputer: (seat: number) => boolean,
): object {
  if (game === 'inferno') return withPasses(infernoSchema.parse(state), isComputer)
  const table = choosingNext(game, state)
  if (!table) return state
  return {
    ...table,
    signals: table.signals.map((signal, seat) =>
      isComputer(seat) && seat !== table.turn ? signalFor(table, seat) : signal,
    ),
  }
}

const choose = (player: number) => ({ type: 'chooseNext', player })
const isChoice = (action: unknown, seat: number) =>
  typeof action === 'object' && !!action && 'player' in action && action.player === seat
/**
 * The move of a computer. After a Jester it heeds what everybody has signalled, people first. Whoever
 * would rather not go is only chosen when nobody else could go either.
 */
export function heedSignals(
  game: TableGame,
  state: unknown,
  action: unknown,
  isComputer: (seat: number) => boolean,
): unknown {
  const table = choosingNext(game, state)
  if (!table) return action
  const { signals, turn } = table
  const person = signals.findIndex((signal, seat) => signal === 'ready' && !isComputer(seat))
  const ready = person === -1 ? signals.indexOf('ready') : person
  if (ready !== -1) return choose(ready)
  if (!signals.some((signal, seat) => signal === 'pass' && isChoice(action, seat))) return action
  const next =
    signalFor(table, turn) === 'pass'
      ? signals.findIndex((signal, seat) => signal !== 'pass' && seat !== turn)
      : turn
  return next === -1 ? action : choose(next)
}
