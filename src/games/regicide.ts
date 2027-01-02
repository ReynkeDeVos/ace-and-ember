import { z } from 'zod'

import { t } from '#/lib/language'

import {
  cardSchema,
  cardsOf,
  joker,
  range,
  refuse,
  shuffle,
  type AnyCard,
  type Card,
  type MoveResult,
  type Suit,
} from './cards'

const HAND_SIZE: Record<number, number> = { 1: 8, 2: 7, 3: 6, 4: 5 }
const JESTERS: Record<number, number> = { 1: 0, 2: 0, 3: 1, 4: 2 }
export const SOLO_JESTERS = 2
export const ENEMIES = 12

const playSchema = z.object({ player: z.int(), cards: z.array(cardSchema) })
const eventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('attack'),
    player: z.int(),
    cards: z.array(cardSchema),
    damage: z.int(),
    healed: z.int(),
    drawn: z.int(),
    shield: z.int(),
  }),
  z.object({
    type: z.literal('defeated'),
    player: z.int(),
    enemy: cardSchema,
    exact: z.boolean(),
  }),
  z.object({ type: z.literal('yield'), player: z.int() }),
  z.object({ type: z.literal('jester'), player: z.int() }),
  z.object({ type: z.literal('refill'), player: z.int() }),
  z.object({ type: z.literal('suffered'), player: z.int(), cards: z.array(cardSchema) }),
  z.object({ type: z.literal('blocked'), player: z.int() }),
])
export type RegicideEvent = z.infer<typeof eventSchema>

const phaseSchema = z.enum(['play', 'suffer', 'chooseNext', 'won', 'lost'])
const signalSchema = z.enum(['ready', 'pass'])
export type Signal = z.infer<typeof signalSchema>

export const regicideSchema = z.object({
  v: z.literal(1),
  rng: z.int(),
  hands: z.array(z.array(cardSchema)).min(1).max(4),
  /** Index 0 is the top of the tavern and of the castle. */
  tavern: z.array(cardSchema),
  castle: z.array(cardSchema),
  discard: z.array(cardSchema),
  enemy: cardSchema,
  damage: z.int(),
  /** Everything played against the current enemy, in order. */
  played: z.array(playSchema),
  immunityCancelled: z.boolean(),
  turn: z.int(),
  phase: phaseSchema,
  /** Whether each player yielded on their own last turn. */
  yielded: z.array(z.boolean()),
  jestersUsed: z.int(),
  signals: z.array(signalSchema.nullable()),
  /** What happened in the last move, oldest first. */
  events: z.array(eventSchema),
})
export type RegicideState = z.infer<typeof regicideSchema>

const cardIds = z.array(z.string().max(20)).min(1).max(8)
export const regicideActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('attack'), cardIds }),
  z.object({ type: z.literal('yield') }),
  z.object({ type: z.literal('suffer'), cardIds }),
  z.object({ type: z.literal('refill') }),
  z.object({ type: z.literal('chooseNext'), player: z.int().min(0).max(3) }),
])
export type RegicideAction = z.infer<typeof regicideActionSchema>

/** In the order they come: Jacks, Queens, Kings. */
export const ROYALS = [11, 12, 13].flatMap((rank) => cardsOf([rank]))

/** What one player is allowed to see. The table is drawn from this alone. */
export const regicideViewSchema = regicideSchema
  .omit({ rng: true, hands: true, tavern: true, castle: true })
  .extend({
    me: z.int(),
    hand: z.array(cardSchema),
    handCounts: z.array(z.int()),
    tavernCount: z.int(),
    castleCount: z.int(),
    /** Who is still in the castle. Nobody knows in which order the suits of a rank come. */
    royals: z.array(cardSchema),
  })
export type RegicideView = z.infer<typeof regicideViewSchema>

export function viewFor(state: RegicideState, me: number): RegicideView {
  const { rng: _rng, hands, tavern, castle, ...open } = state
  return {
    ...open,
    me,
    hand: hands[me] ?? [],
    handCounts: hands.map((hand) => hand.length),
    tavernCount: tavern.length,
    castleCount: castle.length,
    royals: ROYALS.filter(({ id }) => castle.some((card) => card.id === id)),
  }
}

/** Attack value of a card, both when played and when discarded against damage. */
export const valueOf = (card: AnyCard) => (card.rank > 10 ? (card.rank - 9) * 5 : card.rank)
export const attackOf = (enemy: Card) => (enemy.rank - 9) * 5
export const healthOf = (enemy: Card) => (enemy.rank - 9) * 10
export const sumOf = (cards: readonly AnyCard[]) => cards.reduce((sum, c) => sum + valueOf(c), 0)
export const maxHand = (players: number) => HAND_SIZE[players] ?? 5

type Board = Pick<RegicideState, 'enemy' | 'played' | 'immunityCancelled'>
export const isImmune = (board: Board, suit: Suit) =>
  board.enemy.suit === suit && !board.immunityCancelled
const suitsOf = (cards: readonly Card[]) => new Set(cards.map((c) => c.suit))

/**
 * Spades are counted from the table instead of being stored, because a Jester makes
 * spades that were played earlier against a spades enemy start to work.
 */
export const shieldOf = (board: Board) =>
  isImmune(board, 'spades')
    ? 0
    : board.played
        .filter((play) => suitsOf(play.cards).has('spades'))
        .reduce((sum, play) => sum + sumOf(play.cards), 0)
export const incomingDamage = (board: Board) => Math.max(0, attackOf(board.enemy) - shieldOf(board))

/**
 * Why these cards cannot be played together, or null when they can. Cards of the same number may add
 * up to `most`.
 */
export function playBlocked(cards: readonly AnyCard[], most = 10): string | null {
  if (cards.length === 0) return t('Choose a card to play.', 'Wähle eine Karte zum Spielen.')
  if (cards.length === 1) return null
  if (cards.some((c) => c.rank === 0))
    return t('The Jester is always played alone.', 'Der Narr wird immer allein gespielt.')
  if (cards.some((c) => c.rank === 1))
    return cards.length === 2
      ? null
      : t(
          'An animal companion joins exactly one other card.',
          'Ein Tiergefährte begleitet genau eine andere Karte.',
        )
  if (cards.some((c) => c.rank !== cards[0]?.rank))
    return t(
      'A combo needs cards of the same number.',
      'Eine Kombo braucht Karten mit derselben Zahl.',
    )
  if (sumOf(cards) > most)
    return t(
      `A combo may add up to ${most} at most.`,
      `Eine Kombo darf zusammen höchstens ${most} ergeben.`,
    )
  return null
}

export interface AttackPreview {
  value: number
  damage: number
  heal: number
  draw: number
  shield: number
  blocked: Suit[]
}
export function previewAttack(board: Board, cards: readonly Card[]): AttackPreview {
  const value = sumOf(cards)
  const suits = [...suitsOf(cards)].filter((s) => s !== null)
  const works = (suit: Suit) => suits.includes(suit) && !isImmune(board, suit)
  return {
    value,
    damage: works('clubs') ? value * 2 : value,
    heal: works('hearts') ? value : 0,
    draw: works('diamonds') ? value : 0,
    shield: works('spades') ? value : 0,
    blocked: suits.filter((suit) => isImmune(board, suit)),
  }
}

/** How many cards lie in the tavern and on the discard pile after an attack. */
export function previewPiles(
  view: Pick<
    RegicideView,
    'discard' | 'tavernCount' | 'handCounts' | 'played' | 'enemy' | 'damage'
  >,
  cards: readonly Card[],
  { heal, draw, damage }: AttackPreview,
): { tavern: number; discard: number } {
  const healed = Math.min(heal, view.discard.length)
  // The cards of the attack have left the hand when everybody draws.
  const places = view.handCounts.reduce(
    (sum, count) => sum + maxHand(view.handCounts.length) - count,
    cards.length,
  )
  const drawn = Math.max(0, Math.min(draw, places, view.tavernCount + healed))
  const left = healthOf(view.enemy) - view.damage - damage
  const played = view.played.reduce((sum, play) => sum + play.cards.length, cards.length)
  return {
    tavern: view.tavernCount + healed - drawn + (left === 0 ? 1 : 0),
    // A royal that falls clears the table of everything that was played against it.
    discard: view.discard.length - healed + (left > 0 ? 0 : played + (left < 0 ? 1 : 0)),
  }
}

/** Yielding needs another player who did not yield on their own last turn, so solo play has none. */
export const canYield = (state: Pick<RegicideState, 'yielded' | 'turn'>) =>
  state.yielded.some((yielded, player) => player !== state.turn && !yielded)

const isSolo = (state: RegicideState) => state.hands.length === 1
const handOf = (state: RegicideState, player = state.turn) => state.hands[player] ?? []
const jesterLeft = (state: RegicideState) => isSolo(state) && state.jestersUsed < SOLO_JESTERS

export function createRegicide(seed: number, players = 1): RegicideState {
  let rng = seed
  const castle: Card[] = []
  for (const rank of [11, 12, 13]) {
    const [cards, next] = shuffle(cardsOf([rank]), rng)
    castle.push(...cards)
    rng = next
  }
  const jesters = range(1, JESTERS[players] ?? 0).map(joker)
  const [tavern, next] = shuffle([...cardsOf(range(1, 10)), ...jesters], rng)
  const hands = Array.from({ length: players }, () => tavern.splice(0, maxHand(players)))
  const [enemy, ...rest] = castle
  return {
    v: 1,
    rng: next,
    hands,
    tavern,
    castle: rest,
    discard: [],
    enemy: enemy!,
    damage: 0,
    played: [],
    immunityCancelled: false,
    turn: 0,
    phase: 'play',
    yielded: hands.map(() => false),
    jestersUsed: 0,
    signals: hands.map(() => null),
    events: [],
  }
}

/** The part of the table that Inferno has as well. */
interface RoyalTable<C> {
  rng: number
  hands: C[][]
  tavern: C[]
  discard: C[]
  turn: number
}
export function setHand<C>(state: Pick<RoyalTable<C>, 'hands'>, player: number, hand: C[]) {
  state.hands = state.hands.map((h, i) => (i === player ? hand : h))
}

function takeFromHand(state: RegicideState, ids: readonly string[]): Card[] | null {
  const hand = handOf(state)
  const cards = hand.filter((c) => ids.includes(c.id))
  if (cards.length !== ids.length) return null
  setHand(
    state,
    state.turn,
    hand.filter((c) => !ids.includes(c.id)),
  )
  return cards
}

/** One card each around the table, until enough are drawn or nobody has room. */
export function drawCards<C>(state: RoyalTable<C>, amount: number, limit: number): number {
  const hands = state.hands.map((hand) => [...hand])
  const tavern = [...state.tavern]
  let drawn = 0
  let player = state.turn
  while (drawn < amount && tavern.length > 0 && hands.some((h) => h.length < limit)) {
    const hand = hands[player]
    if (hand && hand.length < limit) {
      hand.push(tavern.shift()!)
      drawn++
    }
    player = (player + 1) % hands.length
  }
  state.hands = hands
  state.tavern = tavern
  return drawn
}

export function healFromDiscard<C>(state: RoyalTable<C>, amount: number): number {
  const [shuffled, rng] = shuffle(state.discard, state.rng)
  const healed = shuffled.slice(0, amount)
  state.rng = rng
  state.tavern = [...state.tavern, ...healed]
  state.discard = shuffled.slice(amount)
  return healed.length
}

function startTurn(state: RegicideState, player: number) {
  state.turn = player
  state.phase = 'play'
  if (handOf(state).length === 0 && !canYield(state) && !jesterLeft(state)) state.phase = 'lost'
}

function nextPlayer(state: RegicideState) {
  startTurn(state, (state.turn + 1) % state.hands.length)
}

function startSuffering(state: RegicideState) {
  const damage = incomingDamage(state)
  if (damage === 0) {
    state.events.push({ type: 'blocked', player: state.turn })
    nextPlayer(state)
    return
  }
  state.phase = 'suffer'
  if (sumOf(handOf(state)) < damage && !jesterLeft(state)) state.phase = 'lost'
}

function defeatEnemy(state: RegicideState) {
  const exact = state.damage === healthOf(state.enemy)
  const played = state.played.flatMap((play) => play.cards)
  state.events.push({ type: 'defeated', player: state.turn, enemy: state.enemy, exact })
  state.discard = [...state.discard, ...played, ...(exact ? [] : [state.enemy])]
  if (exact) state.tavern = [state.enemy, ...state.tavern]
  const [enemy, ...castle] = state.castle
  if (!enemy) {
    state.phase = 'won'
    return
  }
  state.enemy = enemy
  state.castle = castle
  state.damage = 0
  state.played = []
  state.immunityCancelled = false
  startTurn(state, state.turn)
}

/** An exact hit wins the royal over, so it joins the tavern instead of falling. */
export const royalJoins = (events: readonly RegicideEvent[]) =>
  events.some((event) => event.type === 'defeated' && event.exact)

export const defeatedCount = (state: { phase: string; castleCount: number }) =>
  ENEMIES - state.castleCount - (state.phase === 'won' ? 0 : 1)

export function playRegicide(
  current: RegicideState,
  action: RegicideAction,
): MoveResult<RegicideState> {
  if (current.phase === 'won' || current.phase === 'lost')
    return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  const state: RegicideState = { ...current, events: [] }

  switch (action.type) {
    case 'attack': {
      if (state.phase !== 'play')
        return refuse(t('You cannot attack right now.', 'Du kannst gerade nicht angreifen.'))
      const cards = takeFromHand(state, action.cardIds)
      if (!cards)
        return refuse(t('You do not hold those cards.', 'Diese Karten hast du nicht auf der Hand.'))
      const blocked = playBlocked(cards)
      if (blocked) return refuse(blocked)
      state.yielded = state.yielded.map((y, i) => (i === state.turn ? false : y))
      state.played = [...state.played, { player: state.turn, cards }]

      if (cards[0]?.rank === 0) {
        state.immunityCancelled = true
        state.phase = 'chooseNext'
        state.signals = state.hands.map(() => null)
        state.events.push({ type: 'jester', player: state.turn })
        return { ok: true, state }
      }

      const preview = previewAttack(state, cards)
      // Hearts always resolve before diamonds, so healed cards can be drawn at once.
      const healed = preview.heal ? healFromDiscard(state, preview.heal) : 0
      const drawn = preview.draw ? drawCards(state, preview.draw, maxHand(state.hands.length)) : 0
      state.damage += preview.damage
      state.events.push({
        type: 'attack',
        player: state.turn,
        cards,
        damage: preview.damage,
        healed,
        drawn,
        shield: preview.shield,
      })
      if (state.damage >= healthOf(state.enemy)) defeatEnemy(state)
      else startSuffering(state)
      return { ok: true, state }
    }
    case 'yield': {
      if (state.phase !== 'play')
        return refuse(t('You cannot yield right now.', 'Du kannst gerade nicht passen.'))
      if (!canYield(state))
        return refuse(
          isSolo(state)
            ? t('You cannot yield when you play alone.', 'Allein kannst du nicht passen.')
            : t(
                'Everyone else yielded on their last turn, so you have to play.',
                'Alle anderen haben zuletzt gepasst, also musst du spielen.',
              ),
        )
      state.yielded = state.yielded.map((y, i) => (i === state.turn ? true : y))
      state.events.push({ type: 'yield', player: state.turn })
      startSuffering(state)
      return { ok: true, state }
    }
    case 'suffer': {
      if (state.phase !== 'suffer')
        return refuse(t('There is no damage to take.', 'Es gibt keinen Schaden zu nehmen.'))
      const cards = takeFromHand(state, action.cardIds)
      if (!cards)
        return refuse(t('You do not hold those cards.', 'Diese Karten hast du nicht auf der Hand.'))
      if (sumOf(cards) < incomingDamage(state))
        return refuse(
          t(
            `You need cards worth ${incomingDamage(state)} or more.`,
            `Du brauchst Karten im Wert von mindestens ${incomingDamage(state)}.`,
          ),
        )
      state.discard = [...state.discard, ...cards]
      state.events.push({ type: 'suffered', player: state.turn, cards })
      nextPlayer(state)
      return { ok: true, state }
    }
    case 'refill': {
      if (!jesterLeft(state))
        return refuse(t('You have no Jester left.', 'Du hast keinen Narren mehr.'))
      if (state.phase !== 'play' && state.phase !== 'suffer')
        return refuse(
          t('You cannot use a Jester right now.', 'Du kannst gerade keinen Narren einsetzen.'),
        )
      state.discard = [...state.discard, ...handOf(state)]
      setHand(state, state.turn, [])
      state.jestersUsed += 1
      drawCards(state, maxHand(1), maxHand(1))
      state.events.push({ type: 'refill', player: state.turn })
      if (state.phase === 'play') startTurn(state, state.turn)
      else startSuffering(state)
      return { ok: true, state }
    }
    case 'chooseNext': {
      if (state.phase !== 'chooseNext')
        return refuse(t('There is no player to choose.', 'Es gibt niemanden auszuwählen.'))
      if (action.player >= state.hands.length)
        return refuse(t('That seat is empty.', 'Dieser Platz ist leer.'))
      state.signals = state.hands.map(() => null)
      startTurn(state, action.player)
      return { ok: true, state }
    }
  }
}
