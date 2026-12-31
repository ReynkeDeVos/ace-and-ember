import { z } from 'zod'

import { t } from '#/lib/language'

import {
  cardSchema,
  cardsOf,
  copyOf,
  range,
  refuse,
  shuffle,
  type Card,
  type MoveResult,
  type Suit,
} from './cards'
import { other, outcome, type DuelRules, type Side } from './duel'
import {
  HERO_IDS,
  HEROES,
  NEMESIS_LEVELS,
  NEMESIS_SUITS,
  type Effect,
  type Gift,
  type Need,
  type Ward,
} from './duels-heroes'

const HAND = 5
const ACTIONS = 2

const sideSchema = z.union([z.literal(0), z.literal(1)])
const heroSchema = z.enum(HERO_IDS)
const placedSchema = z.object({
  card: cardSchema,
  /** Under the Cloak of Deception a card counts as whatever fits. */
  wild: z.boolean(),
})
export type Placed = z.infer<typeof placedSchema>

const duelsOptionsSchema = z.object({
  /** The Nemesis follows the rules for one player and has a sheet of its own. */
  rival: z.enum(['hero', 'nemesis']),
  /** Court cards that the Nemesis begins with. */
  start: z.union([z.literal(0), z.literal(2), z.literal(5)]),
})
export type DuelsOptions = z.infer<typeof duelsOptionsSchema>
export const PLAIN_DUEL: DuelsOptions = { rival: 'hero', start: 0 }

const fighterBase = {
  hero: heroSchema.nullable(),
  nemesis: z.boolean(),
  /** How many levels are reached. */
  level: z.int().min(0).max(3),
  /** Cards that wait beside the next level until they are enough. */
  saved: z.array(cardSchema),
}
const fighterSchema = z.object({
  ...fighterBase,
  /** The first item of this turn was free. */
  tricked: z.boolean(),
  deck: z.array(cardSchema),
  hand: z.array(cardSchema),
  /** The last card is on top. */
  wounds: z.array(cardSchema),
  discard: z.array(cardSchema),
  slots: z.array(z.array(placedSchema)).length(4),
  /** Cards that have paid for a level. They are out of the game. */
  spent: z.array(cardSchema),
  /** The Nemesis has shown its hand. */
  open: z.boolean(),
})
export type Fighter = z.infer<typeof fighterSchema>

/** What has just happened, in order, for texts, sounds and pictures. */
const eventSchema = z.object({
  type: z.enum([
    'pick',
    'add',
    'fire',
    'item',
    'save',
    'level',
    'spoil',
    'heal',
    'draw',
    'ward',
    'hit',
    'reveal',
    'mend',
  ]),
  /** Who does it, or who it happens to: `hit`, `ward` and `spoil` name the one who suffers. */
  seat: sideSchema,
  n: z.int(),
  slot: z.int().nullable(),
  cards: z.array(cardSchema),
})
export type DuelsEvent = z.infer<typeof eventSchema>

const base = {
  v: z.literal(1),
  options: duelsOptionsSchema,
  step: z.enum(['pick', 'act', 'defend', 'nemesis']),
  /** Whose turn it is. While `defend` waits, the other side decides. */
  turn: sideSchema,
  actions: z.int(),
  /** Damage on its way, and the ability it comes from. */
  threat: z.object({ damage: z.int(), slot: z.int() }).nullable(),
  events: z.array(eventSchema),
  phase: z.enum(['playing', 'over']),
  winner: sideSchema.nullable(),
}
export const duelsSchema = z.object({
  ...base,
  rng: z.int(),
  /** Abilities that the Nemesis has used in this turn. */
  used: z.array(z.int()),
  players: z.tuple([fighterSchema, fighterSchema]),
})
export type DuelsState = z.infer<typeof duelsSchema>

const shownSchema = z.object({
  ...fighterBase,
  deckCount: z.int(),
  handCount: z.int(),
  woundCount: z.int(),
  /** The wound that a potion would bring back. */
  wound: cardSchema.nullable(),
  discardCount: z.int(),
  /** Nobody else knows what lies under a cloak. */
  slots: z.array(z.array(placedSchema.extend({ card: cardSchema.nullable() }))).length(4),
})
export type DuelsFighter = z.infer<typeof shownSchema>
export const duelsViewSchema = z.object({
  ...base,
  me: sideSchema,
  hand: z.array(cardSchema),
  /** The hand of a Nemesis that has shown it. */
  shown: z.array(cardSchema),
  mine: shownSchema,
  theirs: shownSchema,
})
export type DuelsView = z.infer<typeof duelsViewSchema>

const slotSchema = z.int().min(0).max(3)
const idsSchema = z.array(z.string()).max(52)
export const duelsActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('pick'), hero: heroSchema }),
  /** Adds cards to an ability. `fire` uses it at once. */
  z.object({ type: z.literal('add'), slot: slotSchema, cardIds: idsSchema, fire: z.boolean() }),
  z.object({ type: z.literal('level'), cardIds: idsSchema }),
  /** Clubs: takes a card from an ability of the other side, or a random one from the hand. */
  z.object({
    type: z.literal('bomb'),
    cardId: z.string(),
    slot: slotSchema.nullable(),
    /** Its place in that ability. */
    place: z.int().min(0),
  }),
  /** Spades: another card counts as whatever fits. */
  z.object({
    type: z.literal('cloak'),
    cardId: z.string(),
    wildId: z.string(),
    slot: slotSchema,
    fire: z.boolean(),
  }),
  /** Hearts: the top wound comes back to the hand or to an ability. */
  z.object({
    type: z.literal('potion'),
    cardId: z.string(),
    slot: slotSchema.nullable(),
    fire: z.boolean(),
  }),
  /** Diamonds: throws cards away and draws new ones. */
  z.object({ type: z.literal('crystal'), cardId: z.string(), cardIds: idsSchema }),
  z.object({ type: z.literal('defend'), cardIds: idsSchema }),
  z.object({ type: z.literal('end') }),
  /** The next step of the Nemesis. */
  z.object({ type: z.literal('onward') }),
])
export type DuelsAction = z.infer<typeof duelsActionSchema>

export const ITEM_OF: Record<Suit, 'bomb' | 'crystal' | 'potion' | 'cloak'> = {
  clubs: 'bomb',
  diamonds: 'crystal',
  hearts: 'potion',
  spades: 'cloak',
}
export const totalOf = (cards: readonly Card[]) => cards.reduce((sum, { rank }) => sum + rank, 0)

type Lying = { card: Pick<Card, 'rank' | 'suit'>; wild: boolean }
const groupsOf = (ranks: readonly number[]) =>
  [...new Set(ranks)].map((rank) => ranks.filter((r) => r === rank).length)
/** Do the ranks lie within one row of as many places? An ace is next to a King or a 2. */
const isRun = (ranks: readonly number[], length: number) =>
  new Set(ranks).size === ranks.length &&
  [1, 14].some((ace) => {
    const places = ranks.map((rank) => (rank === 1 ? ace : rank))
    return Math.max(...places) - Math.min(...places) < length
  })
/** Can these cards lie at an ability together? */
export function fits(need: Need, cards: readonly Lying[]): boolean {
  const plain = cards.flatMap(({ card, wild }) => (wild ? [] : [card]))
  if (plain.length <= 1) return true
  const ranks = plain.map(({ rank }) => rank)
  switch (need) {
    case 'suit':
      return new Set(plain.map(({ suit }) => suit)).size === 1
    case 'rank':
      return new Set(ranks).size === 1
    case 'run':
      return isRun(ranks, cards.length)
    case 'house': {
      const [most = 0, less = 0, more] = groupsOf(ranks).toSorted((a, b) => b - a)
      return more === undefined && most <= 3 && less <= 2
    }
  }
}

/** The damage these cards would stop, or null when they cannot be used together. */
export function stoppedBy(
  { by, each }: Ward,
  guard: number,
  cards: readonly Card[],
): number | null {
  if (cards.length === 0) return 0
  const lying = cards.map((card) => ({ card, wild: false }))
  const allowed = {
    alike: () => fits('suit', lying),
    pair: () => cards.length >= 2 && fits('rank', lying),
    run: () => cards.length >= 2 && fits('run', lying),
    high: () => cards.every(({ rank }) => rank >= 10),
    any: () => true,
    clubs: () => cards.every(({ suit }) => suit === 'clubs'),
    diamonds: () => cards.every(({ suit }) => suit === 'diamonds'),
    hearts: () => cards.every(({ suit }) => suit === 'hearts'),
    spades: () => cards.every(({ suit }) => suit === 'spades'),
  }[by]
  return allowed() ? cards.length * each + guard : null
}

type Known = Pick<Fighter, 'hero' | 'nemesis' | 'level'>
const giftsOf = ({ hero, nemesis, level }: Known): Gift[] => {
  if (!hero) return []
  const all = nemesis ? HEROES()[hero].nemesis.gifts : HEROES()[hero].levels.map(({ gift }) => gift)
  return all.slice(0, level)
}
const sumOf = (fighter: Known, type: 'guard' | 'hand' | 'mend') =>
  giftsOf(fighter).reduce((sum, gift) => sum + (gift.type === type ? gift.n : 0), 0)
export const guardOf = (fighter: Known) => sumOf(fighter, 'guard')
export const handOf = (fighter: Known) => HAND + sumOf(fighter, 'hand')
const hasGift = (fighter: Known, type: Gift['type']) =>
  giftsOf(fighter).some((gift) => gift.type === type)
export const wardOf = ({ hero, nemesis }: Known): Ward | null =>
  hero ? (nemesis ? HEROES()[hero].nemesis.ward : HEROES()[hero].ward) : null

/** The ability at one of the four places, the same for a hero and for the Nemesis. */
export function abilityOf({ hero, nemesis }: Pick<Known, 'hero' | 'nemesis'>, slot: number) {
  const sheet = HEROES()[hero ?? 'warden']
  if (!nemesis) return sheet.abilities[slot]!
  const suit = NEMESIS_SUITS[slot] ?? 'clubs'
  return {
    ...sheet.nemesis.abilities[suit],
    need: 'suit' as const,
    bonus: undefined,
    while: undefined,
  }
}
export const mostAt = (fighter: Known, slot: number) =>
  Math.max(...abilityOf(fighter, slot).steps.map(({ at }) => at))

type Slots = readonly (readonly { wild: boolean }[])[]
const whileLying = (
  fighter: Known & { slots: Slots },
  what: 'shield' | 'fury',
  except: number | null,
) =>
  fighter.nemesis
    ? 0
    : fighter.slots.reduce(
        (sum, cards, slot) =>
          sum +
          (cards.length > 0 && slot !== except ? (abilityOf(fighter, slot).while?.[what] ?? 0) : 0),
        0,
      )
const shieldOf = (fighter: Known & { slots: Slots }) => whileLying(fighter, 'shield', null)

/** What an ability does with this many cards, everything added up. Null when it does nothing. */
export function effectAt(
  fighter: Known & { slots: Slots },
  slot: number,
  count: number,
): Effect | null {
  const { steps, bonus = {} } = abilityOf(fighter, slot)
  // The Nemesis can have more cards than it needs.
  const step =
    fighter.nemesis && count > mostAt(fighter, slot)
      ? steps.at(-1)
      : steps.find(({ at }) => at === count)
  if (!step) return null
  const { effect } = step
  const sum = (key: keyof Effect) => (effect[key] ?? 0) + (bonus[key] ?? 0)
  const power = giftsOf(fighter).reduce(
    (all, gift) => all + (gift.type === 'power' && gift.slot === slot ? gift.n : 0),
    0,
  )
  const damage = sum('damage')
  return {
    spoil: sum('spoil'),
    heal: sum('heal'),
    draw: sum('draw'),
    again: sum('again'),
    damage: damage > 0 ? damage + power + whileLying(fighter, 'fury', slot) : 0,
  }
}

const newFighter = (deck: Card[], nemesis: boolean): Fighter => ({
  hero: null,
  nemesis,
  level: 0,
  saved: [],
  tricked: false,
  deck: deck.slice(HAND),
  hand: deck.slice(0, HAND),
  wounds: [],
  discard: [],
  slots: [[], [], [], []],
  spent: [],
  open: false,
})

function create(seed: number, _seats: number, options: DuelsOptions): DuelsState {
  const nemesis = options.rival === 'nemesis'
  const [mine, a] = shuffle(cardsOf(range(1, 13)), seed)
  // Both decks lie on one table, so the same card has another id in the second one.
  const [theirs, b] = shuffle(
    cardsOf(range(1, 13)).map(({ id, rank, suit }) => ({ id: `rival-${id}`, rank, suit })),
    a,
  )
  const [first, rng] = shuffle([0, 1] as const, b)
  const rival = newFighter(theirs, nemesis)
  if (nemesis && options.start > 0) {
    // The court cards come out of its deck before it draws.
    const saved = theirs.filter(({ rank }) => rank > 10).slice(0, options.start)
    const rest = theirs.filter((card) => !saved.includes(card))
    Object.assign(rival, newFighter(rest, true), { saved })
    promote(rival)
  }
  return {
    v: 1,
    options,
    rng,
    step: 'pick',
    // Against the Nemesis the player always begins.
    turn: nemesis ? 0 : first[0]!,
    actions: 0,
    threat: null,
    used: [],
    events: [],
    phase: 'playing',
    winner: null,
    players: [newFighter(mine, false), rival],
  }
}

/** Court cards raise the level of the Nemesis. What is left over counts towards the next one. */
function promote(rival: Fighter) {
  let raised = 0
  while (rival.level < 3 && rival.saved.length >= NEMESIS_LEVELS[rival.level]!) {
    rival.spent.push(...rival.saved.splice(0, NEMESIS_LEVELS[rival.level]))
    rival.level += 1
    raised += 1
  }
  return raised
}

const turnOf = (state: DuelsState): Side | null =>
  state.phase === 'over' ? null : state.step === 'defend' ? other(state.turn) : state.turn

const note = (
  state: DuelsState,
  type: DuelsEvent['type'],
  seat: Side,
  n: number,
  more: Partial<Pick<DuelsEvent, 'slot' | 'cards'>> = {},
) => state.events.push({ type, seat, n, slot: null, cards: [], ...more })

function lose(state: DuelsState, seat: Side) {
  state.phase = 'over'
  state.winner = other(seat)
  state.threat = null
}
/** The next card of a deck. Without one left, the game is lost. */
function fromDeck(state: DuelsState, seat: Side): Card | null {
  const fighter = state.players[seat]
  if (fighter.deck.length === 0) {
    ;[fighter.deck, state.rng] = shuffle(fighter.discard, state.rng)
    fighter.discard = []
  }
  const next = fighter.deck.shift()
  if (!next) lose(state, seat)
  return next ?? null
}
function draw(state: DuelsState, seat: Side, count: number) {
  const fighter = state.players[seat]
  for (let i = 0; i < count; i++) {
    const next = fromDeck(state, seat)
    if (!next) return
    fighter.hand.push(next)
  }
}
function heal(state: DuelsState, seat: Side, count: number, type: 'heal' | 'mend') {
  const { wounds, discard } = state.players[seat]
  const healed = wounds.splice(Math.max(0, wounds.length - count)).toReversed()
  discard.push(...healed)
  if (healed.length > 0) note(state, type, seat, healed.length, { cards: healed })
}
function spoil(state: DuelsState, seat: Side, count: number) {
  const fighter = state.players[seat]
  const [mixed, rng] = shuffle(fighter.hand, state.rng)
  state.rng = rng
  const lost = mixed.slice(0, count)
  if (lost.length === 0) return
  fighter.hand = fighter.hand.filter((card) => !lost.includes(card))
  fighter.discard.push(...lost)
  note(state, 'spoil', seat, lost.length, { cards: lost })
}

/** What is left of the damage after the shield, before anyone defends. */
const landing = (fighter: Fighter, damage: number) => Math.max(0, damage - shieldOf(fighter))

function hurt(state: DuelsState, seat: Side, damage: number) {
  if (damage <= 0) return
  const fighter = state.players[seat]
  const taken: Card[] = []
  for (let i = 0; i < damage; i++) {
    const next = fromDeck(state, seat)
    if (!next) break
    fighter.wounds.push(next)
    taken.push(next)
  }
  note(state, 'hit', seat, damage, { cards: taken })
}
function ward(state: DuelsState, seat: Side, cards: Card[], stopped: number) {
  const fighter = state.players[seat]
  fighter.hand = fighter.hand.filter((card) => !cards.includes(card))
  fighter.discard.push(...cards)
  if (cards.length > 0) note(state, 'ward', seat, stopped, { cards })
}
/** Low cards first, and never more than it takes. */
function nemesisWard(state: DuelsState, seat: Side, damage: number) {
  const rival = state.players[seat]
  if (!rival.open) {
    rival.open = true
    note(state, 'reveal', seat, rival.hand.length, { cards: [...rival.hand] })
  }
  const sheet = wardOf(rival)
  if (!sheet) return 0
  const usable = rival.hand
    .filter((card) => stoppedBy(sheet, 0, [card]) !== null)
    .toSorted((a, b) => a.rank - b.rank)
  const used: Card[] = []
  const stopped = () => (used.length === 0 ? 0 : stoppedBy(sheet, guardOf(rival), used)!)
  while (stopped() < damage && usable.length > 0) used.push(usable.shift()!)
  ward(state, seat, used, Math.min(damage, stopped()))
  return stopped()
}

/** Every way to defend that stops something. */
function wardsOf(fighter: Fighter): { cards: Card[]; stopped: number }[] {
  const sheet = wardOf(fighter)
  if (!sheet) return []
  return subsets(fighter.hand).flatMap((cards) => {
    const stopped = cards.length === 0 ? null : stoppedBy(sheet, guardOf(fighter), cards)
    return stopped === null ? [] : [{ cards, stopped }]
  })
}

/** Carries out an ability. The damage may have to wait until the other side has defended. */
function fire(state: DuelsState, seat: Side, slot: number) {
  const fighter = state.players[seat]
  const cards = fighter.slots[slot]!
  const effect = effectAt(fighter, slot, cards.length)
  if (!effect) return
  note(state, 'fire', seat, cards.length, { slot, cards: cards.map(({ card }) => card) })
  fighter.slots[slot] = []
  if (effect.spoil) spoil(state, other(seat), effect.spoil)
  if (effect.heal) heal(state, seat, effect.heal, 'heal')
  if (effect.draw) {
    draw(state, seat, effect.draw)
    note(state, 'draw', seat, effect.draw)
    if (fighter.nemesis) assign(state, seat)
  }
  if (effect.again) state.actions += effect.again
  // An ability is over before its cards are thrown away, so it never draws them itself.
  fighter.discard.push(...cards.map(({ card }) => card))
  if (effect.damage && state.phase === 'playing') strike(state, other(seat), effect.damage, slot)
}
function strike(state: DuelsState, seat: Side, damage: number, slot: number) {
  const victim = state.players[seat]
  const left = landing(victim, damage)
  if (left === 0) {
    note(state, 'ward', seat, damage)
    return
  }
  if (victim.nemesis) hurt(state, seat, left - nemesisWard(state, seat, left))
  else if (wardsOf(victim).length === 0) hurt(state, seat, left)
  else {
    state.threat = { damage: left, slot }
    state.step = 'defend'
  }
}

/** The Nemesis lays its open hand down: the court to its level, the others to their suit. */
function assign(state: DuelsState, seat: Side) {
  const rival = state.players[seat]
  for (const card of rival.hand)
    if (card.rank > 10 && rival.level < 3) rival.saved.push(card)
    else rival.slots[NEMESIS_SUITS.findIndex((suit) => suit === card.suit)]!.push(lay(card))
  rival.hand = []
  const raised = promote(rival)
  if (raised > 0) note(state, 'level', seat, rival.level)
  // Without a level to reach, the rest of the court fights.
  if (rival.level === 3 && rival.saved.length > 0) {
    rival.hand = rival.saved.splice(0)
    assign(state, seat)
  }
}
const lay = (card: Card, wild = false): Placed => ({ card, wild })
const nextFor = (state: DuelsState, seat: Side) =>
  range(0, 3).find(
    (slot) =>
      !state.used.includes(slot) &&
      effectAt(state.players[seat], slot, state.players[seat].slots[slot]!.length),
  )

function onward(state: DuelsState, seat: Side) {
  const rival = state.players[seat]
  if (rival.hand.length > 0) {
    if (!rival.open)
      note(state, 'reveal', seat, rival.hand.length, {
        cards: [...rival.hand],
      })
    rival.open = true
    assign(state, seat)
    return
  }
  const slot = nextFor(state, seat)
  if (slot === undefined) return
  state.used.push(slot)
  fire(state, seat, slot)
}

/** Goes on once nobody has to decide about damage any more. */
function goOn(state: DuelsState) {
  if (state.phase === 'over' || state.step === 'defend' || state.step === 'pick') return
  const seat = state.turn
  if (state.players[seat].nemesis) {
    if (state.players[seat].hand.length > 0 || nextFor(state, seat) !== undefined) return
  } else if (state.actions > 0) return
  finishTurn(state)
}
function finishTurn(state: DuelsState) {
  const seat = state.turn
  const fighter = state.players[seat]
  draw(state, seat, Math.max(0, handOf(fighter) - fighter.hand.length))
  if (state.phase === 'over') return
  fighter.open = false
  beginTurn(state, other(seat), ACTIONS)
}
function beginTurn(state: DuelsState, seat: Side, actions: number) {
  const fighter = state.players[seat]
  state.turn = seat
  state.used = []
  state.step = fighter.nemesis ? 'nemesis' : 'act'
  state.actions = fighter.nemesis ? 0 : actions + (hasGift(fighter, 'rush') ? 1 : 0)
  fighter.tricked = false
  heal(state, seat, sumOf(fighter, 'mend'), 'mend')
}

/** All ways to choose some of these cards, beginning with none. */
function subsets(cards: readonly Card[]): Card[][] {
  let all: Card[][] = [[]]
  for (const card of cards) all = all.concat(all.map((some) => some.concat(card)))
  return all
}

type Checked = { ok: true } | { ok: false; reason: string }
const fine: Checked = { ok: true }
/** May these cards join an ability, and may it be used then? */
function canAdd(
  fighter: Known & {
    slots: readonly (readonly { card: Card | null; wild: boolean }[])[]
  },
  slot: number,
  added: readonly { card: Card; wild: boolean }[],
  use: boolean,
): Checked {
  const { need } = abilityOf(fighter, slot)
  const all = [...fighter.slots[slot]!, ...added].map(({ card, wild }) => ({
    // A card without a face is under a cloak anyway.
    card: card ?? { rank: 0, suit: null },
    wild,
  }))
  const most = mostAt(fighter, slot)
  if (added.length === 0) return refuse(t('Choose a card first.', 'Wähle zuerst eine Karte.'))
  if (all.length > most)
    return refuse(t(`Only ${most} cards fit there.`, `Dort passen nur ${most} Karten hin.`))
  if (!fits(need, all))
    return refuse(
      t('These cards do not fit together there.', 'Diese Karten passen dort nicht zusammen.'),
    )
  const works = effectAt(fighter, slot, all.length) !== null
  if (use && !works)
    return refuse(
      t('It needs another number of cards.', 'Dafür braucht es eine andere Zahl von Karten.'),
    )
  if (!use && all.length === most)
    return refuse(t('A full ability has to be used.', 'Eine volle Fähigkeit musst du einsetzen.'))
  return fine
}

/** May a bomb take this card? A run must not break. */
const canBomb = (
  fighter: Known & {
    slots: readonly (readonly { card: Card | null; wild: boolean }[])[]
  },
  slot: number,
  place: number,
) => {
  const cards = fighter.slots[slot]!
  const left = cards.filter((_, i) => i !== place)
  return (
    place < cards.length &&
    (abilityOf(fighter, slot).need !== 'run' ||
      fits(
        'run',
        left.map(({ card, wild }) => ({ card: card ?? { rank: 0, suit: null }, wild })),
      ))
  )
}

function movesOf(state: DuelsState): DuelsAction[] {
  const seat = turnOf(state)
  if (seat === null) return []
  const fighter = state.players[seat]
  if (state.step === 'pick')
    return HERO_IDS.filter((id) => state.players.every(({ hero }) => hero !== id)).map((hero) => ({
      type: 'pick',
      hero,
    }))
  if (state.step === 'nemesis') return [{ type: 'onward' }]
  if (state.step === 'defend') {
    const all = wardsOf(fighter)
    // More cards than it takes would be wasted.
    const enough = Math.min(
      ...all.flatMap(({ stopped }) => (stopped >= state.threat!.damage ? [stopped] : [])),
    )
    const wards = all.filter(({ stopped }) => stopped <= enough)
    return [
      { type: 'defend', cardIds: [] },
      ...wards.map(({ cards }) => ({
        type: 'defend' as const,
        cardIds: cards.map(({ id }) => id),
      })),
    ]
  }
  const { hand, wounds, saved } = fighter
  const rival = state.players[other(seat)]
  const moves: DuelsAction[] = []
  const some = subsets(hand).slice(1)
  const uses = (slot: number, added: Placed[]) =>
    [true, false].filter((use) => canAdd(fighter, slot, added, use).ok)
  for (const slot of range(0, 3))
    for (const cards of some)
      for (const use of uses(
        slot,
        cards.map((card) => lay(card)),
      ))
        moves.push({ type: 'add', slot, cardIds: cards.map(({ id }) => id), fire: use })
  const next = fighter.hero && HEROES()[fighter.hero].levels[fighter.level]
  if (next)
    for (const cards of some) {
      const spare = totalOf([...saved, ...cards]) - next.sum
      // Any cards may wait there. The list has them one by one, and all ways to finish.
      if (spare < 0 ? cards.length === 1 : cards.every(({ rank }) => rank > spare))
        moves.push({ type: 'level', cardIds: cards.map(({ id }) => id) })
    }
  for (const card of hand) {
    const { id: cardId } = card
    const rest = hand.filter((c) => c !== card)
    switch (card.suit) {
      case 'clubs':
        if (rival.hand.length > 0) moves.push({ type: 'bomb', cardId, slot: null, place: 0 })
        for (const slot of range(0, 3))
          for (const place of rival.slots[slot]!.keys())
            if (canBomb(rival, slot, place)) moves.push({ type: 'bomb', cardId, slot, place })
        break
      case 'spades':
        for (const slot of range(0, 3))
          for (const wild of rest)
            for (const use of uses(slot, [lay(wild, true)]))
              moves.push({ type: 'cloak', cardId, wildId: wild.id, slot, fire: use })
        break
      case 'hearts': {
        const top = wounds.at(-1)
        if (!top) break
        moves.push({ type: 'potion', cardId, slot: null, fire: false })
        for (const slot of range(0, 3))
          for (const use of uses(slot, [lay(top)]))
            moves.push({ type: 'potion', cardId, slot, fire: use })
        break
      }
      case 'diamonds':
        // Any others may go with it. All ways to choose them would be hundreds.
        moves.push({ type: 'crystal', cardId, cardIds: [] })
        break
      default:
    }
  }
  return [...moves, { type: 'end' }]
}

function play(current: DuelsState, seat: number, action: DuelsAction): MoveResult<DuelsState> {
  if (current.phase === 'over') return refuse(t('This duel is over.', 'Dieses Duell ist vorbei.'))
  if (seat !== turnOf(current)) return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
  const state = copyOf(current)
  state.events = []
  const me: Side = seat === 1 ? 1 : 0
  const fighter = state.players[me]
  /** It is thrown away once it has done its work. */
  let item: Card | null = null
  const done = (): MoveResult<DuelsState> => {
    if (item) fighter.discard.push(item)
    goOn(state)
    return { ok: true, state }
  }

  if (state.step === 'pick') {
    if (action.type !== 'pick')
      return refuse(t('Choose a hero first.', 'Wähle zuerst einen Helden.'))
    // Against the Nemesis you choose for both.
    const rival = state.players[other(me)]
    const who = fighter.hero && rival.nemesis ? other(me) : me
    if (state.players.some(({ hero }) => hero === action.hero))
      return refuse(t('This hero is already taken.', 'Dieser Held ist schon vergeben.'))
    state.players[who].hero = action.hero
    note(state, 'pick', who, 0)
    if (state.players.some(({ hero }) => !hero)) {
      if (!rival.nemesis) state.turn = other(me)
      return { ok: true, state }
    }
    // A Nemesis that begins on a higher level may hold more cards already.
    if (rival.nemesis) draw(state, other(me), handOf(rival) - rival.hand.length)
    // Whoever has chosen first also begins, with one action.
    beginTurn(state, rival.nemesis ? me : other(me), rival.nemesis ? ACTIONS : 1)
    return { ok: true, state }
  }
  if (state.step === 'nemesis') {
    if (action.type !== 'onward')
      return refuse(t('The Nemesis plays now.', 'Jetzt spielt die Nemesis.'))
    onward(state, me)
    return done()
  }
  const take = (ids: readonly string[]) => {
    const cards = fighter.hand.filter(({ id }) => ids.includes(id))
    return ids.length === cards.length ? cards : null
  }
  if (state.step === 'defend') {
    if (action.type !== 'defend')
      return refuse(
        t('Defend first, or take the damage.', 'Wehr dich zuerst, oder nimm den Schaden.'),
      )
    const { damage } = state.threat!
    const cards = take(action.cardIds)
    if (!cards)
      return refuse(t('You do not hold that card.', 'Diese Karte hast du nicht auf der Hand.'))
    const stopped = cards.length === 0 ? 0 : stoppedBy(wardOf(fighter)!, guardOf(fighter), cards)
    if (stopped === null)
      return refuse(
        t('You cannot defend with these cards.', 'Mit diesen Karten kannst du dich nicht wehren.'),
      )
    state.threat = null
    state.step = state.players[state.turn].nemesis ? 'nemesis' : 'act'
    ward(state, me, cards, Math.min(stopped, damage))
    hurt(state, me, damage - stopped)
    return done()
  }

  const leave = (cards: readonly Card[]) => {
    fighter.hand = fighter.hand.filter((card) => !cards.includes(card))
  }
  /** An item costs an action, unless it is the first of the turn for someone with that gift. */
  const useItem = (card: Card) => {
    item = card
    leave([card])
    note(state, 'item', me, card.rank, { cards: [card] })
    if (hasGift(fighter, 'trick') && !fighter.tricked) fighter.tricked = true
    else state.actions -= 1
  }
  const put = (slot: number, added: Placed[], use: boolean) => {
    fighter.slots[slot]!.push(...added)
    note(state, 'add', me, added.length, {
      slot,
      cards: added.flatMap(({ card, wild }) => (wild ? [] : [card])),
    })
    if (use) fire(state, me, slot)
  }
  const itemOf = (cardId: string, suit: Suit) =>
    take([cardId])?.find((card) => card.suit === suit) ?? null

  switch (action.type) {
    case 'add': {
      const cards = take(action.cardIds)
      if (!cards)
        return refuse(t('You do not hold that card.', 'Diese Karte hast du nicht auf der Hand.'))
      const added = cards.map((card) => lay(card))
      const allowed = canAdd(fighter, action.slot, added, action.fire)
      if (!allowed.ok) return allowed
      state.actions -= 1
      leave(cards)
      put(action.slot, added, action.fire)
      return done()
    }
    case 'level': {
      const cards = take(action.cardIds)
      const next = HEROES()[fighter.hero!].levels[fighter.level]
      if (!cards)
        return refuse(t('You do not hold that card.', 'Diese Karte hast du nicht auf der Hand.'))
      if (!next) return refuse(t('You have reached every level.', 'Du hast alle Stufen erreicht.'))
      if (cards.length === 0) return refuse(t('Choose a card first.', 'Wähle zuerst eine Karte.'))
      state.actions -= 1
      leave(cards)
      fighter.saved.push(...cards)
      if (totalOf(fighter.saved) < next.sum) {
        note(state, 'save', me, cards.length, { cards })
        return done()
      }
      // What is too much is lost.
      fighter.spent.push(...fighter.saved.splice(0))
      fighter.level += 1
      if (next.gift.type === 'rush') state.actions += 1
      note(state, 'level', me, fighter.level, { cards })
      return done()
    }
    case 'bomb': {
      const thrown = itemOf(action.cardId, 'clubs')
      const rival = state.players[other(me)]
      if (!thrown)
        return refuse(t('A bomb needs a card of clubs.', 'Eine Bombe braucht eine Kreuzkarte.'))
      if (action.slot === null) {
        if (rival.hand.length === 0) return refuse(t('That hand is empty.', 'Diese Hand ist leer.'))
        useItem(thrown)
        spoil(state, other(me), 1)
        return done()
      }
      if (!canBomb(rival, action.slot, action.place))
        return refuse(t('That card holds a run together.', 'Diese Karte hält eine Folge zusammen.'))
      useItem(thrown)
      const [hit] = rival.slots[action.slot]!.splice(action.place, 1)
      rival.discard.push(hit!.card)
      note(state, 'spoil', other(me), 1, { slot: action.slot, cards: [hit!.card] })
      return done()
    }
    case 'cloak': {
      const thrown = itemOf(action.cardId, 'spades')
      const wild = action.wildId === action.cardId ? null : take([action.wildId])?.[0]
      if (!thrown)
        return refuse(t('A cloak needs a card of spades.', 'Ein Umhang braucht eine Pikkarte.'))
      if (!wild)
        return refuse(t('Choose another card to hide.', 'Wähle eine andere Karte zum Verbergen.'))
      const allowed = canAdd(fighter, action.slot, [lay(wild, true)], action.fire)
      if (!allowed.ok) return allowed
      useItem(thrown)
      leave([wild])
      put(action.slot, [lay(wild, true)], action.fire)
      return done()
    }
    case 'potion': {
      const thrown = itemOf(action.cardId, 'hearts')
      const top = fighter.wounds.at(-1)
      if (!thrown)
        return refuse(t('A potion needs a card of hearts.', 'Ein Trank braucht eine Herzkarte.'))
      if (!top) return refuse(t('You have no wounds.', 'Du hast keine Wunden.'))
      if (action.slot !== null) {
        const allowed = canAdd(fighter, action.slot, [lay(top)], action.fire)
        if (!allowed.ok) return allowed
      }
      useItem(thrown)
      fighter.wounds.pop()
      if (action.slot === null) {
        fighter.hand.push(top)
        note(state, 'heal', me, 1, { cards: [top] })
      } else {
        note(state, 'heal', me, 1, { cards: [top] })
        put(action.slot, [lay(top)], action.fire)
      }
      return done()
    }
    case 'crystal': {
      const thrown = itemOf(action.cardId, 'diamonds')
      const cards = action.cardIds.includes(action.cardId) ? null : take(action.cardIds)
      if (!thrown)
        return refuse(
          t('A crystal needs a card of diamonds.', 'Ein Kristall braucht eine Karokarte.'),
        )
      if (!cards)
        return refuse(t('You do not hold that card.', 'Diese Karte hast du nicht auf der Hand.'))
      useItem(thrown)
      leave(cards)
      fighter.discard.push(...cards)
      const missing = handOf(fighter) - fighter.hand.length
      if (missing > 0) {
        draw(state, me, missing)
        note(state, 'draw', me, missing)
      }
      return done()
    }
    case 'end':
      state.actions = 0
      return done()
    default:
      return refuse(t('That is not possible now.', 'Das geht gerade nicht.'))
  }
}

function show(fighter: Fighter, mine: boolean): DuelsFighter {
  const { hero, nemesis, level, saved, deck, hand, wounds, discard, slots } = fighter
  return {
    hero,
    nemesis,
    level,
    saved,
    deckCount: deck.length,
    handCount: hand.length,
    woundCount: wounds.length,
    wound: wounds.at(-1) ?? null,
    discardCount: discard.length,
    slots: slots.map((cards) =>
      cards.map(({ card, wild }) => ({ card: wild && !mine ? null : card, wild })),
    ),
  }
}

function viewFor(state: DuelsState, seat: number): DuelsView {
  const me: Side = seat === 1 ? 1 : 0
  const { rng: _rng, used: _used, players, ...open } = state
  const rival = players[other(me)]
  return {
    ...open,
    me,
    hand: players[me].hand,
    shown: rival.nemesis && rival.open ? rival.hand : [],
    mine: show(players[me], true),
    theirs: show(rival, false),
  }
}

export const duels: DuelRules<DuelsState, DuelsAction, DuelsView, DuelsOptions> = {
  stateSchema: duelsSchema,
  actionSchema: duelsActionSchema,
  viewSchema: duelsViewSchema,
  optionsSchema: duelsOptionsSchema,
  seats: [2],
  create,
  turnOf,
  outcomeFor: (state, seat) => outcome(state.phase === 'over', state.winner, seat),
  play,
  viewFor,
  movesOf,
}
