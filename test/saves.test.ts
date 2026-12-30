import { expect, test } from 'vitest'

import { createLoop, loopSchema, MAX_NOTES, playLoop, type LoopAction } from '#/games/loop'
import { createRegicide, playRegicide, regicideSchema, type RegicideAction } from '#/games/regicide'
import { createScoundrel, playScoundrel, scoundrelSchema } from '#/games/scoundrel'

const reload = (state: unknown): unknown => JSON.parse(JSON.stringify(state))
const pick = <T>(items: readonly T[], n: number) => items[n % items.length]
const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 1)

test('every state of a Regicide game survives a reload', () => {
  for (const seed of SEEDS) {
    let state = createRegicide(seed)
    for (let step = 0; step < 60; step++) {
      expect(regicideSchema.parse(reload(state))).toEqual(state)
      const hand = state.hands[0] ?? []
      const all = hand.map((card) => card.id)
      const one = pick(all, seed + step)
      const actions: RegicideAction[] = [
        ...(one ? [{ type: 'attack' as const, cardIds: [one] }] : []),
        ...all.map((_, n) => ({ type: 'suffer' as const, cardIds: all.slice(0, n + 1) })),
        { type: 'refill' },
        { type: 'yield' },
      ]
      const result = actions.map((action) => playRegicide(state, action)).find(({ ok }) => ok)
      if (!result?.ok) break
      state = result.state
    }
  }
})

test('every state of a Scoundrel run survives a reload', () => {
  for (const seed of SEEDS) {
    let state = createScoundrel(seed)
    for (let step = 0; step < 60; step++) {
      expect(scoundrelSchema.parse(reload(state))).toEqual(state)
      const card = pick(
        state.room.filter((other) => other !== null),
        seed + step,
      )
      if (!card) break
      const result = [false, true]
        .map((barehanded) => playScoundrel(state, { type: 'take', cardId: card.id, barehanded }))
        .find(({ ok }) => ok)
      if (!result?.ok) break
      state = result.state
    }
  }
})

test('every state of a Loot the Loop raid survives a reload', () => {
  for (const seed of SEEDS) {
    let state = createLoop(seed)
    for (let step = 0; step < 120; step++) {
      expect(loopSchema.parse(reload(state))).toEqual(state)
      const actions: LoopAction[] = [
        { type: 'look' },
        ...(step % 3 === 0 && state.notes.length < MAX_NOTES ? [{ type: 'mark' } as const] : []),
        { type: 'explore', from: 0 },
        { type: 'explore', from: 1 },
        ...state.notes.map((card) => ({ type: 'return', cardId: card.id }) as const),
      ]
      const result = actions.map((action) => playLoop(state, action)).find(({ ok }) => ok)
      if (!result?.ok) break
      state = result.state
    }
  }
})
