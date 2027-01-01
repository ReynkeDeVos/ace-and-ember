import { z } from 'zod'

import { spoken, t } from '#/lib/language'

import {
  copyOf,
  cardSchema,
  cardsOf,
  range,
  refuse,
  shuffle,
  type Card,
  type MoveResult,
} from './cards'
import { outcome, type DuelRules } from './duel'

export const ACTIONS = 3
/** Cards that leave the deck before the game. */
const SET_ASIDE = { quick: 16, standard: 10, long: 0 }
const FORTS = 4
const WARRIORS = new Set([1, 8, 9, 10, 11])

export const duel52OptionsSchema = z.object({
  length: z.enum(['quick', 'standard', 'long']),
  /** One player plays both sides and bets on one of them. */
  solo: z.boolean(),
  /** The parts of the expansion Heroes & Bannermen. For two players. */
  heroes: z.boolean(),
  banners: z.boolean(),
  forts: z.boolean(),
})
export type Duel52Options = z.infer<typeof duel52OptionsSchema>
export const PLAIN: Duel52Options = {
  length: 'standard',
  solo: false,
  heroes: false,
  banners: false,
  forts: false,
}

const unitSchema = z.object({
  /** Names the place on the board, also while the card is closed. */
  uid: z.int(),
  card: cardSchema,
  /** The seat that played it. */
  owner: z.int(),
  /** Face up. Only then its power counts and it can attack. */
  open: z.boolean(),
  damage: z.int(),
  /** Base cards sleep until the draw pile is empty. */
  base: z.boolean(),
  /** The `uid` of the partner. */
  pair: z.int().nullable(),
  /** Attacks it may still make this turn. */
  attacks: z.int(),
  /** Cannot attack or turn itself over until its own turn is over. */
  frozen: z.boolean(),
  /** Rushed in by a Three as hero. It stays closed in this turn. */
  rushed: z.boolean(),
})
export type Unit = z.infer<typeof unitSchema>

const eventSchema = z.object({
  type: z.enum([
    'draw',
    'play',
    'flip',
    'attack',
    'hurt',
    'killed',
    'trap',
    'bomb',
    'pair',
    'freeze',
    'heal',
    'move',
    'peek',
    'action',
    'recruit',
    'cast',
    'hero',
    'fort',
    'lane',
  ]),
  seat: z.int(),
  lane: z.int().nullable(),
  uid: z.int().nullable(),
  /** Null when the card stays a secret. */
  card: cardSchema.nullable(),
  targets: z.array(z.int()),
})
export type Duel52Event = z.infer<typeof eventSchema>

/** A power that waits for a decision. */
const promptSchema = z.discriminatedUnion('type', [
  /** Two: throw one hand card away. */
  z.object({ type: z.literal('discard') }),
  /** Four: look at closed cards. */
  z.object({ type: z.literal('peek'), times: z.int() }),
  /** Queen: bring an ally to her lane, or stay. The second ally comes from the same lane. */
  z.object({
    type: z.literal('move'),
    lane: z.int(),
    times: z.int(),
    from: z.int().nullable(),
  }),
  /** Several powers at once: which one comes next. */
  z.object({ type: z.literal('order'), uids: z.array(z.int()) }),
  /** The other side has three open cards here, so a fort rises. */
  z.object({ type: z.literal('fort'), lane: z.int() }),
])
export type Duel52Prompt = z.infer<typeof promptSchema>

const heroSchema = z.object({
  card: cardSchema,
  /** Used: a mage has cast in this turn. Gone: a warrior has entered a lane. */
  state: z.enum(['ready', 'used', 'gone']),
})
export type Hero = z.infer<typeof heroSchema>

const base = {
  v: z.literal(1),
  options: duel52OptionsSchema,
  seats: z.int().min(2).max(4),
  /** The seat that decides. */
  turn: z.int(),
  /** Turns that are over. */
  turns: z.int(),
  /** Before the first turn: a bet on one side, or the choice of bannermen. */
  step: z.enum(['bet', 'banner', 'play']),
  bet: z.int().nullable(),
  /** Actions left in this turn. */
  actions: z.int(),
  /** Powers that still have to be decided. The last one comes first. */
  prompts: z.array(promptSchema),
  /** Who holds each lane for good. In a triangle for three: who holds it now. */
  won: z.array(z.int().nullable()),
  /** For each lane and side: no new card may enter in the next turn. */
  shut: z.array(z.array(z.boolean())),
  /** For each lane and side: has already built its fort. */
  built: z.array(z.array(z.boolean())),
  heroes: z.array(heroSchema),
  /** The bannermen of each side. */
  banners: z.array(z.array(cardSchema)),
  phase: z.enum(['playing', 'over']),
  /** The side that has won. */
  winner: z.int().nullable(),
  /** Killed face up. */
  discard: z.array(cardSchema),
  events: z.array(eventSchema),
}
export const duel52Schema = z.object({
  ...base,
  rng: z.int(),
  /** The next free `uid`. */
  nextUid: z.int(),
  deck: z.array(cardSchema),
  /** By seat. */
  hands: z.array(z.array(cardSchema)),
  /** By lane and side. */
  lanes: z.array(z.array(z.array(unitSchema))),
  forts: z.array(unitSchema),
  /** Closed cards each seat has looked at, by `uid`. */
  seen: z.array(z.array(z.int())),
  /** The hand of the other side, shown until the end of this turn. */
  glimpse: z.array(cardSchema).nullable(),
  /** Turns in a row in which nobody could do anything. */
  idle: z.int(),
})
export type Duel52State = z.infer<typeof duel52Schema>

const unitViewSchema = unitSchema.extend({ card: cardSchema.nullable() })
export type UnitView = z.infer<typeof unitViewSchema>
export const duel52ViewSchema = z.object({
  ...base,
  me: z.int(),
  deckCount: z.int(),
  hand: z.array(cardSchema),
  handCounts: z.array(z.int()),
  lanes: z.array(z.array(z.array(unitViewSchema))),
  forts: z.array(unitViewSchema),
  glimpse: z.array(cardSchema).nullable(),
})
export type Duel52View = z.infer<typeof duel52ViewSchema>

export const duel52ActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bet'), side: z.int() }),
  z.object({ type: z.literal('banner'), cardId: z.string() }),
  z.object({ type: z.literal('play'), cardId: z.string(), lane: z.int() }),
  z.object({ type: z.literal('flip'), unit: z.int() }),
  /** One target. A Ten has two, and three with its banner. */
  z.object({
    type: z.literal('attack'),
    unit: z.int(),
    targets: z.array(z.int()).min(1).max(3),
  }),
  z.object({ type: z.literal('pair'), unit: z.int(), with: z.int() }),
  z.object({ type: z.literal('discard'), cardId: z.string() }),
  z.object({ type: z.literal('peek'), unit: z.int() }),
  z.object({ type: z.literal('move'), unit: z.int().nullable() }),
  z.object({ type: z.literal('next'), unit: z.int() }),
  z.object({ type: z.literal('fort'), unit: z.int() }),
  /** The spell of a mage. What it needs depends on the mage. */
  z.object({
    type: z.literal('cast'),
    unit: z.int().optional(),
    lane: z.int().optional(),
    cardId: z.string().optional(),
  }),
  /** The warrior enters a lane. */
  z.object({ type: z.literal('hero'), lane: z.int() }),
  /** Leaves the remaining actions, which only the expansion allows. */
  z.object({ type: z.literal('end') }),
  /** Only when nothing else is possible. */
  z.object({ type: z.literal('wait') }),
])
export type Duel52Action = z.infer<typeof duel52ActionSchema>

export const ROLES = spoken((): Record<number, { name: string; word: string; power: string }> => ({
  1: {
    name: t('Assassin', 'Assassine'),
    word: t('Action', 'Aktion'),
    power: t(
      'One more action. May attack twice in this turn.',
      'Eine Aktion mehr. Darf in diesem Zug zweimal angreifen.',
    ),
  },
  2: {
    name: t('Recruiter', 'Anwerber'),
    word: t('View', 'Auswahl'),
    power: t('Draw a card, then throw one away.', 'Zieh eine Karte, dann wirf eine ab.'),
  },
  3: {
    name: t('Trap', 'Falle'),
    word: t('Trap', 'Falle'),
    power: t(
      'Killed face down, it comes back open and healthy.',
      'Verdeckt besiegt, kommt sie offen und gesund zurück.',
    ),
  },
  4: {
    name: t('Seer', 'Seherin'),
    word: t('Foresight', 'Voraussicht'),
    power: t('Look at any closed card.', 'Sieh dir eine beliebige verdeckte Karte an.'),
  },
  5: {
    name: t('Herald', 'Herold'),
    word: t('Flip', 'Aufdecken'),
    power: t(
      'Turn over all your closed cards in this lane.',
      'Decke alle deine verdeckten Karten in dieser Bahn auf.',
    ),
  },
  6: {
    name: t('Frost mage', 'Frostmagier'),
    word: t('Freeze', 'Einfrieren'),
    power: t(
      'Enemies in this lane freeze for one turn.',
      'Gegner in dieser Bahn frieren für einen Zug ein.',
    ),
  },
  7: {
    name: t('Life mage', 'Lebensmagierin'),
    word: t('Heal', 'Heilen'),
    power: t(
      'Heals up to two damage on each of your cards, in every lane.',
      'Heilt bei jeder deiner Karten bis zu zwei Schaden, in jeder Bahn.',
    ),
  },
  8: {
    name: t('Spiked soldier', 'Stachelsoldat'),
    word: t('Retaliate', 'Vergeltung'),
    power: t('Whoever attacks it takes one damage.', 'Wer ihn angreift, nimmt einen Schaden.'),
  },
  9: {
    name: t('Ninja', 'Ninja'),
    word: t('Nimble', 'Flink'),
    power: t(
      'Never freezes, ignores spikes and hits a Jack for one more. A Ten never hits it together with another card.',
      'Friert nie ein, ignoriert Stacheln und trifft einen Buben für einen Schaden mehr. Eine Zehn trifft sie nie zusammen mit einer anderen Karte.',
    ),
  },
  10: {
    name: t('Brawler', 'Raufbold'),
    word: t('Twinstrike', 'Doppelschlag'),
    power: t('Hits two cards with one attack.', 'Trifft zwei Karten mit einem Angriff.'),
  },
  11: {
    name: t('Protector', 'Beschützer'),
    word: t('Taunt', 'Spott'),
    power: t(
      'Three health. Must fall before others can be attacked.',
      'Drei Leben. Muss fallen, bevor andere angegriffen werden können.',
    ),
  },
  12: {
    name: t('Queen', 'Dame'),
    word: t('Move', 'Bewegen'),
    power: t(
      'Bring one of your cards from another lane to hers.',
      'Hol eine deiner Karten aus einer anderen Bahn zu ihr.',
    ),
  },
  13: {
    name: t('King', 'König'),
    word: t('Empower', 'Stärken'),
    power: t(
      'Your open cards in this lane use their powers again.',
      'Deine offenen Karten in dieser Bahn nutzen ihre Kräfte noch einmal.',
    ),
  },
}))
/** In the game for one player, Three and Four live from their kills. */
export const VAMPIRE = spoken(() => ({
  name: t('Vampire', 'Vampir'),
  word: t('Vampiric', 'Vampirisch'),
  power: t(
    'Heals one damage when it attacks and kills.',
    'Heilt einen Schaden, wenn er angreift und besiegt.',
  ),
}))
/** A mage casts once in each turn while cards are left to draw. A warrior enters once. */
export const HERO_POWERS = spoken((): Record<number, string> => ({
  1: t(
    'Enters a lane open. One more action, and may attack twice.',
    'Kommt offen in eine Bahn. Eine Aktion mehr, und darf zweimal angreifen.',
  ),
  2: t('Draw a card, then throw one away.', 'Zieh eine Karte, dann wirf eine ab.'),
  3: t(
    'Play a card without an action. It cannot turn over in this turn.',
    'Spiele eine Karte ohne Aktion. Sie kann in diesem Zug nicht aufgedeckt werden.',
  ),
  4: t('Look at any closed card.', 'Sieh dir eine beliebige verdeckte Karte an.'),
  5: t(
    'Turn over one of your closed cards. It cannot attack in this turn.',
    'Decke eine deiner verdeckten Karten auf. Sie kann in diesem Zug nicht angreifen.',
  ),
  6: t('Freeze one enemy for its next turn.', 'Friere einen Gegner für seinen nächsten Zug ein.'),
  7: t('Heal one damage of one of your cards.', 'Heile einen Schaden bei einer deiner Karten.'),
  8: t(
    'Enters a lane open. Whoever attacks it takes one damage.',
    'Kommt offen in eine Bahn. Wer ihn angreift, nimmt einen Schaden.',
  ),
  9: t(
    'Enters a lane open. Never freezes and hits a Jack for one more.',
    'Kommt offen in eine Bahn. Friert nie ein und trifft einen Buben für einen Schaden mehr.',
  ),
  10: t(
    'Enters a lane open. Hits two cards with one attack.',
    'Kommt offen in eine Bahn. Trifft zwei Karten mit einem Angriff.',
  ),
  11: t(
    'Enters a lane open. Three health, and must fall first.',
    'Kommt offen in eine Bahn. Drei Leben, und muss zuerst fallen.',
  ),
  12: t(
    'Bring one of your cards to another lane.',
    'Bring eine deiner Karten in eine andere Bahn.',
  ),
  13: t(
    'One of your open cards uses its power again.',
    'Eine deiner offenen Karten nutzt ihre Kraft noch einmal.',
  ),
}))
export const BANNER_POWERS = spoken((): Record<number, string> => ({
  1: t(
    'Your Aces give two actions and may attack three times.',
    'Deine Asse geben zwei Aktionen und dürfen dreimal angreifen.',
  ),
  2: t(
    'Your Twos draw a card, and you throw nothing away.',
    'Deine Zweien ziehen eine Karte, und du wirfst nichts ab.',
  ),
  3: t(
    'Your Threes blow up: two damage to whoever kills them face down.',
    'Deine Dreien explodieren: zwei Schaden für den, der sie verdeckt besiegt.',
  ),
  4: t(
    'Your Fours look at two closed cards and at the enemy’s hand.',
    'Deine Vieren sehen sich zwei verdeckte Karten und die gegnerische Hand an.',
  ),
  5: t(
    'Your Fives turn over all your closed cards in every lane.',
    'Deine Fünfen decken alle deine verdeckten Karten in jeder Bahn auf.',
  ),
  6: t(
    'Your Sixes also keep new enemies out of the lane for one turn.',
    'Deine Sechsen halten außerdem für einen Zug neue Gegner aus der Bahn.',
  ),
  7: t(
    'Your Twos also heal up to two damage on each of your cards.',
    'Deine Zweien heilen außerdem bei jeder deiner Karten bis zu zwei Schaden.',
  ),
  8: t('Your Fours also have spikes.', 'Deine Vieren haben außerdem Stacheln.'),
  9: t('Your Nines hit a Jack for three.', 'Deine Neunen treffen einen Buben für drei.'),
  10: t(
    'Your Tens hit three cards, past any Jack.',
    'Deine Zehnen treffen drei Karten, an jedem Buben vorbei.',
  ),
  11: t('Your Jacks have four health.', 'Deine Buben haben vier Leben.'),
  12: t(
    'Your Queens bring two cards from one lane.',
    'Deine Damen holen zwei Karten aus einer Bahn.',
  ),
  13: t(
    'Your Kings call the powers of every lane again.',
    'Deine Könige rufen die Kräfte aller Bahnen noch einmal.',
  ),
}))
export const isWarrior = (rank: number) => WARRIORS.has(rank)

type Board = Pick<Duel52State, 'seats' | 'options' | 'banners'>
type Seen = Pick<UnitView, 'uid' | 'card' | 'open' | 'base'>
/** Two teams at a table of four, otherwise everyone for themselves. */
export const sideOf = ({ seats }: Pick<Board, 'seats'>, seat: number) =>
  seats === 4 ? seat % 2 : seat
const sidesOf = ({ seats }: Pick<Board, 'seats'>) => range(0, seats === 3 ? 2 : 1)
export const banneredBy = ({ banners }: Pick<Board, 'banners'>, side: number, rank: number) =>
  !!banners[side]?.some((card) => card.rank === rank)

/** Powers that happen once when a card is turned over. */
const acts = ({ options }: Pick<Board, 'options'>, rank: number) =>
  [1, 2, 5, 6, 7, 12, 13].includes(rank) || (rank === 4 && !options.solo)
export const healthOf = (board: Board, side: number, { card, open }: Pick<Seen, 'card' | 'open'>) =>
  open && card?.rank === 11 ? (banneredBy(board, side, 11) ? 4 : 3) : 2
const isAsleep = (unit: Pick<Seen, 'base'>, deckCount: number) => unit.base && deckCount > 0
const isOpen = (unit: Pick<Seen, 'card' | 'open'>, rank: number) =>
  unit.open && unit.card?.rank === rank

/** Who can be attacked in a lane. An open Jack shields all others. */
export function targetsIn(enemies: readonly Seen[], deckCount: number): Seen[] {
  const awake = enemies.filter((unit) => !isAsleep(unit, deckCount))
  const jacks = awake.filter((unit) => isOpen(unit, 11))
  return jacks.length > 0 ? jacks : awake
}

/** All choices of targets for one attacker. A pair hits its first target twice, so the order counts. */
export function attacksOf(
  attacker: Pick<UnitView, 'card' | 'pair'>,
  hasBanner: boolean,
  enemies: readonly Seen[],
  deckCount: number,
): number[][] {
  const single = targetsIn(enemies, deckCount).map((unit) => [unit.uid])
  if (attacker.card?.rank !== 10) return single
  const pool = hasBanner
    ? enemies.filter((unit) => !isAsleep(unit, deckCount))
    : targetsIn(enemies, deckCount)
  const uids = pool.filter((unit) => !isOpen(unit, 9)).map((unit) => unit.uid)
  const ordered = attacker.pair !== null
  const two = uids.flatMap((a, i) =>
    uids.filter((b, j) => (ordered ? b !== a : j > i)).map((b) => [a, b]),
  )
  const three = hasBanner
    ? two.flatMap(([a, b]) =>
        uids.slice(uids.indexOf(b!) + 1).flatMap((c) => (c === a ? [] : [[a!, b!, c]])),
      )
    : []
  return [...three, ...two, ...(hasBanner ? pool.map((unit) => [unit.uid]) : single)]
}

export const canAttack = (unit: Pick<Unit, 'open' | 'frozen' | 'attacks'>) =>
  unit.open && !unit.frozen && unit.attacks > 0
export const canFlip = (
  unit: Pick<Unit, 'open' | 'frozen' | 'base' | 'rushed'>,
  deckCount: number,
) => !unit.open && !unit.frozen && !unit.rushed && !isAsleep(unit, deckCount)

function deploy(state: Duel52State, card: Card, owner: number, more: Partial<Unit> = {}): Unit {
  const uid = state.nextUid
  state.nextUid += 1
  return {
    uid,
    card,
    owner,
    open: false,
    damage: 0,
    base: false,
    pair: null,
    attacks: 1,
    frozen: false,
    rushed: false,
    ...more,
  }
}

const FIRST_ACTIONS: Record<number, number[]> = { 2: [2], 3: [1, 2], 4: [1, 2, 2] }
const actionsOf = ({ seats, turns }: Pick<Duel52State, 'seats' | 'turns'>) =>
  FIRST_ACTIONS[seats]?.[turns] ?? ACTIONS

function create(seed: number, seats: number, wanted: Duel52Options): Duel52State {
  // The variants for one, three and four players use the basic game.
  const extra = seats === 2 && !wanted.solo
  const options: Duel52Options = {
    length: seats === 2 ? wanted.length : 'long',
    solo: seats === 2 && wanted.solo,
    heroes: extra && wanted.heroes,
    banners: extra && wanted.banners,
    forts: extra && wanted.forts,
  }
  const [deck, rng] = shuffle(cardsOf(range(1, 13)), seed)
  const lanes = range(1, seats === 3 ? 4 : 3)
  const perSide = <T>(value: () => T): T[] => sidesOf({ seats }).map(value)
  const state: Duel52State = {
    v: 1,
    options,
    seats,
    turn: 0,
    turns: 0,
    step: options.solo ? 'bet' : options.banners ? 'banner' : 'play',
    bet: null,
    actions: 0,
    prompts: [],
    won: lanes.map(() => null),
    shut: lanes.map(() => perSide(() => false)),
    built: lanes.map(() => perSide(() => false)),
    heroes: options.heroes ? perSide(() => ({ card: deck.shift()!, state: 'ready' as const })) : [],
    banners: perSide(() => []),
    phase: 'playing',
    winner: null,
    discard: [],
    events: [],
    rng,
    nextUid: 0,
    deck,
    hands: range(1, seats).map(() => deck.splice(0, seats === 2 ? 5 : 6)),
    lanes: lanes.map(() => perSide(() => [])),
    forts: [],
    seen: range(1, seats).map(() => []),
    glimpse: null,
    idle: 0,
  }
  if (state.step !== 'banner') layOut(state)
  else if (movesOf(state).length === 0) nextBanner(state)
  return state
}

/** Base cards, forts and the cards that stay out. Then the first turn begins. */
function layOut(state: Duel52State) {
  const { options, deck } = state
  if (state.seats !== 3)
    for (const sides of state.lanes)
      for (const [side, units] of sides.entries())
        units.push(deploy(state, deck.shift()!, side, { base: true }))
  let aside = options.heroes && options.banners ? 4 : options.banners ? 6 : options.heroes ? 8 : 0
  if (aside === 0) aside = SET_ASIDE[options.length]
  if (options.forts) state.forts = deck.splice(0, FORTS).map((card) => deploy(state, card, -1))
  deck.splice(0, options.forts ? Math.max(0, aside - FORTS) : aside)
  state.actions = actionsOf(state)
  // Whoever chose the second bannerman last goes first.
  if (options.banners) state.turn = 1
  state.hands[state.turn]!.push(deck.shift()!)
}

/** Passes the choice of bannermen on. A hand without a match in the deck has to skip it. */
function nextBanner(state: Duel52State) {
  for (;;) {
    state.turns += 1
    if (state.turns === 4) break
    state.turn = state.turns % 2
    if (movesOf(state).length > 0) return
  }
  state.turns = 0
  state.step = 'play'
  ;[state.deck, state.rng] = shuffle(state.deck, state.rng)
  layOut(state)
}

const turnOf = (state: Duel52State) => (state.phase === 'over' ? null : state.turn)
const outcomeFor = (state: Duel52State, seat: number) =>
  outcome(
    state.phase === 'over',
    state.winner,
    state.options.solo ? (state.bet ?? 0) : sideOf(state, seat),
  )

const enemiesIn = (sides: Unit[][], side: number) => sides.filter((_, i) => i !== side).flat()
/** Everything the owner may look at. At a table of four, nobody may look at closed cards. */
const knows = (state: Duel52State, seat: number, unit: Unit) =>
  unit.open ||
  state.seen[seat]!.includes(unit.uid) ||
  (!unit.base && (state.options.solo || (state.seats !== 4 && unit.owner === seat)))

function promptMoves(state: Duel52State, prompt: Duel52Prompt): Duel52Action[] {
  const { turn, deck } = state
  const side = sideOf(state, turn)
  switch (prompt.type) {
    case 'discard':
      return state.hands[turn]!.map((card) => ({ type: 'discard', cardId: card.id }))
    case 'order':
      return prompt.uids.map((unit) => ({ type: 'next', unit }))
    case 'fort':
      return state.forts.map((unit) => ({ type: 'fort', unit: unit.uid }))
    case 'peek':
      return [...state.lanes.flat(2), ...state.forts]
        .filter((unit) => !knows(state, turn, unit))
        .map((unit) => ({ type: 'peek', unit: unit.uid }))
    case 'move': {
      const allies = state.lanes.flatMap((sides, lane) =>
        lane === prompt.lane || (prompt.from !== null && lane !== prompt.from)
          ? []
          : sides[side]!.filter((unit) => !isAsleep(unit, deck.length)),
      )
      return allies.length === 0
        ? []
        : [
            { type: 'move', unit: null },
            ...allies.map((unit) => ({ type: 'move', unit: unit.uid }) as const),
          ]
    }
  }
}

const at = (units: readonly Unit[]) =>
  units.map((unit) => ({ type: 'cast', unit: unit.uid }) as const)

/** What the hero of this side can do right now. */
function heroMoves(state: Duel52State): Duel52Action[] {
  const { turn, deck, lanes } = state
  const side = sideOf(state, turn)
  const hero = state.heroes[side]
  if (hero?.state !== 'ready') return []
  const { rank } = hero.card
  const lanesOpen = range(0, lanes.length - 1).filter(
    (lane) => state.won[lane] === null && !state.shut[lane]![side],
  )
  if (isWarrior(rank)) return lanesOpen.map((lane) => ({ type: 'hero', lane }))
  if (deck.length === 0) return []
  const mine = lanes.flatMap((sides) => sides[side]!)
  switch (rank) {
    case 2:
      return [{ type: 'cast' }]
    case 3:
      return state.hands[turn]!.flatMap((card) =>
        lanesOpen.map((lane) => ({ type: 'cast', cardId: card.id, lane }) as const),
      )
    case 4:
      return at([...lanes.flat(2), ...state.forts].filter((unit) => !knows(state, turn, unit)))
    case 5:
      return at(mine.filter((unit) => !unit.open && !unit.rushed && !unit.base))
    case 6:
      return at(
        lanes
          .flatMap((sides) => enemiesIn(sides, side))
          .filter((unit) => !unit.base && !unit.frozen && !isOpen(unit, 9)),
      )
    case 7:
      return at(mine.filter((unit) => unit.damage > 0))
    case 12:
      return lanes.flatMap((sides, from) =>
        sides[side]!.filter((unit) => !unit.base).flatMap((unit) =>
          range(0, lanes.length - 1)
            .filter((lane) => lane !== from)
            .map((lane) => ({ type: 'cast', unit: unit.uid, lane }) as const),
        ),
      )
    case 13:
      return at(mine.filter((unit) => unit.open && acts(state, unit.card.rank)))
    default:
      return []
  }
}
/** A warrior cannot wait any longer once the draw pile is empty. */
const isEnraged = (state: Duel52State) => {
  const hero = state.heroes[sideOf(state, state.turn)]
  return hero?.state === 'ready' && isWarrior(hero.card.rank) && state.deck.length === 0
}

function movesOf(state: Duel52State): Duel52Action[] {
  if (state.phase === 'over') return []
  const { turn, deck, options } = state
  const hand = state.hands[turn]!
  if (state.step === 'bet') return sidesOf(state).map((side) => ({ type: 'bet', side }))
  if (state.step === 'banner')
    return hand
      .filter(
        (card) =>
          !banneredBy(state, turn, card.rank) && deck.some((match) => match.rank === card.rank),
      )
      .map((card) => ({ type: 'banner', cardId: card.id }))
  const prompt = state.prompts.at(-1)
  if (prompt) return promptMoves(state, prompt)

  const side = sideOf(state, turn)
  const moves: Duel52Action[] = []
  if (state.actions > 0)
    for (const [lane, sides] of state.lanes.entries()) {
      if ((state.seats === 3 || state.won[lane] === null) && !state.shut[lane]![side])
        for (const card of hand) moves.push({ type: 'play', cardId: card.id, lane })
      const mine = sides[side]!
      const enemies = enemiesIn(sides, side)
      mine.forEach((unit, i) => {
        if (canFlip(unit, deck.length)) moves.push({ type: 'flip', unit: unit.uid })
        // The first of a pair speaks for both.
        const mate = mine.findIndex((u) => u.uid === unit.pair)
        if (canAttack(unit) && (mate === -1 || (mate > i && canAttack(mine[mate]!)))) {
          const strong = banneredBy(state, side, 10)
          for (const targets of attacksOf(unit, strong, enemies, deck.length))
            moves.push({ type: 'attack', unit: unit.uid, targets })
        }
        if (unit.open && unit.pair === null)
          for (const other of mine.slice(i + 1))
            if (other.open && other.pair === null && other.card.rank === unit.card.rank)
              moves.push({ type: 'pair', unit: unit.uid, with: other.uid })
      })
    }
  const heroic = heroMoves(state)
  const advanced = options.heroes || options.banners || options.forts
  if (heroic.length > 0 && isEnraged(state)) return [...moves, ...heroic]
  if (advanced) return [...moves, ...heroic, { type: 'end' }]
  return moves.length > 0 ? moves : [{ type: 'wait' }]
}

type Tell = (
  type: Duel52Event['type'],
  more?: Partial<Pick<Duel52Event, 'lane' | 'uid' | 'card' | 'targets'>>,
) => void
const uidsOf = (units: readonly Unit[]) => units.map((unit) => unit.uid)
const laneOf = (state: Duel52State, uid: number) =>
  state.lanes.findIndex((sides) => sides.flat().some((unit) => unit.uid === uid))
const unitOf = (state: Duel52State, uid: number) =>
  state.lanes.flat(2).find((unit) => unit.uid === uid)

function heal(state: Duel52State, side: number, unit: Unit, tell: Tell) {
  const hurtUnits = state.lanes.flatMap((sides) => sides[side]!).filter((u) => u.damage > 0)
  for (const u of hurtUnits) u.damage = Math.max(0, u.damage - 2)
  if (hurtUnits.length > 0) tell('heal', { uid: unit.uid, targets: uidsOf(hurtUnits) })
}

function turnOver(unit: Unit) {
  unit.open = true
  // An open Nine cannot be frozen, so the ice breaks.
  if (unit.card.rank === 9) unit.frozen = false
}

/** Starts the power of a card that was turned over or called again. */
function activate(state: Duel52State, side: number, unit: Unit, tell: Tell) {
  const lane = laneOf(state, unit.uid)
  const { rank } = unit.card
  if (!acts(state, rank)) return
  const strong = banneredBy(state, side, rank)
  const area = strong ? state.lanes.flatMap((sides) => sides[side]!) : state.lanes[lane]![side]!
  switch (rank) {
    case 1:
      state.actions += strong ? 2 : 1
      unit.attacks = strong ? 3 : 2
      tell('action', { lane, uid: unit.uid })
      break
    case 2: {
      const card = state.deck.shift()
      if (card) {
        state.hands[state.turn]!.push(card)
        if (!strong) state.prompts.push({ type: 'discard' })
        tell('recruit', { lane, uid: unit.uid })
      }
      if (banneredBy(state, side, 7)) heal(state, side, unit, tell)
      break
    }
    case 4:
      if (strong) state.glimpse = [...state.hands[(state.turn + 1) % 2]!]
      state.prompts.push({ type: 'peek', times: strong ? 2 : 1 })
      break
    case 5: {
      const closed = area.filter((u) => !u.open && !u.rushed && !isAsleep(u, state.deck.length))
      for (const u of closed) turnOver(u)
      if (closed.length > 0) tell('flip', { lane, uid: unit.uid, targets: uidsOf(closed) })
      queue(state, closed)
      break
    }
    case 6: {
      const cold = enemiesIn(state.lanes[lane]!, side).filter(
        (u) => !isOpen(u, 9) && !isAsleep(u, state.deck.length),
      )
      for (const u of cold) u.frozen = true
      if (strong) state.shut[lane] = state.shut[lane]!.map((_, i) => i !== side)
      tell('freeze', { lane, uid: unit.uid, targets: uidsOf(cold) })
      break
    }
    case 7:
      heal(state, side, unit, tell)
      break
    case 12:
      state.prompts.push({ type: 'move', lane, times: strong ? 2 : 1, from: null })
      break
    case 13:
      queue(
        state,
        area.filter((u) => u.open && u.card.rank !== 13),
      )
      break
    default:
  }
}

/** Several powers at once: the player chooses the order. */
function queue(state: Duel52State, units: readonly Unit[]) {
  const uids = uidsOf(units.filter((unit) => acts(state, unit.card.rank)))
  if (uids.length > 0) state.prompts.push({ type: 'order', uids })
}

/** Decides everything that leaves no real choice. */
function runPrompts(state: Duel52State, tell: Tell) {
  for (;;) {
    const prompt = state.prompts.at(-1)
    if (!prompt) return
    const side = sideOf(state, state.turn)
    if (prompt.type === 'order') {
      if (prompt.uids.length > 1) return
      state.prompts.pop()
      const unit = prompt.uids[0] === undefined ? undefined : unitOf(state, prompt.uids[0])
      if (unit) activate(state, side, unit, tell)
    } else if (prompt.type === 'fort') {
      // Without a look at the forts they are all the same.
      const known = state.forts.some((unit) => state.seen[state.turn]!.includes(unit.uid))
      if (known && state.forts.length > 1) return
      raiseFort(state, state.forts[0]!, tell)
    } else {
      if (promptMoves(state, prompt).length > 0) return
      state.prompts.pop()
    }
  }
}

function raiseFort(state: Duel52State, unit: Unit, tell: Tell) {
  const prompt = state.prompts.pop()
  if (prompt?.type !== 'fort') return
  const side = sideOf(state, state.turn)
  state.forts = state.forts.filter((fort) => fort !== unit)
  Object.assign(unit, { owner: state.turn, base: true })
  state.lanes[prompt.lane]![side]!.push(unit)
  state.built[prompt.lane]![side] = true
  state.seen[state.turn]!.push(unit.uid)
  tell('fort', { lane: prompt.lane, uid: unit.uid })
}

/** Returns true when the card dies. */
function hurt(state: Duel52State, unit: Unit, amount: number, by: Unit | null, tell: Tell) {
  const lane = laneOf(state, unit.uid)
  const side = state.lanes[lane]?.findIndex((units) => units.includes(unit)) ?? -1
  if (amount === 0 || side === -1) return false
  unit.damage += amount
  if (unit.damage < healthOf(state, side, unit)) {
    tell('hurt', { lane, uid: unit.uid })
    return false
  }
  if (!unit.open && unit.card.rank === 3 && !state.options.solo) {
    Object.assign(unit, { open: true, damage: 0 })
    tell('trap', { lane, uid: unit.uid, card: unit.card })
    if (by && banneredBy(state, side, 3)) {
      tell('bomb', { lane, uid: unit.uid, targets: [by.uid] })
      hurt(state, by, 2, null, tell)
    }
    return false
  }
  const units = state.lanes[lane]![side]!
  state.lanes[lane]![side] = units.filter((u) => u !== unit)
  const partner = units.find((u) => u.uid === unit.pair)
  if (partner) partner.pair = null
  if (unit.open) state.discard.push(unit.card)
  tell('killed', { lane, uid: unit.uid, card: unit.open ? unit.card : null })
  return true
}

/** A side with cards in its hands, or a hero in waiting, can still come back to a lane. */
const isSpent = (state: Duel52State, side: number) =>
  state.hands.every((hand, seat) => sideOf(state, seat) !== side || hand.length === 0) &&
  !(state.heroes[side]?.state === 'ready' && isWarrior(state.heroes[side].card.rank))

/** Three open cards of one side in a lane let the other side raise a fort there. */
function fortLanes(state: Duel52State, side: number) {
  const foe = sideOf(state, (state.turn + 1) % state.seats)
  return state.lanes
    .flatMap((sides, lane) =>
      side !== foe &&
      state.won[lane] === null &&
      !state.built[lane]![foe] &&
      sides[side]!.filter((unit) => unit.open).length >= 3
        ? [lane]
        : [],
    )
    .slice(0, state.forts.length)
}

function checkLanes(state: Duel52State, tell: Tell) {
  if (state.deck.length > 0) return
  /** A fort is about to rise here, so the lane is not decided yet. */
  const rising = new Set([
    ...fortLanes(state, sideOf(state, state.turn)),
    ...state.prompts.flatMap((prompt) => (prompt.type === 'fort' ? [prompt.lane] : [])),
  ])
  const sides = sidesOf(state)
  for (const [lane, units] of state.lanes.entries()) {
    const holder = sides.filter((side) => units[side]!.length > 0)
    const alone = holder.length === 1 ? holder[0]! : null
    // Three players: whoever stands alone holds the triangle, but it can be lost again.
    if (state.seats === 3) state.won[lane] = alone
    else if (
      state.won[lane] === null &&
      !rising.has(lane) &&
      alone !== null &&
      sides.every((side) => side === alone || isSpent(state, side))
    ) {
      state.won[lane] = alone
      tell('lane', { lane })
    }
  }
  const held = (side: number) => state.won.filter((winner) => winner === side).length
  const mine = sideOf(state, state.turn)
  const winner = [mine, ...sides].find((side) => held(side) >= 2)
  // Nobody is left to fight and nobody can come: the lanes decide.
  const settled =
    rising.size === 0 &&
    sides.every((side) => isSpent(state, side)) &&
    state.lanes.every((units) => units.filter((side) => side.length > 0).length <= 1)
  if (winner !== undefined) finish(state, winner)
  else if (settled || state.idle >= state.seats) {
    const most = Math.max(...sides.map(held))
    const best = sides.filter((side) => held(side) === most)
    finish(state, best.length === 1 ? best[0]! : null)
  }
}
function finish(state: Duel52State, winner: number | null) {
  state.phase = 'over'
  state.winner = winner
  state.prompts = []
}

function endTurn(state: Duel52State, tell: Tell) {
  const side = sideOf(state, state.turn)
  for (const [lane, sides] of state.lanes.entries()) {
    // Whoever was frozen has now missed this turn.
    for (const unit of sides[side]!)
      Object.assign(unit, { frozen: false, attacks: 1, rushed: false })
    state.shut[lane]![side] = false
  }
  const hero = state.heroes[side]
  if (hero?.state === 'used') hero.state = 'ready'
  state.glimpse = null
  const crowded = fortLanes(state, side)
  state.turns += 1
  state.turn = (state.turn + 1) % state.seats
  state.actions = actionsOf(state)
  for (const lane of crowded) {
    state.prompts.push({ type: 'fort', lane })
    runPrompts(state, tell)
  }
  // Nobody sees a new card before the fort is chosen.
  if (state.prompts.length === 0) drawFirst(state, tell)
}
function drawFirst(state: Duel52State, tell: Tell) {
  const card = state.deck.shift()
  if (card) {
    state.hands[state.turn]!.push(card)
    tell('draw')
  }
}

function reasonFor(state: Duel52State, action: Duel52Action): string {
  if (state.step !== 'play')
    return t('The game has not started yet.', 'Das Spiel hat noch nicht begonnen.')
  if (state.prompts.length > 0)
    return t('Finish the power of your card first.', 'Beende zuerst die Kraft deiner Karte.')
  if (action.type === 'attack') {
    const unit = unitOf(state, action.unit)
    if (unit?.frozen)
      return t('This card is frozen for this turn.', 'Diese Karte ist für diesen Zug eingefroren.')
    if (unit && !unit.open)
      return t('Turn the card over before it attacks.', 'Decke die Karte auf, bevor sie angreift.')
    if (unit?.attacks === 0)
      return t('This card has already attacked.', 'Diese Karte hat schon angegriffen.')
    return t(
      'That card cannot be attacked now.',
      'Diese Karte kann jetzt nicht angegriffen werden.',
    )
  }
  if (action.type === 'flip')
    return t(
      'This card cannot be turned over now.',
      'Diese Karte kann jetzt nicht aufgedeckt werden.',
    )
  if (action.type === 'wait')
    return t('You have to use all your actions.', 'Du musst alle deine Aktionen nutzen.')
  if (action.type === 'end' && isEnraged(state))
    return t(
      'Your warrior is enraged and has to enter.',
      'Dein Krieger ist in Rage und muss ins Spiel.',
    )
  return t('That is not possible right now.', 'Das geht gerade nicht.')
}

/** Key by key in the same order, so two equal moves have the same text. */
const written = (action: Duel52Action) => JSON.stringify(action, Object.keys(action).toSorted())

/** A move that comes from `movesOf` is `known`, so nobody has to look for it again. */
export function playDuel52(
  current: Duel52State,
  seat: number,
  action: Duel52Action,
  known = false,
): MoveResult<Duel52State> {
  if (current.phase === 'over') return refuse(t('This game is over.', 'Dieses Spiel ist vorbei.'))
  if (current.turn !== seat) return refuse(t('It is not your turn.', 'Du bist nicht am Zug.'))
  if (!known) {
    const wanted = written(action)
    if (!movesOf(current).some((move) => move.type === action.type && written(move) === wanted))
      return refuse(reasonFor(current, action))
  }
  const state = copyOf(current)
  apply(state, action)
  return { ok: true, state }
}

/** Takes a card out of the hand of this turn. */
function takeCard(state: Duel52State, cardId: string): Card {
  const hand = state.hands[state.turn]!
  const index = hand.findIndex(({ id }) => id === cardId)
  return hand.splice(index, 1)[0]!
}

function moveUnit(state: Duel52State, uid: number, to: number, tell: Tell) {
  const side = sideOf(state, state.turn)
  const from = state.lanes[laneOf(state, uid)]!
  const unit = from[side]!.find((u) => u.uid === uid)!
  const partner = from[side]!.find((u) => u.uid === unit.pair)
  if (partner) partner.pair = null
  unit.pair = null
  from[side] = from[side]!.filter((u) => u !== unit)
  state.lanes[to]![side]!.push(unit)
  tell('move', { lane: to, uid })
}

function attack(state: Duel52State, uid: number, targets: number[], tell: Tell) {
  const lane = laneOf(state, uid)
  const side = sideOf(state, state.turn)
  const unit = unitOf(state, uid)!
  const mate = unit.pair === null ? undefined : unitOf(state, unit.pair)
  const team = mate ? [unit, mate] : [unit]
  const victims = targets.map((target) => unitOf(state, target)!)
  for (const u of team) u.attacks -= 1
  state.actions -= 1
  tell('attack', { lane, uid, targets })
  const { rank } = unit.card
  const spikes = victims.filter((victim) => {
    const foe = state.lanes[lane]!.findIndex((units) => units.includes(victim))
    return isOpen(victim, 8) || (isOpen(victim, 4) && banneredBy(state, foe, 8))
  }).length
  // A Ninja hits a Jack harder, and harder still under its banner.
  const cut = rank === 9 ? (banneredBy(state, side, 9) ? 2 : 1) : 0
  let kills = 0
  victims.forEach((victim, i) => {
    const amount = (i === 0 ? team.length : 1) + (isOpen(victim, 11) ? cut : 0)
    if (hurt(state, victim, amount, unit, tell)) kills += 1
  })
  if (rank !== 9) for (const u of team) hurt(state, u, spikes, null, tell)
  if (state.options.solo && kills > 0 && (rank === 3 || rank === 4))
    for (const u of team) u.damage = Math.max(0, u.damage - 1)
}

function cast(state: Duel52State, action: Duel52Action & { type: 'cast' }, tell: Tell) {
  const side = sideOf(state, state.turn)
  const hero = state.heroes[side]!
  hero.state = 'used'
  const unit = action.unit === undefined ? undefined : unitOf(state, action.unit)
  tell('cast', { card: hero.card, targets: action.unit === undefined ? [] : [action.unit] })
  switch (hero.card.rank) {
    case 2:
      state.hands[state.turn]!.push(state.deck.shift()!)
      state.prompts.push({ type: 'discard' })
      break
    case 3: {
      const card = takeCard(state, action.cardId!)
      const rushed = deploy(state, card, state.turn, { rushed: true })
      state.lanes[action.lane!]![side]!.push(rushed)
      tell('play', { lane: action.lane!, uid: rushed.uid, card })
      break
    }
    case 4:
      state.seen[state.turn]!.push(action.unit!)
      break
    case 5:
      turnOver(unit!)
      tell('flip', { uid: unit!.uid, targets: [unit!.uid] })
      activate(state, side, unit!, tell)
      unit!.attacks = 0
      break
    case 6:
      unit!.frozen = true
      break
    case 7:
      unit!.damage -= 1
      break
    case 12:
      moveUnit(state, action.unit!, action.lane!, tell)
      break
    case 13:
      activate(state, side, unit!, tell)
      break
    default:
  }
}

/** Changes the state in place. The move has to be legal. */
function apply(state: Duel52State, action: Duel52Action) {
  const seat = state.turn
  const side = sideOf(state, seat)
  state.events = []
  const tell: Tell = (type, more) =>
    state.events.push({
      type,
      seat: state.turn,
      lane: null,
      uid: null,
      card: null,
      targets: [],
      ...more,
    })
  state.idle = action.type === 'wait' ? state.idle + 1 : 0

  switch (action.type) {
    case 'bet':
      state.bet = action.side
      state.step = 'play'
      return
    case 'banner': {
      const { rank } = state.hands[seat]!.find(({ id }) => id === action.cardId)!
      const index = state.deck.findIndex((card) => card.rank === rank)
      state.banners[side]!.push(...state.deck.splice(index, 1))
      nextBanner(state)
      return
    }
    case 'play': {
      const card = takeCard(state, action.cardId)
      const unit = deploy(state, card, seat)
      state.lanes[action.lane]![side]!.push(unit)
      state.actions -= 1
      tell('play', { lane: action.lane, uid: unit.uid, card })
      break
    }
    case 'flip': {
      const unit = unitOf(state, action.unit)!
      turnOver(unit)
      state.actions -= 1
      tell('flip', { lane: laneOf(state, unit.uid), uid: unit.uid, targets: [unit.uid] })
      activate(state, side, unit, tell)
      break
    }
    case 'pair': {
      const unit = unitOf(state, action.unit)!
      const mate = unitOf(state, action.with)!
      unit.pair = mate.uid
      mate.pair = unit.uid
      // A pair attacks as one, so it can only attack when both still can.
      unit.attacks = mate.attacks = Math.min(unit.attacks, mate.attacks)
      state.actions -= 1
      tell('pair', { lane: laneOf(state, unit.uid), uid: unit.uid, targets: [mate.uid] })
      break
    }
    case 'attack':
      attack(state, action.unit, action.targets, tell)
      break
    case 'discard':
      state.prompts.pop()
      takeCard(state, action.cardId)
      break
    case 'peek': {
      const prompt = state.prompts.pop()
      if (prompt?.type !== 'peek') break
      state.seen[seat]!.push(action.unit)
      if (prompt.times > 1) state.prompts.push({ ...prompt, times: prompt.times - 1 })
      tell('peek', { uid: action.unit })
      break
    }
    case 'move': {
      const prompt = state.prompts.pop()
      if (action.unit === null || prompt?.type !== 'move') break
      const from = laneOf(state, action.unit)
      moveUnit(state, action.unit, prompt.lane, tell)
      if (prompt.times > 1) state.prompts.push({ ...prompt, times: prompt.times - 1, from })
      break
    }
    case 'next': {
      const prompt = state.prompts.at(-1)
      if (prompt?.type !== 'order') break
      prompt.uids = prompt.uids.filter((uid) => uid !== action.unit)
      const unit = unitOf(state, action.unit)
      if (unit) activate(state, side, unit, tell)
      break
    }
    case 'fort': {
      const fort = state.forts.find((unit) => unit.uid === action.unit)
      if (fort) raiseFort(state, fort, tell)
      break
    }
    case 'cast':
      cast(state, action, tell)
      break
    case 'hero': {
      const hero = state.heroes[side]!
      hero.state = 'gone'
      const unit = deploy(state, hero.card, seat, { open: true })
      state.lanes[action.lane]![side]!.push(unit)
      tell('hero', { lane: action.lane, uid: unit.uid, card: hero.card })
      activate(state, side, unit, tell)
      break
    }
    case 'end':
    case 'wait':
      state.actions = 0
      break
  }
  runPrompts(state, tell)
  // Forts are only chosen before the first card of a turn.
  if (action.type === 'fort' && state.prompts.length === 0) drawFirst(state, tell)
  checkLanes(state, tell)
  if (state.phase === 'over' || state.prompts.length > 0 || state.actions > 0) return
  // A hero may still act without an action.
  if (action.type !== 'end' && heroMoves(state).length > 0) return
  endTurn(state, tell)
  checkLanes(state, tell)
}

function viewFor(state: Duel52State, me: number): Duel52View {
  const {
    rng: _rng,
    nextUid: _nextUid,
    seen: _seen,
    idle: _idle,
    deck,
    hands,
    lanes,
    forts,
    events,
    prompts,
    glimpse,
    ...open
  } = state
  const show = (unit: Unit): UnitView => ({
    ...unit,
    card: knows(state, me, unit) ? unit.card : null,
  })
  const { solo } = state.options
  return {
    ...open,
    me,
    deckCount: deck.length,
    hand: hands[me]!,
    handCounts: hands.map((hand) => hand.length),
    lanes: lanes.map((sides) => sides.map((units) => units.map(show))),
    forts: forts.map(show),
    prompts: state.turn === me ? prompts : [],
    // Alone at the table, both hands belong to you.
    glimpse: solo ? hands[(me + 1) % 2]! : state.turn === me ? glimpse : null,
    // Only the player who played a card may know which one it was.
    events: events.map((event) =>
      event.type === 'play' && event.seat !== me && !solo
        ? Object.assign({}, event, { card: null })
        : event,
    ),
  }
}

export const duel52: DuelRules<Duel52State, Duel52Action, Duel52View, Duel52Options> = {
  stateSchema: duel52Schema,
  actionSchema: duel52ActionSchema,
  viewSchema: duel52ViewSchema,
  optionsSchema: duel52OptionsSchema,
  seats: [2, 3, 4],
  create,
  turnOf,
  outcomeFor,
  play: playDuel52,
  viewFor,
  movesOf,
}
