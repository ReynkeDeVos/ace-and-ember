import type { Card } from './cards'

export const GAMES = [
  'regicide',
  'scoundrel',
  'loop',
  'gin',
  'cuttle',
  'duel52',
  'crown',
  'duels',
  'treasure',
  'capture',
  'emissary',
  'dead',
  'collapsi',
] as const
export type GameId = (typeof GAMES)[number]

/** Games that are played on this phone alone. */
export const SOLO_GAMES = [
  'regicide',
  'scoundrel',
  'loop',
  'treasure',
  'capture',
  'emissary',
  'dead',
  'duel52',
] as const satisfies GameId[]
export type SoloGame = (typeof SOLO_GAMES)[number]
export const isSolo = (game: GameId): game is SoloGame => SOLO_GAMES.some((solo) => solo === game)

/** Games for a table with friends, each on their own phone. */
export const TABLE_GAMES = [
  'regicide',
  'gin',
  'cuttle',
  'duel52',
  'crown',
  'duels',
  'collapsi',
] as const satisfies GameId[]
export type TableGame = (typeof TABLE_GAMES)[number]
export const isTableGame = (game: unknown): game is TableGame =>
  TABLE_GAMES.some((table) => table === game)

/** How hard a game is to learn and to win, from 1 to 3. */
export const LEVELS = ['Easy', 'Medium', 'Hard'] as const

interface GameInfo {
  name: string
  line: string
  players: string
  level: 1 | 2 | 3
  /** About how long a whole game takes on a phone, estimated. */
  minutes: number
}
export const GAME_INFO: Record<GameId, GameInfo> = {
  regicide: {
    name: 'Regicide',
    line: 'Twelve corrupted royals. Bring them all down.',
    players: 'Solo or 2 to 4 players',
    level: 3,
    minutes: 20,
  },
  scoundrel: {
    name: 'Scoundrel',
    line: 'Four cards to a room. Face three, or run.',
    players: 'Solo',
    level: 1,
    minutes: 10,
  },
  loop: {
    name: 'Loot the Loop',
    line: 'Four jewels, one exit, a temple without an end.',
    players: 'Solo',
    level: 2,
    minutes: 10,
  },
  gin: {
    name: 'Gin Rummy',
    line: 'Ten cards, a warm evening. Draw, throw, knock.',
    players: '2 to 4 players',
    level: 1,
    minutes: 25,
  },
  cuttle: {
    name: 'Cuttle',
    line: 'Two mages, one deck. Every card is a spell.',
    players: '2 to 4 players',
    level: 2,
    minutes: 10,
  },
  duel52: {
    name: 'Duel 52',
    line: 'Three lanes of hidden troops. Hold two of them.',
    players: 'Solo or 2 to 4 players',
    level: 3,
    minutes: 25,
  },
  crown: {
    name: 'Regicide: Crown Duels',
    line: 'Royal against royal, with secrets on both sides.',
    players: '2 players',
    level: 3,
    minutes: 15,
  },
  duels: {
    name: '52 Duels',
    line: 'Six heroes, one arena. Your deck is your life.',
    players: '2 players, or against the Nemesis',
    level: 3,
    minutes: 20,
  },
  treasure: {
    name: 'Treasure, in Spades',
    line: 'Thirteen spades to dig out thirteen jewels.',
    players: 'Solo',
    level: 2,
    minutes: 15,
  },
  capture: {
    name: 'Card Capture',
    line: 'Every beast you catch fights on your side.',
    players: 'Solo',
    level: 2,
    minutes: 20,
  },
  emissary: {
    name: 'The Emissary',
    line: 'Eight courts to win over, one debate at a time.',
    players: 'Solo',
    level: 2,
    minutes: 15,
  },
  dead: {
    name: 'Dead Center',
    line: 'Twelve zombies around one small cabin.',
    players: 'Solo',
    level: 2,
    minutes: 10,
  },
  collapsi: {
    name: 'Collapsi',
    line: 'The tile you leave falls. Be the last to step.',
    players: '2 to 4 players',
    level: 1,
    minutes: 3,
  },
}

const COURT = ['jack', 'queen', 'king']
/** Monsters from weakest to strongest, by the lowest strength that shows them. */
const MONSTERS: [from: number, name: string][] = [
  [14, 'dragon'],
  [13, 'lich'],
  [12, 'witch'],
  [11, 'wraith'],
  [8, 'ogre'],
  [5, 'skeleton'],
  [2, 'rats'],
]
const WEAPONS: [from: number, name: string][] = [
  [8, 'greatsword'],
  [5, 'axe'],
  [2, 'dagger'],
]
const named = (list: [number, string][], value: number) =>
  list.find(([from]) => value >= from)?.[1] ?? ''

/** What a Scoundrel card shows, in words. */
export const scoundrelName = (card: Card) =>
  card.suit === 'hearts'
    ? 'potion'
    : card.suit === 'diamonds'
      ? named(WEAPONS, card.rank)
      : named(MONSTERS, card.rank === 1 ? 14 : card.rank)

/** The guild of each suit, its animal companion, its bright court and the Jester. */
const allyOf = (card: Card) => {
  const court = COURT[card.rank - 11]
  if (court) return `/art/court/${court}-${card.suit}.webp`
  return `/art/regicide/crew/${card.suit ? `${card.suit}-${card.rank}` : 'jester'}.webp`
}

/** The court and the Jester. A number that means nothing but its value shows its suit instead. */
const courtOf = (card: Card) => (card.rank === 0 || card.rank >= 11 ? allyOf(card) : null)

/** A figure that stands on light paper. In Regicide and Card Capture light paper means a friend. */
export function figureFor(game: GameId, card: Card, foe = false): string | null {
  switch (game) {
    case 'regicide':
      return card.rank <= 10 ? allyOf(card) : null
    case 'crown':
      return allyOf(card)
    case 'capture':
      // Aces are hunted like the court.
      return foe ? null : card.rank === 1 ? allyOf(card) : courtOf(card)
    case 'cuttle':
      return card.rank === 0 ? allyOf(card) : null
    case 'dead':
      // The higher the number, the better the survivor is armed.
      return card.rank === 0
        ? allyOf(card)
        : card.rank <= 10
          ? `/art/dead/survivor-${card.rank}.webp`
          : null
    case 'duels':
      // Any number card can be thrown as the item of its suit.
      return (
        courtOf(card) ??
        `/art/duels/item-${card.suit}-${card.rank >= 8 ? 3 : card.rank >= 5 ? 2 : 1}.webp`
      )
    case 'emissary':
    case 'gin':
      return courtOf(card)
    case 'loop':
      return card.rank >= 2 && card.rank <= 10 ? `/art/loop/trinket-${card.rank}.webp` : null
    case 'duel52':
      return `/art/duel52/role-${card.rank}.webp`
    default:
      return null
  }
}

/** A picture that fills the card. */
export function artFor(game: GameId, card: Card, foe = false): string | null {
  const court = COURT[card.rank - 11]
  switch (game) {
    case 'regicide':
      // Dark paper with a light behind it means an enemy.
      return court ? `/art/regicide/court/${court}-${card.suit}.webp` : null
    case 'capture':
      if (!foe) return null
      if (court) return `/art/regicide/court/${court}-${card.suit}.webp`
      return `/art/capture/${card.rank === 1 ? 'ace' : 'foe'}-${card.suit}.webp`
    case 'scoundrel':
      return `/art/scoundrel/${scoundrelName(card)}.webp`
    case 'loop':
      if (card.rank === 0) return '/art/loop/exit.webp'
      if (card.rank === 1) return `/art/loop/jewel-${card.suit}.webp`
      return court ? `/art/loop/trap-${court}.webp` : null
    case 'dead':
      return court ? `/art/dead/${court}-${card.suit}.webp` : null
    case 'cuttle':
      return card.rank === 0 ? null : `/art/cuttle/card-${card.rank}.webp`
    case 'treasure':
      if (!card.suit) return '/art/treasure/trap.webp'
      if (card.suit === 'diamonds')
        return `/art/treasure/${card.rank >= 10 ? 'jewel' : 'coins'}.webp`
      return `/art/treasure/${card.suit === 'hearts' ? 'rock' : 'soil'}.webp`
    default:
      return null
  }
}
