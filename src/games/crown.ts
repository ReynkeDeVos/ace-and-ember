import { z } from 'zod'

import { t } from '#/lib/language'

import {
  card,
  cardSchema,
  cardsOf,
  copyOf,
  drawOne,
  range,
  refuse,
  shuffle,
  SUITS,
  type Card,
  type MoveResult,
} from './cards'
import { other, outcome, type DuelRules, type Side } from './duel'

export const ZONES = ['attack', 'defense', 'spell', 'corruption'] as const
export type Zone = (typeof ZONES)[number]
/** Health of Jack, Queen and King. Also the cards they draw and what makes them corrupt. */
export const VITALITY = [3, 4, 5]

const sideSchema = z.union([z.literal(0), z.literal(1)])
const placedSchema = z.object({
  attack: z.array(cardSchema),
  defense: z.array(cardSchema),
  spell: z.array(cardSchema),
})
export type Placed = z.infer<typeof placedSchema>

const publicSchema = z.object({
  suit: z.enum(SUITS),
  /** 0 is the Jack, 1 the Queen, 2 the King. */
  royal: z.int().min(0).max(2),
  damage: z.int(),
  /** The stacks that stay from round to round, lowest card first. */
  weapons: z.array(cardSchema),
  armor: z.array(cardSchema),
  /** Turned corrupt: no card may go into corruption, and two are thrown away at the end. */
  corrupt: z.boolean(),
})
const playerSchema = publicSchema.extend({
  hand: z.array(cardSchema),
  placed: placedSchema,
  /** Siphoned cards came straight from the deck. Nobody has seen them. */
  corruption: z.array(z.object({ card: cardSchema, secret: z.boolean() })),
})
export type CrownPlayer = z.infer<typeof playerSchema>

/** What one side did in the last round, for everybody to see. */
const reportSchema = z.object({
  placed: placedSchema,
  weapons: z.array(cardSchema),
  armor: z.array(cardSchema),
  strength: z.int(),
  block: z.int(),
  /** Health this side has lost. */
  lost: z.int(),
  drew: z.int(),
  siphoned: z.int(),
  /** Its own equipment that a spell of the other side has destroyed. */
  shattered: z.array(cardSchema),
  /** The royal that fell, by its number. */
  fallen: z.int().nullable(),
  turnedCorrupt: z.boolean(),
})
export type CrownReport = z.infer<typeof reportSchema>

export const crownOptionsSchema = z.object({
  /** The advanced rule: a royal may step down for cards while the other side has a higher one. */
  standAside: z.boolean().default(false),
})
export type CrownOptions = z.infer<typeof crownOptionsSchema>
export const PLAIN_CROWN: CrownOptions = { standAside: false }

const base = {
  v: z.literal(1),
  ...crownOptionsSchema.shape,
  /** Royals that stood aside after the last round, until the other side places a card. */
  stepped: z.array(z.object({ side: sideSchema, royal: z.int(), drew: z.int() })).default([]),
  round: z.int(),
  /** Holds the Jester: begins a round when both hands are equal. */
  jester: sideSchema,
  turn: sideSchema,
  /** Aside: between two rounds, `turn` may let its royal stand aside. */
  phase: z.enum(['playing', 'aside', 'over']),
  winner: sideSchema.nullable(),
  report: z.tuple([reportSchema, reportSchema]).nullable(),
}
export const crownSchema = z.object({
  ...base,
  rng: z.int(),
  deck: z.array(cardSchema),
  discard: z.array(cardSchema),
  players: z.tuple([playerSchema, playerSchema]),
})
export type CrownState = z.infer<typeof crownSchema>

export const crownViewSchema = z.object({
  ...base,
  me: sideSchema,
  deckCount: z.int(),
  discardCount: z.int(),
  mine: playerSchema
    .omit({ corruption: true })
    .extend({ corruption: z.array(cardSchema.nullable()) }),
  theirs: publicSchema.extend({
    handCount: z.int(),
    placed: z.object({ attack: z.int(), defense: z.int(), spell: z.int() }),
    corruption: z.int(),
  }),
})
export type CrownView = z.infer<typeof crownViewSchema>

export const crownActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('place'), cardId: z.string(), zone: z.enum(ZONES) }),
  /** The answer to whether the royal stands aside. */
  z.object({ type: z.literal('aside'), go: z.boolean() }),
])
export type CrownAction = z.infer<typeof crownActionSchema>

const ranks = [11, 12, 13]
export const royalCard = (player: Pick<CrownPlayer, 'suit' | 'royal'>) =>
  card(ranks[player.royal] ?? 11, player.suit)
export const vitalityOf = ({ royal }: Pick<CrownPlayer, 'royal'>) => VITALITY[royal] ?? 3
/** Cards a royal brings when it stands aside. */
export const asideCards = (player: Pick<CrownPlayer, 'royal' | 'damage'>) =>
  2 * (vitalityOf(player) - player.damage)
/** Cards that are thrown away at the end of placing. */
export const keepOf = ({ corrupt }: Pick<CrownPlayer, 'corrupt'>) => (corrupt ? 2 : 1)

const emptyPlaced = (): Placed => ({ attack: [], defense: [], spell: [] })
const highest = (stack: readonly Card[]) => Math.max(0, ...stack.map((c) => c.rank))
/** The highest card plus one for each card below it. */
export const stackValue = (stack: readonly Card[]) =>
  stack.length === 0 ? 0 : highest(stack) + stack.length - 1
const has = (stack: readonly Card[], rank: number) => stack.some((c) => c.rank === rank)
const bySuit = (cards: readonly Card[], suit: Card['suit']) => cards.filter((c) => c.suit === suit)

/** New cards of the right suit break every higher card that is already there. */
export function growStack(stack: readonly Card[], added: readonly Card[]): Card[] {
  const lowest = Math.min(...added.map((c) => c.rank))
  return [...stack.filter((c) => c.rank <= lowest), ...added].toSorted((a, b) => a.rank - b.rank)
}

/** Strength or block of a zone. A heart with the number of a card in the stack counts twice. */
export const zoneValue = (stack: readonly Card[], placed: readonly Card[]) =>
  stackValue(stack) +
  bySuit(placed, 'hearts').reduce((sum, c) => sum + c.rank * (has(stack, c.rank) ? 2 : 1), 0)
const diamondPower = (stack: readonly Card[], placed: readonly Card[]) =>
  bySuit(placed, 'diamonds').reduce((sum, c) => sum + (has(stack, c.rank) ? 2 : 1), 0)

/** A spell only works when its suit was cast once. */
const spellOf = (placed: Placed, suit: Card['suit']) => {
  const cards = bySuit(placed.spell, suit)
  return cards.length === 1 ? cards[0]! : null
}

const newPlayer = (suit: CrownPlayer['suit'], hand: Card[]): CrownPlayer => ({
  suit,
  royal: 0,
  damage: 0,
  weapons: [],
  armor: [],
  corrupt: false,
  hand,
  placed: emptyPlaced(),
  corruption: [],
})

function create(seed: number, _seats: number, { standAside }: CrownOptions): CrownState {
  const [suits, a] = shuffle(SUITS, seed)
  const [deck, b] = shuffle(cardsOf(range(1, 10)), a)
  const [first, rng] = shuffle([0, 1] as const, b)
  return {
    v: 1,
    standAside,
    stepped: [],
    rng,
    round: 1,
    jester: first[0]!,
    turn: first[0]!,
    phase: 'playing',
    winner: null,
    report: null,
    players: [newPlayer(suits[0]!, deck.slice(0, 3)), newPlayer(suits[1]!, deck.slice(3, 6))],
    deck: deck.slice(6),
    discard: [],
  }
}

const turnOf = (state: CrownState): Side | null => (state.phase === 'over' ? null : state.turn)

function movesOf(state: CrownState): CrownAction[] {
  if (state.phase === 'over') return []
  if (state.phase === 'aside') return [true, false].map((go) => ({ type: 'aside', go }))
  const { hand, corrupt } = state.players[state.turn]
  return hand.flatMap(({ id }) =>
    ZONES.filter((zone) => zone !== 'corruption' || !corrupt).map((zone) => ({
      type: 'place' as const,
      cardId: id,
      zone,
    })),
  )
}

function drawTo(state: CrownState, player: CrownPlayer, count: number) {
  for (let i = 0; i < count; i++) {
    const next = drawOne(state)
    if (next) player.hand.push(next)
  }
}

/** Whoever holds more cards places. With equal hands they take turns. */
function nextToPlace(state: CrownState, last: Side | null): Side | null {
  const free = ([0, 1] as const).map((side) => {
    const player = state.players[side]
    return player.hand.length - keepOf(player) > 0
  })
  if (!free[0] && !free[1]) return null
  if (!free[0]) return 1
  if (!free[1]) return 0
  const [a, b] = [state.players[0].hand.length, state.players[1].hand.length]
  if (a !== b) return a > b ? 0 : 1
  return last === null ? state.jester : other(last)
}

function beginRound(state: CrownState) {
  const [a, b] = state.players
  // Equal hands pass the Jester, except in the very first round.
  if (a.hand.length === b.hand.length) state.jester = other(state.jester)
  const first = nextToPlace(state, null)
  if (first === null) resolveRound(state)
  else state.turn = first
}

/** The next royal steps in without the equipment of the last one. */
function nextRoyal(state: CrownState, player: CrownPlayer) {
  state.discard.push(...player.weapons, ...player.armor)
  player.weapons = []
  player.armor = []
  player.royal += 1
  player.damage = 0
}

/** Before new cards are drawn, the side with the lower royal may let it stand aside. */
function endRound(state: CrownState) {
  const [a, b] = state.players
  if (state.standAside && a.royal !== b.royal) {
    state.phase = 'aside'
    // That was for the last round. The new one is not decided yet.
    a.corrupt = b.corrupt = false
    state.turn = a.royal < b.royal ? 0 : 1
  } else drawCards(state)
}

function drawCards(state: CrownState) {
  state.phase = 'playing'
  const sides = [state.jester, other(state.jester)] as const
  for (const side of sides) drawTo(state, state.players[side], vitalityOf(state.players[side]))
  for (const side of sides) {
    const player = state.players[side]
    player.corrupt = player.corruption.length >= vitalityOf(player)
    if (!player.corrupt) continue
    player.hand.push(...player.corruption.map((entry) => entry.card))
    player.corruption = []
    if (state.report) state.report[side].turnedCorrupt = true
  }
  beginRound(state)
}

/** Cards that do nothing where they lie. They are thrown away as soon as they are turned over. */
const uselessOf = ({ attack, defense, spell }: CrownPlayer['placed']) => [
  ...attack.filter((c) => c.suit === 'spades'),
  ...defense.filter((c) => c.suit === 'clubs'),
  ...spell.filter((c) => spell.filter((twin) => twin.suit === c.suit).length > 1),
]

/** Reveal, fight, spells and cleanup. */
function resolveRound(state: CrownState) {
  state.stepped = []
  // Whoever holds the Jester comes first wherever the order matters, such as for the last cards.
  const sides = [state.jester, other(state.jester)] as const
  for (const player of state.players) {
    state.discard.push(...player.hand, ...uselessOf(player.placed))
    player.hand = []
    const weapons = bySuit(player.placed.attack, 'clubs')
    const armor = bySuit(player.placed.defense, 'spades')
    for (const [key, added] of [
      ['weapons', weapons],
      ['armor', armor],
    ] as const) {
      if (added.length === 0) continue
      const grown = growStack(player[key], added)
      state.discard.push(...player[key].filter((c) => !grown.includes(c)))
      player[key] = grown
    }
  }

  const reportOf = (side: Side): CrownReport => {
    const { placed, weapons, armor } = state.players[side]
    let strength = zoneValue(weapons, placed.attack)
    let block = zoneValue(armor, placed.defense)
    const [allOut, shell] = [spellOf(placed, 'clubs'), spellOf(placed, 'spades')]
    // Each one leaves the other side of the fight empty. Both at once leave nothing at all.
    if (allOut && shell) [strength, block] = [0, 0]
    else if (allOut) [strength, block] = [strength + block, 0]
    else if (shell) [strength, block] = [0, block + strength]
    return {
      placed,
      weapons: [...weapons],
      armor: [...armor],
      strength,
      block,
      lost: 0,
      drew: 0,
      siphoned: 0,
      shattered: [],
      fallen: null,
      turnedCorrupt: false,
    }
  }
  const reports: [CrownReport, CrownReport] = [reportOf(0), reportOf(1)]
  state.report = reports

  for (const side of sides) {
    const player = state.players[side]
    const foe = state.players[other(side)]
    const mine = reports[side]
    if (reports[other(side)].strength <= mine.block) continue
    mine.lost = 1 + diamondPower(foe.weapons, foe.placed.attack)
    player.damage += mine.lost
    const before = player.hand.length
    drawTo(state, player, diamondPower(player.armor, player.placed.defense))
    mine.drew = player.hand.length - before
  }

  // Red spells look at the equipment of the other side before any of it breaks.
  const siphons = ([0, 1] as const).map((side) => {
    const heart = spellOf(state.players[side].placed, 'hearts')
    const foe = state.players[other(side)]
    return heart ? 1 + [foe.weapons, foe.armor].filter((stack) => has(stack, heart.rank)).length : 0
  })
  for (const side of sides)
    for (let i = 0; i < siphons[side]!; i++) {
      const next = drawOne(state)
      if (!next) break
      state.players[side].corruption.push({ card: next, secret: true })
      reports[side].siphoned += 1
    }
  for (const side of sides) {
    const diamond = spellOf(state.players[side].placed, 'diamonds')
    const foe = state.players[other(side)]
    if (!diamond) continue
    const broken = [...foe.weapons, ...foe.armor].filter((c) => c.rank === diamond.rank)
    const left = [...foe.armor, ...foe.weapons].filter((c) => !broken.includes(c))
    // Equal numbers in both stacks: the armour breaks.
    const lowest = left.toSorted((a, b) => a.rank - b.rank)[0]
    if (lowest) broken.push(lowest)
    foe.weapons = foe.weapons.filter((c) => !broken.includes(c))
    foe.armor = foe.armor.filter((c) => !broken.includes(c))
    state.discard.push(...broken)
    reports[other(side)].shattered = broken
  }

  const dead: Side[] = []
  for (const side of sides) {
    const player = state.players[side]
    const { attack, defense, spell } = player.placed
    const useless = uselessOf(player.placed)
    state.discard.push(
      ...[
        ...attack.filter((c) => c.suit !== 'clubs'),
        ...defense.filter((c) => c.suit !== 'spades'),
        ...spell,
      ].filter((c) => !useless.includes(c)),
    )
    player.placed = emptyPlaced()
    if (player.damage < vitalityOf(player)) continue
    reports[side].fallen = player.royal
    if (player.royal === 2) {
      dead.push(side)
      state.discard.push(...player.weapons, ...player.armor)
      player.weapons = []
      player.armor = []
    } else nextRoyal(state, player)
  }
  if (dead.length > 0) {
    state.phase = 'over'
    state.winner = dead.length === 2 ? null : other(dead[0]!)
    return
  }
  state.round += 1
  endRound(state)
}

function play(current: CrownState, side: number, action: CrownAction): MoveResult<CrownState> {
  if (current.phase === 'over') return refuse(t('This duel is over.', 'Dieses Duell ist vorbei.'))
  if (current.turn !== side) return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
  if ((current.phase === 'aside') !== (action.type === 'aside'))
    return refuse(t('That is not possible now.', 'Das geht gerade nicht.'))
  const state = copyOf(current)
  const player = state.players[state.turn]
  if (action.type === 'aside') {
    if (!action.go) {
      drawCards(state)
      return { ok: true, state }
    }
    const [royal, before] = [player.royal, player.hand.length]
    drawTo(state, player, asideCards(player))
    state.stepped.push({ side: state.turn, royal, drew: player.hand.length - before })
    nextRoyal(state, player)
    // A Jack against a King may do so twice.
    endRound(state)
    return { ok: true, state }
  }
  const chosen = player.hand.find(({ id }) => id === action.cardId)
  if (!chosen)
    return refuse(t('You do not hold that card.', 'Diese Karte hast du nicht auf der Hand.'))
  if (action.zone === 'corruption' && player.corrupt)
    return refuse(
      t(
        'A corrupt royal cannot corrupt further in this round.',
        'Eine verdorbene Figur kann in dieser Runde nicht weiter verderben.',
      ),
    )
  player.hand = player.hand.filter((c) => c !== chosen)
  if (action.zone === 'corruption') player.corruption.push({ card: chosen, secret: false })
  else player.placed[action.zone].push(chosen)
  if (state.stepped[0]?.side === other(state.turn)) state.stepped = []

  const next = nextToPlace(state, state.turn)
  if (next === null) resolveRound(state)
  else state.turn = next
  return { ok: true, state }
}

/** What the side that was asked did. Empty if its royal stays. */
export const stepsSince = (before: CrownView, after: CrownView) =>
  before.phase === 'aside' ? after.stepped.slice(before.stepped.length) : []

function viewFor(state: CrownState, seat: number): CrownView {
  const me: Side = seat === 1 ? 1 : 0
  const { rng: _rng, deck, discard, players, ...open } = state
  const mine = players[me]
  const { hand, placed, corruption, ...shown } = players[other(me)]
  return {
    ...open,
    me,
    deckCount: deck.length,
    discardCount: discard.length,
    mine: { ...mine, corruption: mine.corruption.map((c) => (c.secret ? null : c.card)) },
    theirs: {
      ...shown,
      handCount: hand.length,
      placed: {
        attack: placed.attack.length,
        defense: placed.defense.length,
        spell: placed.spell.length,
      },
      corruption: corruption.length,
    },
  }
}

export const crown: DuelRules<CrownState, CrownAction, CrownView, CrownOptions> = {
  stateSchema: crownSchema,
  actionSchema: crownActionSchema,
  viewSchema: crownViewSchema,
  optionsSchema: crownOptionsSchema,
  seats: [2],
  create,
  turnOf,
  outcomeFor: (state, seat) => outcome(state.phase === 'over', state.winner, seat),
  play,
  viewFor,
  movesOf,
}
