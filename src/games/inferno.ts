import { z } from 'zod'

import { t } from '#/lib/language'

import {
  FIVE_SUITS,
  joker,
  range,
  refuse,
  shuffle,
  suitName,
  type AnySuit,
  type MoveResult,
} from './cards'
import type { DuelRules } from './duel'
import { valueOf } from './regicide'

/**
 * Regicide: Inferno. Five guilds against fifteen royals. Stars are mages, who take cards straight out
 * of the tavern. Every turn a discarded card makes the royal stronger.
 */

const HAND_SIZE: Record<number, number> = { 1: 8, 2: 7, 3: 6, 4: 5 }
export const SOLO_JESTERS = 2
/** What a Jester is worth when you play alone. */
export const JESTER_STRENGTH = 8
export const ENEMIES = 15
/** Cards of the same number may add up to this. */
export const MOST_TOGETHER = 12

const cardSchema = z.object({
  id: z.string(),
  rank: z.int().min(0).max(13),
  suit: z.enum(FIVE_SUITS).nullable(),
})
export type InfernoCard = z.infer<typeof cardSchema>

const playSchema = z.object({
  player: z.int(),
  /** With the Jester that it was played with, and with every card that mages have added. */
  cards: z.array(cardSchema),
  /** The suit that a Jester stands for when you play alone. */
  as: z.enum(FIVE_SUITS).optional(),
})
export type Play = z.infer<typeof playSchema>

const eventSchema = z.discriminatedUnion('type', [
  /** Cards are on the table, but the attack does not count yet. */
  z.object({ type: z.literal('formed'), player: z.int(), cards: z.array(cardSchema) }),
  /** Somebody else added cards to the attack. */
  z.object({ type: z.literal('joined'), player: z.int(), cards: z.array(cardSchema) }),
  /** A mage looks at the top of the tavern. */
  z.object({ type: z.literal('looked'), player: z.int(), count: z.int() }),
  z.object({
    type: z.literal('attack'),
    player: z.int(),
    cards: z.array(cardSchema),
    as: z.enum(FIVE_SUITS).optional(),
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
  z.object({ type: z.literal('claimed'), player: z.int() }),
  z.object({
    type: z.literal('suffered'),
    player: z.int(),
    cards: z.array(cardSchema),
    /** The whole hand was given, although it was not worth enough. */
    feigned: z.boolean(),
  }),
  z.object({ type: z.literal('blocked'), player: z.int() }),
  /** The top of the discard pile went over to the enemy. */
  z.object({ type: z.literal('fed'), player: z.int(), card: cardSchema }),
])
export type InfernoEvent = z.infer<typeof eventSchema>

const phaseSchema = z.enum(['play', 'join', 'choose', 'claim', 'suffer', 'won', 'lost'])

export const infernoSchema = z.object({
  v: z.literal(1),
  rng: z.int(),
  hands: z.array(z.array(cardSchema)).min(1).max(4),
  /** Index 0 is the top of the tavern and of the castle. */
  tavern: z.array(cardSchema),
  castle: z.array(cardSchema),
  /** The last card is the top. */
  discard: z.array(cardSchema),
  /** Attacks with a mage end here and never come back. */
  banished: z.array(cardSchema),
  enemy: cardSchema,
  damage: z.int(),
  /** Cards that make the enemy stronger. */
  zone: z.array(cardSchema),
  /** Everything played against the current enemy, in order. */
  played: z.array(playSchema),
  /** The attack that is being made, before it counts. */
  forming: playSchema.nullable(),
  /** Cards from the top of the tavern that only the player of the mage sees. */
  seen: z.array(cardSchema),
  /** A Jester in front of whoever took it. Their next attack ignores immunity. */
  jester: cardSchema.nullable(),
  turn: z.int(),
  phase: phaseSchema,
  /** Who may still add a card to an attack, or take the Jester. */
  waiting: z.array(z.int()),
  /** Whether each player yielded on their own last turn. */
  yielded: z.array(z.boolean()),
  /** Alone: five cards beside the table that can only join an attack, and the Jesters used so far. */
  helpers: z.array(cardSchema),
  jestersUsed: z.int(),
  /** What happened in the last move, oldest first. */
  events: z.array(eventSchema),
})
export type InfernoState = z.infer<typeof infernoSchema>

const cardIds = z.array(z.string().max(20)).min(1).max(8)
/** The suits that a Jester can stand for. */
export const JESTER_SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const
const infernoActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('attack'), cardIds }),
  /** Alone only. */
  z.object({ type: z.literal('jester'), as: z.enum(JESTER_SUITS) }),
  z.object({ type: z.literal('join'), cardIds }),
  z.object({ type: z.literal('claim') }),
  /** Adds no card, or leaves the Jester to the others. */
  z.object({ type: z.literal('pass') }),
  /** The card that a mage adds to the attack. */
  z.object({
    type: z.literal('choose'),
    cardId: z.string().max(20),
    /** Which of the others comes to lie on top of the discard pile. */
    topId: z.string().max(20).optional(),
  }),
  z.object({ type: z.literal('yield') }),
  /** In the order they are discarded. The enemy takes the last one. */
  z.object({ type: z.literal('suffer'), cardIds }),
])
export type InfernoAction = z.infer<typeof infernoActionSchema>

export const card = (rank: number, suit: AnySuit): InfernoCard => ({
  id: `${suit}-${rank}`,
  rank,
  suit,
})
export const deckOf = (ranks: readonly number[], suits: readonly AnySuit[] = FIVE_SUITS) =>
  suits.flatMap((suit) => ranks.map((rank) => card(rank, suit)))
const OTHERS = FIVE_SUITS.filter((suit) => suit !== 'stars')
/** In the order they come. The one of stars is the last of each rank. */
export const ROYALS = [11, 12, 13].flatMap((rank) =>
  deckOf([rank], OTHERS).concat(card(rank, 'stars')),
)

/** What one player is allowed to see. The table is drawn from this alone. */
export const infernoViewSchema = infernoSchema
  .omit({ rng: true, hands: true, tavern: true, castle: true })
  .extend({
    me: z.int(),
    hand: z.array(cardSchema),
    handCounts: z.array(z.int()),
    tavernCount: z.int(),
    castleCount: z.int(),
    /** Who is still in the castle. */
    royals: z.array(cardSchema),
    seenCount: z.int(),
  })
export type InfernoView = z.infer<typeof infernoViewSchema>

export function viewFor(state: InfernoState, me: number): InfernoView {
  const { rng: _rng, hands, tavern, castle, ...open } = state
  return {
    ...open,
    me,
    hand: hands[me] ?? [],
    handCounts: hands.map((hand) => hand.length),
    tavernCount: tavern.length,
    castleCount: castle.length,
    royals: ROYALS.filter(({ id }) => castle.some((other) => other.id === id)),
    seen: me === state.turn ? state.seen : [],
    seenCount: state.seen.length,
    // Somebody is asked, but not who. That a question comes at all tells a little, and saves
    // everybody from being asked after each attack.
    waiting:
      state.phase === 'claim' ? state.waiting : state.waiting.filter((player) => player === me),
  }
}

const strengthOf = (enemy: InfernoCard) => (enemy.rank - 9) * 5
export const healthOf = (enemy: InfernoCard) =>
  (enemy.rank - 9) * 10 + (enemy.suit === 'stars' ? 10 : 0)
export const sumOf = (cards: readonly InfernoCard[]) =>
  cards.reduce((sum, other) => sum + valueOf(other), 0)
export const maxHand = (players: number) => HAND_SIZE[players] ?? 5

type Attack = Pick<Play, 'cards' | 'as'>
/** How much an attack counts for all its powers. */
const valueOfAttack = ({ cards, as }: Attack) => (as ? JESTER_STRENGTH : sumOf(cards))
const suitsOf = ({ cards, as }: Attack) =>
  FIVE_SUITS.filter((suit) => suit === as || cards.some((other) => other.suit === suit))
/** An attack with a Jester ignores what the enemy is immune to, now and later. */
const isFree = ({ cards }: Attack) => cards.some(({ rank }) => rank === 0)
/** Attacks with a mage are banished once the enemy has fallen. */
export const hasMage = ({ cards }: Attack) => cards.some(({ suit }) => suit === 'stars')

type Board = Pick<InfernoState, 'enemy' | 'zone' | 'played' | 'jester'>
/** The royals of stars are immune to the suits in their zone as well. */
export const immunitiesOf = ({ enemy, zone }: Pick<Board, 'enemy' | 'zone'>): AnySuit[] =>
  FIVE_SUITS.filter(
    (suit) =>
      suit === enemy.suit || (enemy.suit === 'stars' && zone.some((other) => other.suit === suit)),
  )
const works = (board: Board, attack: Attack, suit: AnySuit) =>
  suitsOf(attack).includes(suit) && (isFree(attack) || !immunitiesOf(board).includes(suit))

/** Counted from the table, because a royal of stars can become immune to spades played before. */
export const shieldOf = (board: Board) =>
  board.played
    .filter((play) => works(board, play, 'spades'))
    .reduce((sum, play) => sum + valueOfAttack(play), 0)
/** How hard the enemy would hit without any shield. */
export const fullStrength = ({ enemy, zone }: Pick<Board, 'enemy' | 'zone'>) =>
  strengthOf(enemy) + sumOf(zone)
export const incomingDamage = (board: Board) => Math.max(0, fullStrength(board) - shieldOf(board))

/** Why these cards cannot be played together, or null when they can. */
export function playBlocked(cards: readonly InfernoCard[]): string | null {
  if (cards.length === 0) return t('Choose a card to play.', 'Wähle eine Karte zum Spielen.')
  if (cards.length === 1) return null
  if (cards.some(({ rank }) => rank === 0))
    return t('The Jester is always played alone.', 'Der Narr wird immer allein gespielt.')
  if (cards.some(({ rank }) => rank === 1))
    return cards.length === 2
      ? null
      : t(
          'An animal companion joins exactly one other card.',
          'Ein Tiergefährte begleitet genau eine andere Karte.',
        )
  if (cards.some(({ rank }) => rank !== cards[0]?.rank))
    return t(
      'A combo needs cards of the same number.',
      'Eine Kombo braucht Karten mit derselben Zahl.',
    )
  if (sumOf(cards) > MOST_TOGETHER)
    return t(
      `A combo may add up to ${MOST_TOGETHER} at most.`,
      `Eine Kombo darf zusammen höchstens ${MOST_TOGETHER} ergeben.`,
    )
  return null
}

const withoutJester = (cards: readonly InfernoCard[]) => cards.filter(({ rank }) => rank !== 0)
/** Whether these cards can be added to an attack that lies on the table. Animals never can. */
export function canJoin(forming: Attack | null, cards: readonly InfernoCard[]): boolean {
  const own = withoutJester(forming?.cards ?? [])
  if (own.length === 0 || cards.length === 0) return false
  const all = [...own, ...cards]
  return all.every(({ rank }) => rank > 1) && playBlocked(all) === null
}

export interface AttackPreview {
  value: number
  damage: number
  /** How many cards of the tavern a mage may look at. */
  look: number
  heal: number
  draw: number
  shield: number
  blocked: AnySuit[]
}
/** What these cards would do. A Jester in front of the player counts as well. */
export function previewAttack(
  board: Board,
  cards: readonly InfernoCard[],
  as?: AnySuit,
): AttackPreview {
  const attack = { cards: [...cards, ...(board.jester ? [board.jester] : [])], as }
  const value = valueOfAttack(attack)
  const does = (suit: AnySuit) => works(board, attack, suit)
  return {
    value,
    damage: does('clubs') ? value * 2 : value,
    look: does('stars') ? value : 0,
    heal: does('hearts') ? value : 0,
    draw: does('diamonds') ? value : 0,
    shield: does('spades') ? value : 0,
    blocked: suitsOf(attack).filter((suit) => !does(suit)),
  }
}

/** Yielding needs another player who did not yield on their own last turn, so solo play has none. */
export const canYield = ({
  yielded,
  turn,
  jester,
}: Pick<InfernoState, 'yielded' | 'turn' | 'jester'>) =>
  // Whoever took the Jester has to attack.
  jester === null && yielded.some((did, player) => player !== turn && !did)

/** A full hand always satisfies a hit, whether it is worth less or more. */
export const canFeign = (hand: readonly InfernoCard[], players: number) =>
  hand.length >= maxHand(players)

const isSolo = (state: InfernoState) => state.hands.length === 1
const handOf = (state: InfernoState, player = state.turn) => state.hands[player] ?? []
const jesterLeft = (state: InfernoState) => isSolo(state) && state.jestersUsed < SOLO_JESTERS

/** Why these cards do not pay for a hit in this order, or null when they do. */
function paymentBlocked(
  cards: readonly InfernoCard[],
  hand: readonly InfernoCard[],
  need: number,
  players: number,
): string | null {
  if (cards.length === hand.length && canFeign(hand, players)) return null
  if (sumOf(cards.slice(0, -1)) >= need)
    return t('You may not discard more than you need.', 'Du darfst nicht mehr abwerfen als nötig.')
  return sumOf(cards) >= need
    ? null
    : t(
        `You need cards worth ${need} or more.`,
        `Du brauchst Karten im Wert von mindestens ${need}.`,
      )
}

/** The suits of the helpers 2, 3, 4, 5 and 6, each suit once. */
export const helperSuits = z
  .array(z.enum(FIVE_SUITS))
  .length(FIVE_SUITS.length)
  .refine((suits) => new Set(suits).size === suits.length)
export type HelperSuits = z.infer<typeof helperSuits>

/** Who plays alone may choose the helpers. Otherwise chance does. */
export function createInferno(
  seed: number,
  players = 1,
  chosen: HelperSuits | null = null,
): InfernoState {
  let rng = seed
  const mixed = <T>(items: readonly T[]) => {
    const [result, next] = shuffle(items, rng)
    rng = next
    return result
  }
  const castle = [11, 12, 13].flatMap((rank) =>
    mixed(deckOf([rank], OTHERS)).concat(card(rank, 'stars')),
  )
  // Alone, a 2, 3, 4, 5 and 6 of five different suits lie beside the table.
  const helpers =
    players === 1 ? (chosen ?? mixed(FIVE_SUITS)).map((suit, i) => card(i + 2, suit)) : []
  const tavern = mixed([
    ...deckOf(range(1, 10)).filter(({ id }) => !helpers.some((helper) => helper.id === id)),
    ...(players === 1 ? [] : [joker(1)]),
  ])
  const hands = Array.from({ length: players }, () => tavern.splice(0, maxHand(players)))
  const [enemy, ...rest] = castle
  return {
    v: 1,
    rng,
    hands,
    tavern,
    castle: rest,
    discard: [],
    banished: [],
    enemy: enemy!,
    damage: 0,
    zone: [],
    played: [],
    forming: null,
    seen: [],
    jester: null,
    turn: 0,
    phase: 'play',
    waiting: [],
    yielded: hands.map(() => false),
    helpers,
    jestersUsed: 0,
    events: [],
  }
}

function setHand(state: InfernoState, player: number, hand: InfernoCard[]) {
  state.hands = state.hands.map((old, i) => (i === player ? hand : old))
}
/** In the order of the ids. Null when the player does not hold them all. */
function takeFromHand(
  state: InfernoState,
  player: number,
  ids: readonly string[],
): InfernoCard[] | null {
  const hand = handOf(state, player)
  const cards = ids.flatMap((id) => hand.find((other) => other.id === id) ?? [])
  if (cards.length !== ids.length || new Set(ids).size !== ids.length) return null
  setHand(
    state,
    player,
    hand.filter(({ id }) => !ids.includes(id)),
  )
  return cards
}

/** One card each around the table, until enough are drawn or nobody has room. */
function drawCards(state: InfernoState, amount: number): number {
  const limit = maxHand(state.hands.length)
  const hands = state.hands.map((hand) => [...hand])
  const tavern = [...state.tavern]
  let drawn = 0
  let player = state.turn
  while (drawn < amount && tavern.length > 0 && hands.some((hand) => hand.length < limit)) {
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

function healFromDiscard(state: InfernoState, amount: number): number {
  const [shuffled, rng] = shuffle(state.discard, state.rng)
  const healed = shuffled.slice(0, amount)
  state.rng = rng
  state.tavern = [...state.tavern, ...healed]
  state.discard = shuffled.slice(amount)
  return healed.length
}

function startTurn(state: InfernoState, player: number) {
  state.turn = player
  state.phase = 'play'
  if (handOf(state).length === 0 && !canYield(state) && !jesterLeft(state)) state.phase = 'lost'
}

/** The enemy still stands, so it takes the top of the discard pile. */
function endTurn(state: InfernoState) {
  const top = state.discard.at(-1)
  if (top) {
    state.discard = state.discard.slice(0, -1)
    state.zone = [...state.zone, top]
    state.events.push({ type: 'fed', player: state.turn, card: top })
  }
  startTurn(state, (state.turn + 1) % state.hands.length)
}

function startSuffering(state: InfernoState) {
  const damage = incomingDamage(state)
  if (damage === 0) {
    state.events.push({ type: 'blocked', player: state.turn })
    endTurn(state)
    return
  }
  const hand = handOf(state)
  state.phase = sumOf(hand) < damage && !canFeign(hand, state.hands.length) ? 'lost' : 'suffer'
}

/** Alone, a used Jester leaves the game. */
const cardsIn = (plays: Play[]) => plays.flatMap(({ cards, as }) => (as ? [] : cards))

function defeatEnemy(state: InfernoState) {
  const exact = state.damage === healthOf(state.enemy)
  state.events.push({ type: 'defeated', player: state.turn, enemy: state.enemy, exact })
  state.discard = [
    ...state.discard,
    ...(exact ? [] : [state.enemy]),
    ...state.zone,
    ...cardsIn(state.played.filter((play) => !hasMage(play))),
  ]
  state.banished = [...state.banished, ...cardsIn(state.played.filter(hasMage))]
  if (exact) state.tavern = [state.enemy, ...state.tavern]
  state.zone = []
  state.played = []
  const [enemy, ...castle] = state.castle
  if (!enemy) {
    state.phase = 'won'
    return
  }
  state.enemy = enemy
  state.castle = castle
  state.damage = 0
  startTurn(state, state.turn)
}

/** The attack is complete, so everything but the mages has its effect. */
function strike(state: InfernoState, play: Play) {
  state.forming = null
  const { heal, draw, damage, shield } = previewAttack(state, play.cards, play.as)
  // Hearts always resolve before diamonds, so healed cards can be drawn at once.
  const healed = heal ? healFromDiscard(state, heal) : 0
  const drawn = draw ? drawCards(state, draw) : 0
  state.damage += damage
  state.played = [...state.played, play]
  state.events.push({ type: 'attack', ...play, damage, healed, drawn, shield })
  if (state.damage >= healthOf(state.enemy)) defeatEnemy(state)
  else startSuffering(state)
}

/** A mage looks at this many cards. Without one to choose the attack goes on. */
function look(state: InfernoState, play: Play, count: number) {
  const seen = state.tavern.slice(0, count)
  state.tavern = state.tavern.slice(count)
  state.forming = play
  if (withoutJester(seen).length === 0) {
    state.discard = [...state.discard, ...seen]
    strike(state, play)
    return
  }
  state.seen = seen
  state.phase = 'choose'
  state.events.push({ type: 'looked', player: state.turn, count: seen.length })
}

/** Nobody adds a card any more. */
function castSpells(state: InfernoState, play: Play) {
  const { look: count } = previewAttack(state, play.cards, play.as)
  if (count > 0) look(state, play, count)
  else strike(state, play)
}

/** Asks everybody who could add a card, then goes on. */
function askOthers(state: InfernoState, play: Play) {
  state.forming = play
  state.waiting = state.hands.flatMap((hand, player) =>
    player !== state.turn && hand.some((other) => canJoin(play, [other])) ? [player] : [],
  )
  if (state.waiting.length > 0) {
    state.phase = 'join'
    return
  }
  castSpells(state, play)
}

function claim(state: InfernoState, player: number) {
  state.turn = player
  state.waiting = []
  state.phase = 'play'
  state.events.push({ type: 'claimed', player })
}

/**
 * What a mage leaves, in the order it is discarded. The weakest card comes to lie on top, so the enemy
 * gains as little as possible from it, unless the player wants another one there.
 */
export const othersOf = (seen: readonly InfernoCard[], chosen: InfernoCard) =>
  seen.filter((other) => other !== chosen).toSorted((a, b) => valueOf(b) - valueOf(a))

/** What is new since the last look. Whoever passes only lets the move before it go on. */
export function newsOf(
  before: Pick<InfernoView, 'events'> | null | undefined,
  { events }: Pick<InfernoView, 'events'>,
): InfernoEvent[] {
  const old = before?.events ?? []
  const goesOn =
    old.length > 0 &&
    old.length < events.length &&
    JSON.stringify(events.slice(0, old.length)) === JSON.stringify(old)
  return goesOn ? events.slice(old.length) : events
}

/** An exact hit wins the royal over, so it joins the tavern instead of falling. */
export const royalJoins = (events: readonly InfernoEvent[]) =>
  events.some((event) => event.type === 'defeated' && event.exact)

export const defeatedCount = (state: { phase: string; castleCount: number }) =>
  ENEMIES - state.castleCount - (state.phase === 'won' ? 0 : 1)

const isOver = ({ phase }: Pick<InfernoState, 'phase'>) => phase === 'won' || phase === 'lost'
/** Everybody who may decide now. */
export const turnsOf = (state: InfernoState): number[] =>
  isOver(state)
    ? []
    : state.phase === 'join' || state.phase === 'claim'
      ? state.waiting
      : [state.turn]

const notHeld = () =>
  refuse(t('You do not hold those cards.', 'Diese Karten hast du nicht auf der Hand.'))
const notNow = () => refuse(t('You cannot do that right now.', 'Das geht gerade nicht.'))

export function playInferno(
  current: InfernoState,
  player: number,
  action: InfernoAction,
): MoveResult<InfernoState> {
  if (isOver(current)) return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  if (!turnsOf(current).includes(player))
    return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
  const state: InfernoState = {
    ...current,
    // Whoever passes does nothing that could be seen, so the move before it stays the last one.
    events: action.type === 'pass' ? [...current.events] : [],
  }
  const { phase } = state
  const attacks = () => {
    state.yielded = state.yielded.map((did, i) => (i === player ? false : did))
  }

  switch (action.type) {
    case 'attack': {
      if (phase !== 'play') return notNow()
      const helper = state.helpers.find(({ id }) => action.cardIds.includes(id))
      const own = takeFromHand(
        state,
        player,
        action.cardIds.filter((id) => id !== helper?.id),
      )
      if (!own) return notHeld()
      const cards = helper ? [...own, helper] : own
      const blocked = playBlocked(cards)
      if (blocked) return refuse(blocked)
      if (helper) {
        if (!canJoin({ cards: own }, [helper]))
          return refuse(
            t(
              'A helper only joins cards of its own number from your hand.',
              'Ein Helfer schließt sich nur Handkarten mit seiner Zahl an.',
            ),
          )
        state.helpers = state.helpers.filter((other) => other !== helper)
      }
      if (cards[0]?.rank === 0) {
        attacks()
        state.jester = cards[0]
        state.events.push({ type: 'jester', player })
        // The next one in line is asked first. Without a card nobody can attack.
        state.waiting = state.hands
          .map((_, i) => (player + 1 + i) % state.hands.length)
          .filter((other) => handOf(state, other).length > 0)
        state.phase = state.waiting.length > 0 ? 'claim' : 'lost'
        return { ok: true, state }
      }
      attacks()
      const play = { player, cards: state.jester ? [state.jester, ...cards] : cards }
      state.jester = null
      state.events.push({ type: 'formed', player, cards: play.cards })
      askOthers(state, play)
      return { ok: true, state }
    }
    case 'jester': {
      if (phase !== 'play' || !isSolo(state)) return notNow()
      if (!jesterLeft(state))
        return refuse(t('You have no Jester left.', 'Du hast keinen Narren mehr.'))
      state.jestersUsed += 1
      strike(state, { player, cards: [joker(state.jestersUsed)], as: action.as })
      return { ok: true, state }
    }
    case 'join': {
      if (phase !== 'join' || !state.forming) return notNow()
      const cards = takeFromHand(state, player, action.cardIds)
      if (!cards) return notHeld()
      if (!canJoin(state.forming, cards))
        return refuse(
          t(
            `Only cards of the same number fit, up to ${MOST_TOGETHER} together.`,
            `Nur Karten mit derselben Zahl passen dazu, zusammen höchstens ${MOST_TOGETHER}.`,
          ),
        )
      state.events.push({ type: 'joined', player, cards })
      const waiting = new Set(state.waiting.filter((other) => other !== player))
      const play = { ...state.forming, cards: [...state.forming.cards, ...cards] }
      askOthers(state, play)
      // Whoever has answered is not asked again.
      if (state.phase === 'join') {
        state.waiting = state.waiting.filter((other) => waiting.has(other))
        if (state.waiting.length === 0) castSpells(state, play)
      }
      return { ok: true, state }
    }
    case 'pass': {
      if (phase !== 'join' && phase !== 'claim') return notNow()
      state.waiting = state.waiting.filter((other) => other !== player)
      if (state.waiting.length > 0) return { ok: true, state }
      if (phase === 'join' && state.forming) castSpells(state, state.forming)
      // A Jester that nobody wants stays with whoever played it.
      else if (handOf(state).length > 0) claim(state, state.turn)
      else
        claim(
          state,
          state.hands.findIndex((hand) => hand.length > 0),
        )
      return { ok: true, state }
    }
    case 'claim': {
      if (phase !== 'claim') return notNow()
      claim(state, player)
      return { ok: true, state }
    }
    case 'choose': {
      if (phase !== 'choose' || !state.forming) return notNow()
      const chosen = withoutJester(state.seen).find(({ id }) => id === action.cardId)
      if (!chosen) return refuse(t('Choose one of these cards.', 'Wähle eine von diesen Karten.'))
      const rest = othersOf(state.seen, chosen)
      const top = rest.find(({ id }) => id === action.topId)
      if (action.topId !== undefined && !top)
        return refuse(t('Choose one of these cards.', 'Wähle eine von diesen Karten.'))
      if (top) rest.push(...rest.splice(rest.indexOf(top), 1))
      state.discard = [...state.discard, ...rest]
      state.seen = []
      const play = { ...state.forming, cards: [...state.forming.cards, chosen] }
      // Another mage looks again, but only with its own strength.
      if (chosen.suit === 'stars') look(state, play, valueOf(chosen))
      else strike(state, play)
      return { ok: true, state }
    }
    case 'yield': {
      if (phase !== 'play') return notNow()
      if (!canYield(state))
        return refuse(
          isSolo(state)
            ? t('You cannot yield when you play alone.', 'Allein kannst du nicht passen.')
            : state.jester
              ? t(
                  'Whoever takes the Jester has to attack.',
                  'Wer den Narren nimmt, muss angreifen.',
                )
              : t(
                  'Everyone else yielded on their last turn, so you have to play.',
                  'Alle anderen haben zuletzt gepasst, also musst du spielen.',
                ),
        )
      state.yielded = state.yielded.map((did, i) => (i === player ? true : did))
      state.events.push({ type: 'yield', player })
      startSuffering(state)
      return { ok: true, state }
    }
    case 'suffer': {
      if (phase !== 'suffer') return notNow()
      const hand = handOf(state)
      const cards = takeFromHand(state, player, action.cardIds)
      if (!cards) return notHeld()
      const need = incomingDamage(state)
      const blocked = paymentBlocked(cards, hand, need, state.hands.length)
      if (blocked) return refuse(blocked)
      state.discard = [...state.discard, ...cards]
      // Only a full hand may be worth less than the hit, or more than it takes.
      const feigned = sumOf(cards) < need || sumOf(cards.slice(0, -1)) >= need
      state.events.push({ type: 'suffered', player, cards, feigned })
      endTurn(state)
      return { ok: true, state }
    }
  }
}

/** Inferno is played with each other. Its board knows by itself what is possible. */
export const inferno: DuelRules<InfernoState, InfernoAction, InfernoView> = {
  stateSchema: infernoSchema,
  actionSchema: infernoActionSchema,
  viewSchema: infernoViewSchema,
  optionsSchema: z.object({}),
  seats: [2, 3, 4],
  create: (seed, seats) => createInferno(seed, seats),
  turnOf: (state) => turnsOf(state)[0] ?? null,
  turnsOf,
  outcomeFor: ({ phase }) => (phase === 'won' || phase === 'lost' ? phase : null),
  play: playInferno,
  viewFor,
  movesOf: () => [],
}

/** “Stars, Hearts and Spades”. */
export function suitList(suits: readonly AnySuit[]): string {
  const names = suits.map(suitName)
  const last = names.at(-1) ?? ''
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${t('and', 'und')} ${last}` : last
}
