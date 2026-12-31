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

/** Lets the computers answer when the person at the phone chooses who goes next. */
export function withSignals(game: TableGame, state: object, me: number): object {
  const table = choosingNext(game, state)
  if (table?.turn !== me) return state
  return {
    ...table,
    signals: table.hands.map((_, seat) => (seat === me ? null : signalFor(table, seat))),
  }
}

const choose = (player: number) => ({ type: 'chooseNext', player })
/**
 * The choice of a computer after a Jester, which heeds what the person at the phone has signalled.
 * Whoever would rather not go is only chosen when no computer could go either.
 */
export function heedSignal(state: RegicideState, action: object | null, me: number): object | null {
  if (state.signals[me] === 'ready') return choose(me)
  if (state.signals[me] !== 'pass' || !action || !('player' in action) || action.player !== me)
    return action
  const able = state.hands.flatMap((_, seat) =>
    seat === me || signalFor(state, seat) === 'pass' ? [] : [seat],
  )
  const next = able.includes(state.turn) ? state.turn : able[0]
  return next === undefined ? action : choose(next)
}
