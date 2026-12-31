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

export const SIDE = 3
export const ZOMBIES = 12
export const NEEDED = 10

export const deadSchema = z.object({
  v: z.literal(1),
  /** Fewer Jokers make a harder game. */
  jokers: z.int().min(0).max(2),
  /** The nine piles, row by row. The last card is on top. */
  cabin: z.array(z.array(cardSchema).min(1)).length(SIDE * SIDE),
  /** Around the cabin: three above, three on the right, three below, three on the left. */
  zombies: z
    .array(z.object({ card: cardSchema, open: z.boolean(), dead: z.boolean() }))
    .length(ZOMBIES),
  deck: z.array(cardSchema),
  /** The card that has to be played now. */
  drawn: cardSchema.nullable(),
  /** The pile that was just played on, while zombies beside it can be killed. */
  at: z.int().nullable(),
  step: z.enum(['reveal', 'play', 'kill']),
  phase: z.enum(['playing', 'won', 'lost']),
  /** What ended a lost game: no card to draw, or no pile for the card. */
  end: z.enum(['empty', 'stuck']).nullable(),
})
export type DeadState = z.infer<typeof deadSchema>

export type DeadAction =
  | { type: 'reveal'; zombie: number }
  | { type: 'play'; pile: number }
  /** Null lets every zombie stand. */
  | { type: 'kill'; zombie: number | null }

const isRed = (card: Card) => card.suit === 'hearts' || card.suit === 'diamonds'
export const topOf = (pile: readonly Card[]) => pile.at(-1)!

/** Equal numbers always fit. Otherwise down in the same colour, up in the other one. */
export function fits(card: Card, on: Card): boolean {
  if (card.rank === 0 || on.rank === 0 || card.rank === on.rank) return true
  return isRed(card) === isRed(on) ? card.rank < on.rank : card.rank > on.rank
}
export const pilesFor = (state: Pick<DeadState, 'cabin'>, card: Card) =>
  range(0, SIDE * SIDE - 1).filter((pile) => fits(card, topOf(state.cabin[pile]!)))

/** The line of three piles in front of a zombie. */
export function lineOf(zombie: number): number[] {
  const place = zombie % SIDE
  return zombie < 3 || (zombie >= 6 && zombie < 9)
    ? range(0, SIDE - 1).map((row) => row * SIDE + place)
    : range(0, SIDE - 1).map((col) => place * SIDE + col)
}
/** The pile right beside a zombie. */
export function doorOf(zombie: number): number {
  const line = lineOf(zombie)
  return zombie < 3 || zombie >= 9 ? line[0]! : line.at(-1)!
}

/** The two cards that support an attack on this zombie. */
export const supportFor = (state: Pick<DeadState, 'cabin'>, zombie: number) =>
  lineOf(zombie)
    .filter((pile) => pile !== doorOf(zombie))
    .map((pile) => topOf(state.cabin[pile]!))

/** Why the two cards cannot kill this zombie, or null when they can. */
export function killBlocked(zombie: Card, support: readonly Card[]): string | null {
  const real = support.filter((card) => card.suit !== null)
  if (zombie.rank === 13 && real.some((card) => card.suit !== zombie.suit))
    return t(
      'A King falls only to two cards of his own suit.',
      'Ein König fällt nur durch zwei Karten seiner eigenen Farbe.',
    )
  if (zombie.rank === 12 && real.some((card) => isRed(card) !== isRed(zombie)))
    return t(
      'A Queen falls only to two cards of her own colour.',
      'Bei einer Dame müssen beide Karten so rot oder schwarz sein wie sie.',
    )
  const sum = support.reduce((total, card) => total + card.rank, 0)
  return sum < NEEDED
    ? t(
        `The two cards count ${sum}, you need ${NEEDED}.`,
        `Die beiden Karten zählen ${sum}, du brauchst ${NEEDED}.`,
      )
    : null
}

/** Zombies that the last card can kill. */
export const victims = (state: DeadState) =>
  state.at === null
    ? []
    : range(0, ZOMBIES - 1).filter((i) => {
        const { card, open, dead } = state.zombies[i]!
        return (
          open &&
          !dead &&
          doorOf(i) === state.at &&
          killBlocked(card, supportFor(state, i)) === null
        )
      })
export const killed = ({ zombies }: DeadState) => zombies.filter(({ dead }) => dead).length

export function createDead(seed: number, jokers = 2): DeadState {
  const [deck, rng] = shuffle(
    [...cardsOf(range(1, 10)), ...range(1, jokers).map((n) => joker(n))],
    seed,
  )
  const [horde] = shuffle(cardsOf([11, 12, 13]), rng)
  return {
    v: 1,
    jokers,
    cabin: deck.slice(0, SIDE * SIDE).map((card) => [card]),
    zombies: horde.map((card) => ({ card, open: false, dead: false })),
    deck: deck.slice(SIDE * SIDE),
    drawn: null,
    at: null,
    step: 'reveal',
    phase: 'playing',
    end: null,
  }
}

/** The next card. Without one, or without a place for it, the game is lost. */
function draw(state: DeadState) {
  const card = state.deck.shift()
  if (!card) return Object.assign(state, { phase: 'lost', end: 'empty' })
  state.drawn = card
  state.step = 'play'
  if (pilesFor(state, card).length === 0) Object.assign(state, { phase: 'lost', end: 'stuck' })
}

function nextTurn(state: DeadState) {
  state.at = null
  if (state.zombies.some(({ open }) => !open)) state.step = 'reveal'
  else draw(state)
}

export function playDead(current: DeadState, action: DeadAction): MoveResult<DeadState> {
  if (current.phase !== 'playing')
    return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  const state = structuredClone(current)
  switch (action.type) {
    case 'reveal': {
      const zombie = state.zombies[action.zombie]
      if (state.step !== 'reveal')
        return refuse(t('You have already turned one over.', 'Du hast schon einen aufgedeckt.'))
      if (!zombie || zombie.open)
        return refuse(
          t(
            'Choose a zombie that is still face down.',
            'Wähle einen Zombie, der noch verdeckt liegt.',
          ),
        )
      zombie.open = true
      draw(state)
      break
    }
    case 'play': {
      if (state.step !== 'play' || !state.drawn)
        return refuse(t('Turn a zombie over first.', 'Decke zuerst einen Zombie auf.'))
      const pile = state.cabin[action.pile]
      if (!pile)
        return refuse(
          t('That pile is not in the cabin.', 'Dieser Stapel liegt nicht in der Hütte.'),
        )
      if (!fits(state.drawn, topOf(pile)))
        return refuse(
          t('The card does not fit on that pile.', 'Die Karte passt nicht auf diesen Stapel.'),
        )
      pile.push(state.drawn)
      state.drawn = null
      state.at = action.pile
      if (victims(state).length > 0) state.step = 'kill'
      else nextTurn(state)
      break
    }
    case 'kill': {
      if (state.step !== 'kill') return refuse(t('Play a card first.', 'Spiele zuerst eine Karte.'))
      if (action.zombie !== null) {
        if (!victims(state).includes(action.zombie))
          return refuse(t('This attack is too weak.', 'Dieser Angriff ist zu schwach.'))
        state.zombies[action.zombie]!.dead = true
        if (killed(state) === ZOMBIES) return { ok: true, state: { ...state, phase: 'won' } }
      }
      nextTurn(state)
    }
  }
  return { ok: true, state }
}
