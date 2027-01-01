import { z } from 'zod'

import { t } from '#/lib/language'

import { cardSchema, cardsOf, range, refuse, shuffle, type Card, type MoveResult } from './cards'
import { outcome, type DuelRules } from './duel'

const HAND = 10
const GAME_BONUS = 100
/** What a gin, an undercut and every hand you have won bring besides the cards. */
const BONUSES = {
  classic: { gin: 20, undercut: 10, box: 20 },
  high: { gin: 25, undercut: 20, box: 20 },
  equal: { gin: 25, undercut: 25, box: 25 },
}

export const ginOptionsSchema = z.object({
  /** In Oklahoma the first open card sets the limit for knocking. */
  mode: z.enum(['classic', 'oklahoma']).default('classic'),
  bonus: z.enum(['classic', 'high', 'equal']).default('classic'),
  /** Who deals the next hand. With three players it is always the one who has lost. */
  dealer: z.enum(['winner', 'loser', 'turns']).default('winner'),
  /** Nobody turns a card over. Whoever does not deal gets eleven cards and throws one away. */
  eleven: z.boolean().default(false),
  /** The open card may be thrown back at once. */
  putBack: z.boolean().default(false),
  /** The very last discard may be taken to knock. */
  lastChance: z.boolean().default(false),
  /** Against somebody without a point, the whole score of the winner counts double. */
  shutout: z.boolean().default(false),
  /** Oklahoma: after an open ace only gin ends a hand. */
  aceGin: z.boolean().default(false),
  /** Oklahoma: an undercut and a gin count as more hands won. */
  moreBoxes: z.boolean().default(false),
})
export type GinOptions = z.infer<typeof ginOptionsSchema>
export const PLAIN_GIN: GinOptions = ginOptionsSchema.parse({})
export const targetOf = ({ mode }: GinOptions) => (mode === 'oklahoma' ? 150 : 100)

const spreadSchema = z.object({
  seat: z.int(),
  melds: z.array(z.array(cardSchema)),
  deadwood: z.array(cardSchema),
  /** Cards laid on the melds of the player who knocked. */
  laidOff: z.array(cardSchema),
})
export type GinSpread = z.infer<typeof spreadSchema>
export const ginResultSchema = z.object({
  /** Void: two cards were left and nobody had knocked. */
  kind: z.enum(['knock', 'gin', 'undercut', 'void']),
  winner: z.int().nullable(),
  points: z.int(),
  knocker: spreadSchema.nullable(),
  rival: spreadSchema.nullable(),
})
export type GinResult = z.infer<typeof ginResultSchema>

const base = {
  v: z.literal(1),
  options: ginOptionsSchema,
  seats: z.int().min(2).max(3),
  dealer: z.int(),
  /** The two seats that play this hand. With three players the dealer sits out. */
  pair: z.tuple([z.int(), z.int()]),
  turn: z.int(),
  /** `offer`: the first open card may be taken or refused. */
  step: z.enum(['offer', 'draw', 'discard', 'scored']),
  /** Players who refused the first card. After two, the first turn has to use the stock. */
  refused: z.int(),
  /** The card that was just taken from the pile. It cannot go straight back. */
  taken: z.string().nullable(),
  /**
   * The open card may only be taken to knock: the last one of the hand, or your own one that the
   * other player has thrown back.
   */
  onlyKnock: z.enum(['last', 'back']).nullable().default(null),
  /** The most deadwood that may be left when you knock. */
  limit: z.int(),
  /** Oklahoma: a spade on the first open card doubles the hand. */
  double: z.boolean(),
  scores: z.array(z.int()),
  /** Hands won, for the bonus at the end. */
  boxes: z.array(z.int()),
  hands: z.int(),
  result: ginResultSchema.nullable(),
  /** Who has seen the result. */
  ready: z.array(z.boolean()),
  phase: z.enum(['playing', 'over']),
  winner: z.int().nullable(),
}
export const ginSchema = z.object({
  ...base,
  rng: z.int(),
  stock: z.array(cardSchema),
  /** The open card is the last one. */
  pile: z.array(cardSchema),
  cards: z.array(z.array(cardSchema)),
  /** The taken card is the one that was dealt open. Nobody has thrown it away yet. */
  fresh: z.boolean().default(false),
})
export type GinState = z.infer<typeof ginSchema>
export const ginViewSchema = z.object({
  ...base,
  me: z.int(),
  hand: z.array(cardSchema),
  handCounts: z.array(z.int()),
  stockCount: z.int(),
  /** The open card and the one below it. */
  top: cardSchema.nullable(),
  below: cardSchema.nullable(),
})
export type GinView = z.infer<typeof ginViewSchema>

export const ginActionSchema = z.discriminatedUnion('type', [
  /** Takes the open card. */
  z.object({ type: z.literal('take') }),
  z.object({ type: z.literal('refuse') }),
  z.object({ type: z.literal('draw') }),
  z.object({ type: z.literal('discard'), cardId: z.string() }),
  /** Ends the hand with this card face down. */
  z.object({ type: z.literal('knock'), cardId: z.string() }),
  z.object({ type: z.literal('next') }),
])
export type GinAction = z.infer<typeof ginActionSchema>

export const countOf = (card: Card) => Math.min(10, card.rank)
export const totalOf = (cards: readonly Card[]) => cards.reduce((sum, c) => sum + countOf(c), 0)
const byRank = (a: Card, b: Card) => a.rank - b.rank

/** Every set and run that these cards can form. */
function meldsIn(cards: readonly Card[]): Card[][] {
  const melds: Card[][] = []
  for (const rank of range(1, 13)) {
    const same = cards.filter((card) => card.rank === rank)
    if (same.length === 4) melds.push(...same.map((left) => same.filter((c) => c !== left)))
    if (same.length >= 3) melds.push(same)
  }
  for (const suit of new Set(cards.map((card) => card.suit))) {
    const line = cards.filter((card) => card.suit === suit).toSorted(byRank)
    for (let from = 0; from < line.length; from++)
      for (let to = from + 1; to < line.length; to++) {
        if (line[to]!.rank !== line[to - 1]!.rank + 1) break
        if (to - from >= 2) melds.push(line.slice(from, to + 1))
      }
  }
  return melds
}

export interface Arrangement {
  melds: Card[][]
  deadwood: Card[]
}
/** Every way to put melds together that leaves no card in two of them. */
function arrangements(cards: readonly Card[]): Arrangement[] {
  const found: Arrangement[] = []
  const search = (left: readonly Card[], melds: Card[][], options: Card[][]) => {
    found.push({ melds, deadwood: [...left] })
    options.forEach((meld, i) => {
      search(
        left.filter((card) => !meld.includes(card)),
        [...melds, meld],
        options.slice(i + 1).filter((next) => next.every((card) => !meld.includes(card))),
      )
    })
  }
  search(cards, [], meldsIn(cards))
  return found
}
const lightest = <T extends { deadwood: Card[] }>(list: readonly T[]) =>
  list.reduce((best, next) => (totalOf(next.deadwood) < totalOf(best.deadwood) ? next : best))

/** How many cards of the others would fit onto these melds. */
const openings = ({ melds }: Arrangement, own: readonly Card[]) =>
  cardsOf(range(1, 13)).filter(
    (card) =>
      !own.some(({ id }) => id === card.id) && melds.some((meld) => extendsMeld(meld, card)),
  ).length

/** The arrangement with the least deadwood. Of equal ones, others can add the least to it. */
export function arrange(cards: readonly Card[]): Arrangement {
  const all = arrangements(cards)
  const least = totalOf(lightest(all).deadwood)
  const [first, ...rest] = all.filter(({ deadwood }) => totalOf(deadwood) === least)
  return rest.length === 0
    ? first!
    : rest.reduce(
        (best, next) => (openings(next, cards) < openings(best, cards) ? next : best),
        first!,
      )
}
/** What is left when this card is thrown away. */
export const deadwoodWithout = (cards: readonly Card[], card: Card) =>
  totalOf(arrange(cards.filter((c) => c !== card)).deadwood)

const extendsMeld = (meld: readonly Card[], card: Card) => {
  const [first, second] = meld
  if (!first || !second) return false
  if (first.rank === second.rank) return meld.length === 3 && card.rank === first.rank
  return (
    card.suit === first.suit &&
    (card.rank === first.rank - 1 || card.rank === (meld.at(-1)?.rank ?? 0) + 1)
  )
}
const isSet = ([first, second]: readonly Card[]) => first?.rank === second?.rank
/** Lays as much deadwood as possible on the melds of the other player. */
function layOff({ melds, deadwood }: Arrangement, onto: readonly Card[][]) {
  // Runs come first: a card at the end of a run may let the next one follow, a set is just full.
  const targets = onto
    .map((meld) => [...meld])
    .toSorted((a, b) => Number(isSet(a)) - Number(isSet(b)))
  const laidOff: Card[] = []
  let left = deadwood
  for (;;) {
    const meld = targets.find((target) => left.some((c) => extendsMeld(target, c)))
    const card = meld && left.find((c) => extendsMeld(meld, c))
    if (!card) return { melds, deadwood: left, laidOff }
    meld.push(card)
    meld.sort(byRank)
    laidOff.push(card)
    left = left.filter((c) => c !== card)
  }
}

/** Oklahoma needs the open card. */
const hasElevenStart = ({ options }: GinState) => options.eleven && options.mode !== 'oklahoma'

function deal(state: GinState) {
  const [deck, rng] = shuffle(cardsOf(range(1, 13)), state.rng)
  const [first, second] = state.pair
  const cards = range(1, state.seats).map((): Card[] => [])
  // The dealer decides last.
  const turn = first === state.dealer ? second : first
  const oklahoma = state.options.mode === 'oklahoma'
  const open = hasElevenStart(state) ? null : deck.shift()!
  for (const seat of [first, second])
    cards[seat] = deck.splice(0, HAND + (!open && seat === turn ? 1 : 0))
  Object.assign(state, {
    rng,
    cards,
    pile: open ? [open] : [],
    stock: deck,
    turn,
    step: open ? 'offer' : 'discard',
    refused: 0,
    taken: null,
    onlyKnock: null,
    fresh: false,
    limit: !oklahoma || !open ? 10 : state.options.aceGin && open.rank === 1 ? 0 : countOf(open),
    double: oklahoma && open?.suit === 'spades',
    result: null,
    ready: state.ready.map(() => false),
    hands: state.hands + 1,
  } satisfies Partial<GinState>)
}

function create(seed: number, seats: number, options: GinOptions): GinState {
  const [order, rng] = shuffle(range(0, seats - 1), seed)
  return begin(rng, order, options)
}
/** A single hand for two, as part of a larger match. */
export const dealHand = (rng: number, dealer: number) => begin(rng, [dealer, 1 - dealer], PLAIN_GIN)

/** The first one in this order deals. */
function begin(rng: number, order: readonly number[], options: GinOptions): GinState {
  const seats = order.length
  const nobody = order.map(() => 0)
  const state: GinState = {
    v: 1,
    options,
    seats,
    dealer: order[0]!,
    pair: seats === 2 ? [0, 1] : [order[1]!, order[2]!],
    turn: 0,
    step: 'offer',
    refused: 0,
    taken: null,
    onlyKnock: null,
    limit: 10,
    double: false,
    scores: nobody,
    boxes: nobody,
    hands: 0,
    result: null,
    ready: nobody.map(() => false),
    phase: 'playing',
    winner: null,
    rng,
    stock: [],
    pile: [],
    cards: [],
    fresh: false,
  }
  deal(state)
  return state
}

const rivalOf = ({ pair }: Pick<GinState, 'pair'>, seat: number) =>
  pair[0] === seat ? pair[1] : pair[0]

/** Once a hand is scored, everyone looks at it before the next one. */
const turnOf = (state: GinState): number | null =>
  state.phase === 'over' ? null : state.step === 'scored' ? state.ready.indexOf(false) : state.turn

/** With eleven cards dealt, the first turn is only a discard. */
export const isOpening = (
  { step, taken }: Pick<GinState, 'step' | 'taken'>,
  stock: number,
  hasPile: boolean,
) => step === 'discard' && taken === null && !hasPile && stock === 52 - 2 * HAND - 1

/** Could this seat knock with the open card? */
function canKnockWithTop({ cards, pile, limit, options }: GinState, seat: number) {
  const top = pile.at(-1)
  if (!top) return false
  const hand = [...cards[seat]!, top]
  return hand.some(
    (card) => (card !== top || options.putBack) && deadwoodWithout(hand, card) <= limit,
  )
}

function movesOf(state: GinState): GinAction[] {
  if (state.phase === 'over') return []
  const hand = state.cards[state.turn] ?? []
  switch (state.step) {
    case 'offer':
      return [{ type: 'take' }, { type: 'refuse' }]
    case 'draw': {
      if (state.onlyKnock === 'last') return [{ type: 'refuse' }, { type: 'take' }]
      const closed =
        state.refused === 2 ||
        state.pile.length === 0 ||
        (state.onlyKnock === 'back' && !canKnockWithTop(state, state.turn))
      return closed ? [{ type: 'draw' }] : [{ type: 'draw' }, { type: 'take' }]
    }
    case 'discard': {
      const opens = isOpening(state, state.stock.length, state.pile.length > 0)
      const moves: GinAction[] = []
      for (const card of hand) {
        const cardId = card.id
        if (cardId === state.taken && !state.options.putBack) continue
        if (!state.onlyKnock) moves.push({ type: 'discard', cardId })
        if (!opens && deadwoodWithout(hand, card) <= state.limit)
          moves.push({ type: 'knock', cardId })
      }
      return moves
    }
    case 'scored':
      return [{ type: 'next' }]
  }
}

function score(state: GinState, seat: number) {
  const other = rivalOf(state, seat)
  const mine = arrange(state.cards[seat]!)
  const gin = mine.deadwood.length === 0
  const theirs = gin
    ? { ...arrange(state.cards[other]!), laidOff: [] }
    : lightest(arrangements(state.cards[other]!).map((option) => layOff(option, mine.melds)))
  const gap = totalOf(theirs.deadwood) - totalOf(mine.deadwood)
  const kind = gin ? 'gin' : gap > 0 ? 'knock' : 'undercut'
  const winner = kind === 'undercut' ? other : seat
  const { bonus: bonuses, moreBoxes, mode } = state.options
  const bonus = { ...BONUSES[bonuses], knock: 0 }[kind]
  const extra =
    moreBoxes && mode === 'oklahoma'
      ? { gin: 2, undercut: 1, knock: 0 }[kind] * (state.double ? 2 : 1)
      : 0
  const points = (Math.abs(gap) + bonus) * (state.double ? 2 : 1)
  state.result = {
    kind,
    winner,
    points,
    knocker: { seat, ...mine, laidOff: [] },
    rival: { seat: other, ...theirs },
  }
  state.scores = state.scores.map((s, i) => (i === winner ? s + points : s))
  state.boxes = state.boxes.map((n, i) => (i === winner ? n + 1 + extra : n))
  if (state.scores[winner]! < targetOf(state.options)) return
  state.phase = 'over'
  state.winner = winner
}

/** Everything the scorepad adds once a player has reached the target. */
export function finalScore(
  { scores, boxes, winner, options }: Pick<GinState, 'scores' | 'boxes' | 'winner' | 'options'>,
  seat: number,
) {
  const won = seat === winner
  const shutOut = won && scores.every((s, i) => i === winner || s === 0)
  // Either the bonus for the game counts double, or everything.
  const double = shutOut && options.shutout
  const game = won ? GAME_BONUS * (shutOut && !double ? 2 : 1) : 0
  const box = (boxes[seat] ?? 0) * BONUSES[options.bonus].box
  const hands = scores[seat] ?? 0
  return { hands, game, box, double, total: (hands + game + box) * (double ? 2 : 1) }
}

/** Who deals and who plays next. */
function nextHand(state: GinState) {
  const { result, dealer, seats, options } = state
  // A void hand is dealt again by the same player.
  if (result && result.winner !== null) {
    if (seats === 2)
      state.dealer = {
        winner: result.winner,
        loser: 1 - result.winner,
        turns: 1 - dealer,
      }[options.dealer]
    else {
      const loser = rivalOf(state, result.winner)
      state.pair = [result.winner, dealer]
      state.dealer = loser
    }
  }
  deal(state)
}

function reasonFor(state: GinState, action: GinAction) {
  if (action.type === 'knock')
    return t(
      `You may knock with ${state.limit} deadwood or less.`,
      `Klopfen darfst du mit höchstens ${state.limit} Restpunkten.`,
    )
  if (state.onlyKnock && (action.type === 'discard' || action.type === 'take'))
    return t(
      'You may only take this card to knock.',
      'Diese Karte darfst du nur nehmen, um zu klopfen.',
    )
  if (action.type === 'discard')
    return t(
      'You cannot throw back the card you have just taken.',
      'Die Karte, die du gerade genommen hast, darfst du nicht wieder abwerfen.',
    )
  if (state.step === 'discard') return t('Throw a card away first.', 'Wirf zuerst eine Karte ab.')
  if (action.type === 'take')
    return t(
      'You both refused that card. Draw from the stock.',
      'Ihr habt diese Karte beide abgelehnt. Zieh vom Stapel.',
    )
  return t('That is not possible right now.', 'Das geht gerade nicht.')
}

function play(current: GinState, seat: number, action: GinAction): MoveResult<GinState> {
  if (current.phase === 'over') return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  if (current.step === 'scored') {
    if (action.type !== 'next' || current.ready[seat] !== false)
      return refuse(
        t(
          'Wait until everyone has seen the result.',
          'Warte, bis alle das Ergebnis gesehen haben.',
        ),
      )
  } else {
    if (current.turn !== seat) return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
    const legal = movesOf(current).some(
      (move) =>
        move.type === action.type &&
        (!('cardId' in move) || ('cardId' in action && move.cardId === action.cardId)),
    )
    if (!legal) return refuse(reasonFor(current, action))
  }
  const state = structuredClone(current)
  apply(state, seat, action)
  return { ok: true, state }
}

/** Nobody has knocked and the cards are used up. */
function cancel(state: GinState) {
  state.step = 'scored'
  state.onlyKnock = null
  state.result = { kind: 'void', winner: null, points: 0, knocker: null, rival: null }
}

/** Changes the state in place. The move has to be legal. */
function apply(state: GinState, seat: number, action: GinAction) {
  const hand = state.cards[seat]!
  switch (action.type) {
    case 'take': {
      const card = state.pile.pop()!
      hand.push(card)
      state.taken = card.id
      state.fresh = state.step === 'offer'
      state.step = 'discard'
      return
    }
    case 'refuse':
      if (state.onlyKnock) return cancel(state)
      state.refused += 1
      state.turn = rivalOf(state, seat)
      if (state.refused === 2) state.step = 'draw'
      return
    case 'draw':
      hand.push(state.stock.shift()!)
      state.taken = null
      state.onlyKnock = null
      state.step = 'discard'
      return
    case 'discard':
    case 'knock': {
      const card = hand.find(({ id }) => id === action.cardId)!
      // The first open card came from nobody, so nobody has to leave it alone.
      const back = card.id === state.taken && !state.fresh
      state.cards[seat] = hand.filter((c) => c !== card)
      state.taken = null
      state.refused = 0
      state.onlyKnock = null
      if (action.type === 'knock') {
        state.step = 'scored'
        score(state, seat)
        return
      }
      state.pile.push(card)
      state.turn = rivalOf(state, seat)
      state.step = 'draw'
      state.onlyKnock = back ? 'back' : null
      if (state.stock.length > 2) return
      state.onlyKnock = 'last'
      if (!state.options.lastChance || !canKnockWithTop(state, state.turn)) cancel(state)
      return
    }
    case 'next':
      state.ready[seat] = true
      if (state.ready.every(Boolean)) nextHand(state)
  }
}

function viewFor(state: GinState, me: number): GinView {
  const { rng: _rng, fresh: _fresh, stock, pile, cards, ...open } = state
  return {
    ...open,
    me,
    hand: cards[me]!,
    handCounts: cards.map((hand) => hand.length),
    stockCount: stock.length,
    top: pile.at(-1) ?? null,
    below: pile.at(-2) ?? null,
  }
}

export const gin: DuelRules<GinState, GinAction, GinView, GinOptions> = {
  stateSchema: ginSchema,
  actionSchema: ginActionSchema,
  viewSchema: ginViewSchema,
  optionsSchema: ginOptionsSchema,
  seats: [2, 3],
  create,
  turnOf,
  outcomeFor: (state, seat) => outcome(state.phase === 'over', state.winner, seat),
  play,
  viewFor,
  movesOf,
}
