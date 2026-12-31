import type { TableGame } from '#/games/catalog'
import {
  attackOf,
  healthOf,
  previewAttack,
  regicideSchema,
  shieldOf,
  sumOf,
  type RegicideState,
  type Signal,
} from '#/games/regicide'

import { attacksOf } from './minds'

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
    const { damage, shield } = previewAttack(state, cards)
    const hit = attackOf(state.enemy) - shieldOf(state) - shield
    return damage >= left || sumOf(hand) - sumOf(cards) >= hit ? [damage / left] : []
  })
  if (shares.length === 0) return 'pass'
  return Math.max(...shares) >= 0.5 ? 'ready' : null
}

/** The table while somebody has to choose the next player in Regicide, otherwise null. */
export function choosingNext(game: TableGame, state: object): RegicideState | null {
  const table = game === 'regicide' ? regicideSchema.safeParse(state).data : null
  return table?.phase === 'chooseNext' ? table : null
}

/** Lets the computers answer when somebody else at the table chooses who goes next. */
export function withSignals(
  game: TableGame,
  state: object,
  isComputer: (seat: number) => boolean,
): object {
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
const isChoice = (action: object | null, seat: number) =>
  !!action && 'player' in action && action.player === seat
/**
 * The move of a computer. After a Jester it heeds what everybody has signalled, people first. Whoever
 * would rather not go is only chosen when no computer could go either.
 */
export function heedSignals(
  game: TableGame,
  state: object,
  action: object | null,
  isComputer: (seat: number) => boolean,
): object | null {
  const table = choosingNext(game, state)
  if (!table) return action
  const { signals, turn } = table
  const ready = signals.findIndex((signal, seat) => signal === 'ready' && !isComputer(seat))
  if (ready !== -1) return choose(ready)
  if (!signals.some((signal, seat) => signal === 'pass' && isChoice(action, seat))) return action
  const able = table.hands.flatMap((_, seat) =>
    isComputer(seat) && signalFor(table, seat) !== 'pass' ? [seat] : [],
  )
  const next =
    able.find((seat) => signals[seat] === 'ready') ?? (able.includes(turn) ? turn : able[0])
  return next === undefined ? action : choose(next)
}
