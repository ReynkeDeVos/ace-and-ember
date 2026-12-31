import { z } from 'zod'

import { t } from '#/lib/language'

import { cardSchema, cardsOf, range, refuse, shuffle, type Card, type MoveResult } from './cards'

export const MAX_HEALTH = 20

export const scoundrelSchema = z.object({
  v: z.literal(1),
  /** Index 0 is the top of the dungeon. */
  dungeon: z.array(cardSchema),
  /** Four fixed places, so a card never jumps when its neighbour is taken. */
  room: z.array(cardSchema.nullable()).length(4),
  health: z.int().min(0).max(MAX_HEALTH),
  weapon: z.object({ card: cardSchema, slain: z.array(cardSchema) }).nullable(),
  discarded: z.int(),
  taken: z.int(),
  potionUsed: z.boolean(),
  avoidedLast: z.boolean(),
  phase: z.enum(['playing', 'won', 'lost']),
  score: z.int().nullable(),
})
export type ScoundrelState = z.infer<typeof scoundrelSchema>

export type ScoundrelAction =
  | { type: 'avoid' }
  | { type: 'take'; cardId: string; barehanded?: boolean }

export type ScoundrelKind = 'monster' | 'weapon' | 'potion'
export const kindOf = (card: Card): ScoundrelKind =>
  card.suit === 'diamonds' ? 'weapon' : card.suit === 'hearts' ? 'potion' : 'monster'
/** The ace is the strongest monster. */
export const strengthOf = (card: Card) => (card.rank === 1 ? 14 : card.rank)

function fillRoom(state: ScoundrelState): ScoundrelState {
  const dungeon = [...state.dungeon]
  const room = state.room.map((card) => card ?? dungeon.shift() ?? null)
  return { ...state, dungeon, room }
}

export function createScoundrel(seed: number): ScoundrelState {
  const deck = [
    ...cardsOf(range(1, 13), ['clubs', 'spades']),
    ...cardsOf(range(2, 10), ['diamonds', 'hearts']),
  ]
  const [dungeon] = shuffle(deck, seed)
  return fillRoom({
    v: 1,
    dungeon,
    room: [null, null, null, null],
    health: MAX_HEALTH,
    weapon: null,
    discarded: 0,
    taken: 0,
    potionUsed: false,
    avoidedLast: false,
    phase: 'playing',
    score: null,
  })
}

/** Why the current room cannot be avoided, or null when it can. */
export function avoidBlocked(state: ScoundrelState): string | null {
  if (state.taken > 0)
    return t(
      'You already faced a card in this room.',
      'In diesem Raum hast du dich schon einer Karte gestellt.',
    )
  if (state.avoidedLast)
    return t(
      'You cannot avoid two rooms in a row.',
      'Zwei Räume hintereinander kannst du nicht meiden.',
    )
  if (state.room.some((card) => card === null))
    return t('The last room cannot be avoided.', 'Den letzten Raum kannst du nicht meiden.')
  return null
}

/** Why the weapon cannot be used on this monster, or null when it can. */
export function weaponBlocked(state: ScoundrelState, monster: Card): string | null {
  if (!state.weapon) return t('You carry no weapon.', 'Du trägst keine Waffe.')
  const last = state.weapon.slain.at(-1)
  if (last && strengthOf(monster) >= strengthOf(last))
    return t(
      `This weapon only hits monsters below ${strengthOf(last)} now.`,
      `Diese Waffe trifft jetzt nur noch Monster unter ${strengthOf(last)}.`,
    )
  return null
}

export const damageWithWeapon = (state: ScoundrelState, monster: Card) =>
  Math.max(0, strengthOf(monster) - (state.weapon?.card.rank ?? 0))

export function playScoundrel(
  state: ScoundrelState,
  action: ScoundrelAction,
): MoveResult<ScoundrelState> {
  if (state.phase !== 'playing')
    return refuse(t('This run is over.', 'Dieses Abenteuer ist vorbei.'))

  if (action.type === 'avoid') {
    const blocked = avoidBlocked(state)
    if (blocked) return refuse(blocked)
    const room = state.room.filter((card) => card !== null)
    return {
      ok: true,
      state: fillRoom({
        ...state,
        dungeon: [...state.dungeon, ...room],
        room: [null, null, null, null],
        avoidedLast: true,
      }),
    }
  }

  const card = state.room.find((c) => c?.id === action.cardId)
  if (!card) return refuse(t('That card is not in the room.', 'Diese Karte liegt nicht im Raum.'))
  const next: ScoundrelState = {
    ...state,
    room: state.room.map((c) => (c === card ? null : c)),
    taken: state.taken + 1,
  }

  switch (kindOf(card)) {
    case 'weapon':
      next.discarded += state.weapon ? 1 + state.weapon.slain.length : 0
      next.weapon = { card, slain: [] }
      break
    case 'potion':
      if (!state.potionUsed) next.health = Math.min(MAX_HEALTH, state.health + card.rank)
      next.potionUsed = true
      next.discarded += 1
      break
    case 'monster':
      if (action.barehanded) {
        next.health = Math.max(0, state.health - strengthOf(card))
        next.discarded += 1
      } else {
        const blocked = weaponBlocked(state, card)
        if (blocked || !state.weapon)
          return refuse(blocked ?? t('You carry no weapon.', 'Du trägst keine Waffe.'))
        next.health = Math.max(0, state.health - damageWithWeapon(state, card))
        next.weapon = { ...state.weapon, slain: [...state.weapon.slain, card] }
      }
      break
  }

  if (next.health === 0) {
    const remaining = next.dungeon
      .filter((c) => kindOf(c) === 'monster')
      .reduce((sum, c) => sum + strengthOf(c), 0)
    return { ok: true, state: { ...next, phase: 'lost', score: 0 - remaining } }
  }
  if (next.dungeon.length === 0 && next.room.every((c) => c === null)) {
    const bonus =
      next.health === MAX_HEALTH && kindOf(card) === 'potion' && !state.potionUsed ? card.rank : 0
    return { ok: true, state: { ...next, phase: 'won', score: next.health + bonus } }
  }
  if (next.taken === 3)
    return {
      ok: true,
      state: fillRoom({ ...next, taken: 0, potionUsed: false, avoidedLast: false }),
    }
  return { ok: true, state: next }
}
