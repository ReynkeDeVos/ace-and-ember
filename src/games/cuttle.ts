import { z } from 'zod'

import { t } from '#/lib/language'

import {
  copyOf,
  cardSchema,
  cardsOf,
  joker,
  range,
  refuse,
  shuffle,
  SUITS,
  type Card,
  type MoveResult,
} from './cards'
import { outcome, type DuelRules } from './duel'

/** The most cards that may be left at the end of a turn. */
export const handLimit = (seats: number) => (seats === 2 ? 8 : 7)

/** So many passes in a row end the game in a draw, whatever the number of players. */
const PASSES = 3

/** A card on the table with the Jacks and Jokers that stole it. Each one names its new holder. */
const placeSchema = z.object({
  card: cardSchema,
  owner: z.int(),
  thieves: z.array(z.object({ card: cardSchema, seat: z.int() })),
})
export type CuttlePlace = z.infer<typeof placeSchema>
const playerSchema = z.object({
  hand: z.array(cardSchema),
  points: z.array(placeSchema),
  /** Kings, Queens and Eights played as glasses. */
  royals: z.array(placeSchema),
})
export type CuttlePlayer = z.infer<typeof playerSchema>
type Field = Pick<CuttlePlayer, 'points' | 'royals'>

const eventSchema = z.object({
  type: z.enum([
    'draw',
    'pass',
    'points',
    'scuttle',
    'royal',
    'steal',
    'oneOff',
    'counter',
    'returned',
    'resolved',
    'fizzled',
    'discard',
    /** From the scrap pile, with a Three. */
    'recover',
  ]),
  seat: z.int(),
  card: cardSchema.nullable(),
  target: cardSchema.nullable(),
})
export type CuttleEvent = z.infer<typeof eventSchema>

/** What has to be decided. `main` is an ordinary turn. */
const stepSchema = z.enum([
  'main',
  'counter',
  'nine',
  'three',
  'reveal',
  'four',
  'five',
  'seven',
  /** Too many cards at the end of the turn: throw some away. */
  'limit',
])

const base = {
  v: z.literal(1),
  seats: z.int().min(2).max(4),
  /** Whose turn it is. */
  turn: z.int(),
  step: stepSchema,
  /** A card on its way that others may still stop. */
  pending: z
    .object({
      card: cardSchema,
      targetId: z.string().nullable(),
      /** Whose hand a Four attacks, or who gets a stolen card. */
      seat: z.int(),
      /** The Twos that were thrown, one at the other. */
      twos: z.array(cardSchema),
      /** Who played the last of these cards. */
      by: z.int(),
      /** Who may still answer it, in order. */
      asked: z.array(z.int()),
    })
    .nullable(),
  /** The cards a Seven or a Four has turned up. */
  shown: z.array(cardSchema),
  scrap: z.array(cardSchema),
  passes: z.int(),
  phase: z.enum(['playing', 'over']),
  /** The seat that reached its goal. Null after a stalemate. */
  winner: z.int().nullable(),
  events: z.array(eventSchema),
}
export const cuttleSchema = z.object({
  ...base,
  rng: z.int(),
  deck: z.array(cardSchema),
  players: z.array(playerSchema),
})
export type CuttleState = z.infer<typeof cuttleSchema>

export const cuttleViewSchema = z.object({
  ...base,
  me: z.int(),
  deckCount: z.int(),
  players: z.array(
    playerSchema.extend({ handCount: z.int(), hand: z.array(cardSchema).nullable() }),
  ),
})
export type CuttleView = z.infer<typeof cuttleViewSchema>

export const cuttleActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('draw') }),
  z.object({ type: z.literal('points'), cardId: z.string() }),
  z.object({ type: z.literal('scuttle'), cardId: z.string(), targetId: z.string() }),
  /** King, Queen or an Eight as glasses. */
  z.object({ type: z.literal('royal'), cardId: z.string() }),
  /** A Jack takes points, a Joker takes a royal. In teams it may go to any player. */
  z.object({
    type: z.literal('steal'),
    cardId: z.string(),
    targetId: z.string(),
    seat: z.int(),
  }),
  z.object({
    type: z.literal('oneOff'),
    cardId: z.string(),
    targetId: z.string().optional(),
    /** Whose hand a Four attacks. */
    seat: z.int().optional(),
  }),
  /** Throws a Two at a one-off effect or a Nine at a royal, or lets it happen. */
  z.object({ type: z.literal('counter'), cardId: z.string().nullable() }),
  /** Answers a Three, a Four or a Five, or throws away what is too much. */
  z.object({ type: z.literal('choose'), cardIds: z.array(z.string()).max(3) }),
])
export type CuttleAction = z.infer<typeof cuttleActionSchema>

/** Points to win by the number of Kings. Three players need fewer. */
const GOALS = [21, 14, 10, 5, 0]
const GOALS_THREE = [14, 9, 5, 0, 0]
const count = (player: Field, rank: number) =>
  player.royals.filter(({ card }) => card.rank === rank).length
export const goalFor = (player: Field, seats: number) =>
  (seats === 3 ? GOALS_THREE : GOALS)[count(player, 13)] ?? 0
export const pointsOf = (player: Field) =>
  player.points.reduce((sum, { card }) => sum + card.rank, 0)
export const hasGlasses = (player: Field) => count(player, 8) > 0

/** Partners sit across from each other at a table of four. */
export const areFoes = (seats: number, a: number, b: number) =>
  seats === 4 ? a % 2 !== b % 2 : a !== b
const foesOf = ({ seats }: { seats: number }, seat: number) =>
  range(1, seats - 1)
    .map((i) => (seat + i) % seats)
    .filter((other) => areFoes(seats, seat, other))

const suitRank = (card: Card) => (card.suit ? SUITS.indexOf(card.suit) : -1)
/** Higher number, or the same number in the higher suit. */
export const beats = (card: Card, target: Card) =>
  card.rank > target.rank || (card.rank === target.rank && suitRank(card) > suitRank(target))
/** The card on top. Only this one can be aimed at. */
export const topOf = ({ card, thieves }: CuttlePlace) => thieves.at(-1)?.card ?? card
/** A Queen guards everything but herself. Two Queens guard each other. */
export const isGuarded = (player: Field, place: CuttlePlace) =>
  count(player, 12) - (place.card.rank === 12 ? 1 : 0) > 0
/**
 * What a Two or a Nine may aim at in one place: the top thief alone, which sets the stolen card free,
 * or the stolen card with every thief on it. A Two never aims at points.
 */
function aimsAt(player: Field, place: CuttlePlace, rank: 2 | 9): Card[] {
  const { card, thieves } = place
  const cards: Card[] = []
  const thief = thieves.at(-1)?.card
  // A stolen Queen still guards the thief on top of her.
  if (thief && count(player, 12) === 0) cards.push(thief)
  const lasts = player.royals.includes(place)
  if ((rank === 9 || lasts) && !isGuarded(player, place)) cards.push(card)
  return cards
}

/** What a Two may scrap and a Joker may take: royals, glasses and the top thief of stolen points. */
export const lastingPlaces = (player: Field) => [
  ...player.royals,
  ...player.points.filter(({ thieves }) => thieves.length > 0),
]
/** A place is named by the stolen card or by the thief on top of it. */
const aimedAt = (place: CuttlePlace, targetId: string | null) =>
  place.card.id === targetId ? place.card : topOf(place)
const allPlaces = (player: Field) => [...player.royals, ...player.points]

const optionsSchema = z.object({
  /** Two players decide whether the Jokers join. With more players they always do. */
  jokers: z.boolean().default(false),
})

function create(
  seed: number,
  seats: number,
  { jokers }: z.infer<typeof optionsSchema>,
): CuttleState {
  const cards = cardsOf(range(1, 13))
  const [deck, rng] = shuffle(seats > 2 || jokers ? [...cards, joker(1), joker(2)] : cards, seed)
  return {
    v: 1,
    seats,
    rng,
    turn: 0,
    step: 'main',
    pending: null,
    shown: [],
    scrap: [],
    passes: 0,
    phase: 'playing',
    winner: null,
    events: [],
    players: range(1, seats).map((n) => ({
      // Of two players, whoever begins holds one card less.
      hand: deck.splice(0, seats === 2 && n === 2 ? 6 : 5),
      points: [],
      royals: [],
    })),
    deck,
  }
}

function turnOf(state: CuttleState): number | null {
  if (state.phase === 'over') return null
  if (state.step === 'counter' || state.step === 'nine')
    return state.pending?.asked[0] ?? state.turn
  if (state.step === 'reveal') return state.pending?.seat ?? state.turn
  return state.turn
}
const outcomeFor = (state: CuttleState, seat: number) =>
  outcome(
    state.phase === 'over',
    state.winner === null || state.seats !== 4 ? state.winner : state.winner % 2,
    state.seats === 4 ? seat % 2 : seat,
  )

/** Finds a place on the table by its card or by the thief on top of it. */
function find(state: CuttleState, id: string) {
  for (const [seat, player] of state.players.entries())
    for (const list of ['points', 'royals'] as const) {
      const place = player[list].find((other) => other.card.id === id || topOf(other).id === id)
      if (place) return { seat, list, place }
    }
  return null
}
function take(state: CuttleState, { seat, list, place }: NonNullable<ReturnType<typeof find>>) {
  const player = state.players[seat]!
  player[list] = player[list].filter((other) => other !== place)
}

/**
 * Lifts a card off the table. What a thief had stolen goes back to its last holder. Whoever lies on
 * the lifted card itself is scrapped.
 */
function lift(state: CuttleState, id: string): Card | null {
  const spot = find(state, id)
  if (!spot) return null
  take(state, spot)
  const { place, list } = spot
  if (place.card.id === id) {
    state.scrap.push(...place.thieves.map((thief) => thief.card))
    return place.card
  }
  const thief = place.thieves.pop()
  if (!thief) return null
  state.players[place.thieves.at(-1)?.seat ?? place.owner]![list].push(place)
  return thief.card
}

function endTurn(state: CuttleState) {
  state.step = 'main'
  state.pending = null
  state.shown = []
  for (let i = 0; i < state.seats; i++) {
    const seat = (state.turn + i) % state.seats
    const player = state.players[seat]!
    if (pointsOf(player) >= goalFor(player, state.seats)) {
      state.phase = 'over'
      state.winner = seat
      return
    }
  }
  if (state.players[state.turn]!.hand.length > handLimit(state.seats)) {
    state.step = 'limit'
    return
  }
  if (state.passes >= PASSES) state.phase = 'over'
  state.turn = (state.turn + 1) % state.seats
}

function drawCards(state: CuttleState, seat: number, amount: number) {
  const { hand } = state.players[seat]!
  for (let i = 0; i < amount; i++) {
    const card = state.deck.shift()
    if (card) hand.push(card)
  }
}

/** Asks everyone who could stop the card, unless all can see that nobody can. */
function ask(state: CuttleState) {
  const { pending } = state
  if (!pending) return
  const { by } = pending
  const guarded = count(state.players[by]!, 12) > 0
  pending.asked = guarded
    ? []
    : foesOf(state, by).filter((seat) => state.players[seat]!.hand.length > 0)
  settle(state)
}
function settle(state: CuttleState) {
  if (state.pending?.asked.length !== 0) return
  if (state.step === 'nine') landRoyal(state)
  else resolve(state)
}

/** A King, Queen, thief or glasses takes effect. */
function landRoyal(state: CuttleState) {
  const { pending, turn } = state
  if (!pending) return
  const { card, targetId, seat } = pending
  const spot = targetId === null ? null : find(state, targetId)
  if (spot) {
    take(state, spot)
    spot.place.thieves.push({ card, seat })
    state.players[seat]![spot.list].push(spot.place)
  } else state.players[turn]!.royals.push({ card, owner: turn, thieves: [] })
  endTurn(state)
}

/** Nobody stops the effect any more. An odd number of Twos has stopped it. */
function resolve(state: CuttleState) {
  const { pending, turn } = state
  if (!pending) return
  const me = state.players[turn]!
  const { card, targetId, twos } = pending
  const stopped = twos.length % 2 === 1
  state.events.push({ type: stopped ? 'fizzled' : 'resolved', seat: turn, card, target: null })
  state.scrap.push(...twos)
  pending.twos = []
  // The Three itself comes to the pile after its effect.
  if (card.rank === 3 && !stopped) {
    state.step = 'three'
    return
  }
  state.scrap.push(card)
  if (stopped) return endTurn(state)
  switch (card.rank) {
    case 1:
      for (const player of state.players) {
        for (const { card: point, thieves } of player.points)
          state.scrap.push(point, ...thieves.map((thief) => thief.card))
        player.points = []
      }
      break
    case 2: {
      const gone = targetId && lift(state, targetId)
      if (gone) state.scrap.push(gone)
      break
    }
    case 4: {
      const rival = state.players[pending.seat]!
      if (rival.hand.length > 2) {
        // With exactly three cards there is nothing to choose.
        state.step = rival.hand.length === 3 ? 'four' : 'reveal'
        if (state.step === 'four') state.shown = [...rival.hand]
        return
      }
      state.scrap.push(...rival.hand)
      rival.hand = []
      break
    }
    case 5:
      if (me.hand.length > 0) {
        state.step = 'five'
        return
      }
      drawCards(state, turn, 3)
      break
    case 6: {
      const stolen: CuttlePlace[] = []
      for (const player of state.players) {
        for (const { card: royal, thieves } of player.royals)
          state.scrap.push(royal, ...thieves.map((thief) => thief.card))
        player.royals = []
        stolen.push(...player.points.filter(({ thieves }) => thieves.length > 0))
        player.points = player.points.filter(({ thieves }) => thieves.length === 0)
      }
      for (const place of stolen) {
        state.scrap.push(...place.thieves.map((thief) => thief.card))
        place.thieves = []
        state.players[place.owner]!.points.push(place)
      }
      break
    }
    case 7:
      state.shown = state.deck.splice(0, 2)
      state.step = 'seven'
      state.pending = null
      // A single card without any use is scrapped.
      if (!sevenIsStuck(state) || state.shown.length !== 1) return
      state.scrap.push(...state.shown)
      break
    case 9: {
      const lifted = targetId && lift(state, targetId)
      if (lifted) state.deck.unshift(lifted)
      break
    }
    default:
  }
  endTurn(state)
}

/** A Three brings back everything but another Three. */
export const returnable = ({ scrap }: Pick<CuttleState, 'scrap'>) =>
  scrap.filter(({ rank }) => rank !== 3)

/** When both cards of a Seven are useless, one is scrapped by choice. */
const sevenIsStuck = (state: CuttleState) =>
  state.step === 'seven' && playsWith(state, state.shown).length === 0

/** All ways to play one of these cards. */
function playsWith(state: CuttleState, cards: readonly Card[]): CuttleAction[] {
  const { turn, seats, players } = state
  const foes = foesOf(state, turn)
  // Of the two cards of a Seven one goes back before the other is played.
  const deck = state.deck.length + Math.max(0, state.shown.length - 1)
  /** Places of the others that may be aimed at. */
  const aims = (from: (player: Field) => CuttlePlace[]) =>
    foes.flatMap((seat) => {
      const player = players[seat]!
      return from(player).filter((place) => !isGuarded(player, place))
    })
  /** Two players and three always steal for themselves, partners may give and take. */
  const steals = (cardId: string, from: (player: Field) => CuttlePlace[]): CuttleAction[] => {
    const gift = (place: CuttlePlace, seat: number): CuttleAction => ({
      type: 'steal',
      cardId,
      targetId: topOf(place).id,
      seat,
    })
    if (seats !== 4) return aims(from).map((place) => gift(place, turn))
    return players.flatMap((player, holder) =>
      from(player)
        .filter((place) => !areFoes(seats, turn, holder) || !isGuarded(player, place))
        .flatMap((place) =>
          range(0, seats - 1)
            .filter((seat) => seat !== holder)
            .map((seat) => gift(place, seat)),
        ),
    )
  }
  return cards.flatMap((card): CuttleAction[] => {
    const cardId = card.id
    const oneOff = { type: 'oneOff', cardId } as const
    const aimed = (rank: 2 | 9) =>
      foes.flatMap((seat) =>
        allPlaces(players[seat]!).flatMap((place) =>
          aimsAt(players[seat]!, place, rank).map(
            ({ id }) => ({ type: 'oneOff', cardId, targetId: id }) as const,
          ),
        ),
      )
    const moves: CuttleAction[] = []
    if (card.rank > 0 && card.rank <= 10) {
      moves.push({ type: 'points', cardId })
      for (const { card: target, thieves } of foes.flatMap((seat) => players[seat]!.points))
        if (beats(card, target))
          moves.push({
            type: 'scuttle',
            cardId,
            targetId: (thieves.at(-1)?.card ?? target).id,
          })
    }
    if (card.rank === 8 || card.rank > 11) moves.push({ type: 'royal', cardId })
    switch (card.rank) {
      case 0:
        moves.push(...steals(cardId, lastingPlaces))
        break
      case 11:
        moves.push(...steals(cardId, (player) => player.points))
        break
      case 1:
      case 6:
        moves.push(oneOff)
        break
      case 2:
        moves.push(...aimed(2))
        break
      case 3:
        // A Seven that still waits for its card is not in the scrap pile yet.
        if (returnable(state.step === 'seven' ? { scrap: state.scrap.slice(0, -1) } : state).length)
          moves.push(oneOff)
        break
      case 4:
        for (const seat of foes) moves.push({ ...oneOff, seat })
        break
      case 5:
      case 7:
        if (deck > 0) moves.push(oneOff)
        break
      case 9:
        moves.push(...aimed(9))
        break
      default:
    }
    return moves
  })
}

function combinations<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]]
  return items.flatMap((item, i) =>
    combinations(items.slice(i + 1), size - 1).map((rest) => [item].concat(rest)),
  )
}
const choices = (cards: readonly Card[], size: number): CuttleAction[] =>
  combinations(cards, size).map((chosen) => ({
    type: 'choose',
    cardIds: chosen.map((card) => card.id),
  }))

function movesOf(state: CuttleState): CuttleAction[] {
  const seat = turnOf(state)
  if (seat === null) return []
  const { hand } = state.players[seat]!
  switch (state.step) {
    case 'main':
      return [{ type: 'draw' }, ...playsWith(state, hand)]
    case 'counter':
    case 'nine': {
      const rank = state.step === 'nine' ? 9 : 2
      return [
        { type: 'counter', cardId: null },
        ...hand
          .filter((card) => card.rank === rank)
          .map((card) => ({ type: 'counter', cardId: card.id }) as const),
      ]
    }
    case 'three':
      return choices(returnable(state), 1)
    case 'reveal':
      return choices(hand, 3)
    case 'four':
      return choices(state.shown, 2)
    case 'five':
      return choices(hand, 1)
    case 'limit':
      return choices(hand, hand.length - handLimit(state.seats))
    case 'seven':
      return sevenIsStuck(state) ? choices(state.shown, 1) : playsWith(state, state.shown)
  }
}

/** Why the chosen move is not possible, in words. */
function reasonFor(state: CuttleState, action: CuttleAction): string {
  if (state.step !== 'main' && state.step !== 'seven')
    return t('That is not the question right now.', 'Darum geht es gerade nicht.')
  if (action.type === 'scuttle')
    return t(
      'Only a higher card can scuttle that one.',
      'Nur eine höhere Karte kann diese versenken.',
    )
  if ('targetId' in action && action.targetId) {
    const spot = find(state, action.targetId)
    const player = spot && state.players[spot.seat]!
    // A stolen Queen guards the thief on her, but not herself.
    if (
      player &&
      (isGuarded(player, spot.place) ||
        (spot.place.card.id !== action.targetId && count(player, 12) > 0))
    )
      return t('A Queen protects that card.', 'Eine Dame schützt diese Karte.')
  }
  return t(
    'That card cannot be played like this now.',
    'So kannst du diese Karte jetzt nicht spielen.',
  )
}

const written = (action: CuttleAction) =>
  JSON.stringify(
    action.type === 'choose'
      ? action.cardIds.toSorted()
      : Object.values(cuttleActionSchema.parse(action)),
  )

function play(current: CuttleState, seat: number, action: CuttleAction): MoveResult<CuttleState> {
  if (current.phase === 'over') return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  if (turnOf(current) !== seat) return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
  const wanted = written(action)
  if (!movesOf(current).some((move) => move.type === action.type && written(move) === wanted))
    return refuse(reasonFor(current, action))
  const state = copyOf(current)
  apply(state, seat, action)
  return { ok: true, state }
}

/** Changes the state in place. The move has to be legal. */
function apply(state: CuttleState, seat: number, action: CuttleAction) {
  const me = state.players[seat]!
  state.events = []
  const tell = (type: CuttleEvent['type'], card: Card | null = null, target: Card | null = null) =>
    state.events.push({ type, seat, card, target })

  if (action.type === 'draw') {
    if (state.deck.length === 0) {
      state.passes += 1
      tell('pass')
    } else {
      drawCards(state, seat, 1)
      state.passes = 0
      tell('draw')
    }
    return endTurn(state)
  }
  if (action.type === 'counter') return answer(state, seat, action.cardId, tell)
  if (action.type === 'choose') return choose(state, seat, action.cardIds)

  // From here on a card is played, from the hand or from the two cards of a Seven.
  state.passes = 0
  const source = state.step === 'seven' ? state.shown : me.hand
  const card = source.find(({ id }) => id === action.cardId)!
  if (state.step === 'seven') state.deck.unshift(...state.shown.filter((c) => c !== card))
  else me.hand = me.hand.filter((c) => c !== card)
  state.shown = []
  const targetId = 'targetId' in action ? (action.targetId ?? null) : null
  const spot = targetId === null ? null : find(state, targetId)
  const send = (step: 'counter' | 'nine', to: number) => {
    state.pending = { card, targetId, seat: to, twos: [], by: seat, asked: [] }
    state.step = step
    // Only partners know the Nine that sends a royal back.
    if (step === 'nine' && state.seats !== 4) landRoyal(state)
    else ask(state)
  }

  switch (action.type) {
    case 'points':
      me.points.push({ card, owner: seat, thieves: [] })
      tell('points', card)
      return endTurn(state)
    case 'scuttle':
      if (spot) {
        take(state, spot)
        state.scrap.push(spot.place.card, ...spot.place.thieves.map((thief) => thief.card))
      }
      state.scrap.push(card)
      tell('scuttle', card, spot?.place.card)
      return endTurn(state)
    case 'royal':
      tell('royal', card)
      return send('nine', seat)
    case 'steal':
      tell('steal', card, spot?.place.card)
      return send('nine', action.seat)
    case 'oneOff':
      tell('oneOff', card, spot && aimedAt(spot.place, targetId))
      return send('counter', action.seat ?? seat)
  }
}

/** A Two against an effect, a Nine against a royal, or nothing. */
function answer(
  state: CuttleState,
  seat: number,
  cardId: string | null,
  tell: (type: CuttleEvent['type'], card: Card, target: Card) => void,
) {
  const { pending } = state
  if (!pending) return
  const me = state.players[seat]!
  const card = me.hand.find(({ id }) => id === cardId)
  if (!card) {
    pending.asked.shift()
    return settle(state)
  }
  me.hand = me.hand.filter((c) => c !== card)
  if (state.step === 'nine') {
    state.scrap.push(card)
    state.players[state.turn]!.hand.push(pending.card)
    tell('returned', card, pending.card)
    return endTurn(state)
  }
  tell('counter', card, pending.twos.at(-1) ?? pending.card)
  pending.twos.push(card)
  pending.by = seat
  ask(state)
}

/** The choice that a Three, a Four, a Five, a useless Seven or a hand too full asks for. */
function choose(state: CuttleState, seat: number, cardIds: string[]) {
  const me = state.players[seat]!
  const chosen = (cards: readonly Card[]) => cards.filter(({ id }) => cardIds.includes(id))
  const rest = (cards: readonly Card[]) => cards.filter(({ id }) => !cardIds.includes(id))
  const tell = (type: CuttleEvent['type'], who: number, cards: readonly Card[]) =>
    state.events.push(...cards.map((card) => ({ type, seat: who, card, target: null })))
  const discard = (who: number, cards: readonly Card[]) => {
    state.scrap.push(...cards)
    tell('discard', who, cards)
  }
  switch (state.step) {
    case 'three':
      tell('recover', seat, chosen(state.scrap))
      me.hand.push(...chosen(state.scrap))
      state.scrap = rest(state.scrap)
      if (state.pending) state.scrap.push(state.pending.card)
      break
    case 'reveal':
      state.shown = chosen(me.hand)
      state.step = 'four'
      return
    case 'four': {
      const victim = state.pending?.seat ?? seat
      const rival = state.players[victim]!
      discard(victim, chosen(rival.hand))
      rival.hand = rest(rival.hand)
      break
    }
    case 'five':
      discard(seat, chosen(me.hand))
      me.hand = rest(me.hand)
      drawCards(state, seat, 3)
      break
    case 'limit':
      discard(seat, chosen(me.hand))
      me.hand = rest(me.hand)
      break
    case 'seven':
      discard(seat, chosen(state.shown))
      state.deck.unshift(...rest(state.shown))
      break
    default:
  }
  endTurn(state)
}

function viewFor(state: CuttleState, me: number): CuttleView {
  const { rng: _rng, deck, players, ...open } = state
  const glasses = hasGlasses(players[me]!)
  // Two players lay their hands open once the deck is empty.
  const allOpen = state.seats === 2 && deck.length === 0
  return {
    ...open,
    me,
    deckCount: deck.length,
    players: players.map(({ hand, points, royals }, seat) => ({
      points,
      royals,
      handCount: hand.length,
      hand: seat === me || allOpen || (glasses && areFoes(state.seats, me, seat)) ? hand : null,
    })),
  }
}

export const cuttle: DuelRules<
  CuttleState,
  CuttleAction,
  CuttleView,
  z.infer<typeof optionsSchema>
> = {
  stateSchema: cuttleSchema,
  actionSchema: cuttleActionSchema,
  viewSchema: cuttleViewSchema,
  optionsSchema,
  seats: [2, 3, 4],
  create,
  turnOf,
  outcomeFor,
  play,
  viewFor,
  movesOf,
}
