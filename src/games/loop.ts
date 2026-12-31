import { z } from 'zod'

import { t } from '#/lib/language'

import {
  cardSchema,
  cardsOf,
  joker,
  range,
  refuse,
  shuffle,
  type Card,
  type MoveResult,
} from './cards'

export const MAX_NOTES = 3

export const loopSchema = z.object({
  v: z.literal(1),
  /** Index 0 is the top card, which is where the player stands. */
  temple: z.array(z.object({ card: cardSchema, open: z.boolean() })),
  notes: z.array(cardSchema).max(MAX_NOTES),
  loot: z.array(cardSchema),
  phase: z.enum(['playing', 'won', 'trapped', 'stuck']),
})
export type LoopState = z.infer<typeof loopSchema>
export type TempleRoom = LoopState['temple'][number]

export type LoopAction =
  | { type: 'look' }
  | { type: 'explore'; from: 0 | 1 }
  | { type: 'mark' }
  | { type: 'return'; cardId: string }

export const isTrinket = (card: Card) => card.rank >= 2 && card.rank <= 10
export const isTrap = (card: Card) => card.rank > 10
export const isJewel = (card: Card) => card.rank === 1
export const jewelsIn = (state: LoopState) => state.loot.filter(isJewel).length

const openTrinket = (room: TempleRoom | undefined) => !!room?.open && isTrinket(room.card)

export function createLoop(seed: number): LoopState {
  const [cards] = shuffle([...cardsOf(range(1, 13)), joker()], seed)
  return {
    v: 1,
    temple: cards.map((card) => ({ card, open: false })),
    notes: [],
    loot: [],
    phase: 'playing',
  }
}

export const canLook = (state: LoopState) => state.temple[0]?.open === false
export const canExplore = (state: LoopState, from: 0 | 1) => openTrinket(state.temple[from])
export const canMark = (state: LoopState) =>
  openTrinket(state.temple[0]) && state.notes.length < MAX_NOTES
export const canReturn = (state: LoopState) => state.notes.length > 0

/** Position in the temple on which exploring with one of the top two cards lands. */
export const landingOf = (state: LoopState, from: 0 | 1) =>
  (state.temple[from]?.card.rank ?? 0) % Math.max(1, state.temple.length)

/**
 * Position in the temple as it lies now that a note would reach once it is back on top. A note that
 * goes all the way round reaches only itself, which is -1.
 */
export const landingOfNote = (state: LoopState, note: Card) =>
  landingOf({ ...state, temple: [{ card: note, open: true }, ...state.temple] }, 0) - 1

function checkStuck(state: LoopState): LoopState {
  const free =
    canLook(state) ||
    canExplore(state, 0) ||
    canExplore(state, 1) ||
    canMark(state) ||
    canReturn(state)
  return free ? state : { ...state, phase: 'stuck' }
}

export function playLoop(state: LoopState, action: LoopAction): MoveResult<LoopState> {
  if (state.phase !== 'playing')
    return refuse(t('This raid is over.', 'Dieser Raubzug ist vorbei.'))
  const [top, ...rest] = state.temple

  switch (action.type) {
    case 'look': {
      if (!canLook(state))
        return refuse(
          t(
            'You can only look around when your room is face down.',
            'Umsehen kannst du dich nur, wenn dein Raum verdeckt ist.',
          ),
        )
      const temple = state.temple.map((room, i) => (i < 2 ? { ...room, open: true } : room))
      return { ok: true, state: checkStuck({ ...state, temple }) }
    }
    case 'mark': {
      if (!top || !openTrinket(top))
        return refuse(
          t(
            'Only a number card on top can be marked.',
            'Nur eine Zahlenkarte, die oben liegt, kannst du dir merken.',
          ),
        )
      if (state.notes.length >= MAX_NOTES)
        return refuse(t('Your notes are full.', 'Deine Notizen sind voll.'))
      return {
        ok: true,
        state: checkStuck({ ...state, temple: rest, notes: [...state.notes, top.card] }),
      }
    }
    case 'return': {
      const card = state.notes.find((c) => c.id === action.cardId)
      if (!card)
        return refuse(
          t('That path is not in your notes.', 'Dieser Weg steht nicht in deinen Notizen.'),
        )
      return {
        ok: true,
        state: {
          ...state,
          temple: [{ card, open: true }, ...state.temple],
          notes: state.notes.filter((c) => c !== card),
        },
      }
    }
    case 'explore': {
      if (!canExplore(state, action.from))
        return refuse(
          t(
            'You need an open number card to explore.',
            'Zum Erkunden brauchst du eine offene Zahlenkarte.',
          ),
        )
      const steps = landingOf(state, action.from)
      const temple = [...state.temple.slice(steps), ...state.temple.slice(0, steps)]
      const moved = { ...state, temple }
      const landed = temple[0]
      if (!landed?.open) return { ok: true, state: checkStuck(moved) }
      if (isTrap(landed.card)) return { ok: true, state: { ...moved, phase: 'trapped' } }
      if (landed.card.rank === 0)
        return {
          ok: true,
          state: jewelsIn(state) === 4 ? { ...moved, phase: 'won' } : checkStuck(moved),
        }
      return {
        ok: true,
        state: checkStuck({
          ...moved,
          temple: temple.slice(1),
          loot: [...state.loot, landed.card],
        }),
      }
    }
  }
}
