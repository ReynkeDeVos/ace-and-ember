import { t } from '#/lib/language'

import type { AnyCard } from './cards'

export const GAMES = [
  'regicide',
  'inferno',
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
  'inferno',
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
  'inferno',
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

/**
 * Games in which everybody may see everything. Only those can be played by turns on one device,
 * because nobody has to hide a hand from the others.
 */
export const OPEN_GAMES = ['collapsi'] as const satisfies TableGame[]
export type OpenGame = (typeof OPEN_GAMES)[number]
export const isOpenGame = (game: unknown): game is OpenGame =>
  OPEN_GAMES.some((open) => open === game)

/** Asks for a password before anybody plays it. Its lessons and rules are open to everybody. */
export const isLocked = (game: GameId) => game === 'duels'

/** Everybody at the table wins or loses together. */
export const isTeam = (game: GameId) => game === 'regicide' || game === 'inferno'

/** How a game can be started, the quickest way first. */
export type Way = 'solo' | 'computer' | 'device' | 'friends'
/** The ways that fit so many players. Null is any number. */
export function waysToPlay(game: GameId, count: number | null): Way[] {
  const solo: Way[] = isSolo(game) && (count === null || count === 1) ? ['solo'] : []
  if (!isTableGame(game)) return solo
  // One player alone still has the computer to play against.
  if (count === 1) return solo.length > 0 ? solo : ['computer']
  return [...solo, 'computer', ...(isOpenGame(game) ? (['device'] as const) : []), 'friends']
}

/** How complex the rules of a game are, from 1 to 3. How hard it is to win does not count. */
export const LEVELS = [1, 2, 3] as const
export const levelName = (level: (typeof LEVELS)[number]) =>
  ({ 1: t('Easy', 'Leicht'), 2: t('Medium', 'Mittel'), 3: t('Hard', 'Schwer') })[level]

interface GameInfo {
  name: string
  line: string
  /** How many people can play it, a computer player counts as one. */
  players: number[]
  level: (typeof LEVELS)[number]
  /** About how long a whole game takes on a phone, estimated. */
  minutes: number
}
/** Texts are looked up when they are read, because the server speaks both languages. */
export const GAME_INFO: Record<GameId, GameInfo> = {
  regicide: {
    name: 'Regicide',
    get line() {
      return t(
        'Twelve corrupted royals. Bring them all down.',
        'Zwölf verdorbene Adlige. Bring sie alle zu Fall.',
      )
    },
    players: [1, 2, 3, 4],
    level: 2,
    minutes: 20,
  },
  inferno: {
    name: 'Regicide: Inferno',
    get line() {
      return t(
        'Fifteen royals in the flames. Each turn feeds them.',
        'Fünfzehn Adlige in den Flammen. Jeder Zug nährt sie.',
      )
    },
    players: [1, 2, 3, 4],
    level: 3,
    minutes: 30,
  },
  scoundrel: {
    name: 'Scoundrel',
    get line() {
      return t(
        'Four cards to a room. Face three, or run.',
        'Vier Karten pro Raum. Stell dich dreien oder flieh.',
      )
    },
    players: [1],
    level: 1,
    minutes: 10,
  },
  loop: {
    name: 'Loot the Loop',
    get line() {
      return t(
        'Four jewels, one exit, a temple without an end.',
        'Vier Juwelen, ein Ausgang, ein Tempel ohne Ende.',
      )
    },
    players: [1],
    level: 1,
    minutes: 10,
  },
  gin: {
    name: 'Gin Rummy',
    get line() {
      return t(
        'Ten cards, a warm evening. Draw, throw, knock.',
        'Zehn Karten, ein warmer Abend. Ziehen, abwerfen, klopfen.',
      )
    },
    players: [2, 3, 4],
    level: 1,
    minutes: 25,
  },
  cuttle: {
    name: 'Cuttle',
    get line() {
      return t(
        'Two mages, one deck. Every card is a spell.',
        'Zwei Magier, ein Deck. Jede Karte ist ein Zauber.',
      )
    },
    players: [2, 3, 4],
    level: 2,
    minutes: 10,
  },
  duel52: {
    name: 'Duel 52',
    get line() {
      return t(
        'Three lanes of hidden troops. Hold two of them.',
        'Drei Bahnen voll verdeckter Truppen. Halte zwei davon.',
      )
    },
    players: [1, 2, 3, 4],
    level: 3,
    minutes: 25,
  },
  crown: {
    name: 'Regicide: Crown Duels',
    get line() {
      return t(
        'Royal against royal, with secrets on both sides.',
        'Adel gegen Adel, mit Geheimnissen auf beiden Seiten.',
      )
    },
    players: [2],
    level: 3,
    minutes: 15,
  },
  duels: {
    name: '52 Duels',
    get line() {
      return t(
        'Six heroes, one arena. Your deck is your life.',
        'Sechs Helden, eine Arena. Dein Deck ist dein Leben.',
      )
    },
    players: [1, 2],
    level: 3,
    minutes: 20,
  },
  treasure: {
    name: 'Treasure, in Spades',
    get line() {
      return t(
        'Thirteen spades to dig out thirteen jewels.',
        'Dreizehn Spaten für dreizehn Juwelen.',
      )
    },
    players: [1],
    level: 2,
    minutes: 15,
  },
  capture: {
    name: 'Card Capture',
    get line() {
      return t(
        'Every beast you catch fights on your side.',
        'Jedes Wesen, das du fängst, kämpft für dich.',
      )
    },
    players: [1],
    level: 2,
    minutes: 20,
  },
  emissary: {
    name: 'The Emissary',
    get line() {
      return t(
        'Eight courts to win over, one debate at a time.',
        'Acht Höfe, die du überzeugst, Debatte für Debatte.',
      )
    },
    players: [1],
    level: 3,
    minutes: 20,
  },
  dead: {
    name: 'Dead Center',
    get line() {
      return t('Twelve zombies around one small cabin.', 'Zwölf Zombies rund um eine kleine Hütte.')
    },
    players: [1],
    level: 2,
    minutes: 10,
  },
  collapsi: {
    name: 'Collapsi',
    get line() {
      return t(
        'The tile you leave falls. Be the last to step.',
        'Der Stein, den du verlässt, fällt. Mach den letzten Zug.',
      )
    },
    players: [2, 3, 4],
    level: 1,
    minutes: 3,
  },
}

/** How many people fit at a table of this game. */
export function friendsFor(game: TableGame) {
  const seats = GAME_INFO[game].players.filter((count) => count > 1)
  const least = seats[0] ?? 2
  const most = seats.at(-1) ?? least
  return least === most
    ? t(`${most} players`, `${most} Personen`)
    : t(`${least} to ${most} players`, `${least} bis ${most} Personen`)
}

/** Every number of players that at least one game is made for. */
export const PLAYER_COUNTS = [
  ...new Set(GAMES.flatMap((game) => GAME_INFO[game].players)),
].toSorted((a, b) => a - b)

/** “1–4”, short enough for a line of facts. */
export const playersOf = (game: GameId) => {
  const { players } = GAME_INFO[game]
  return [...new Set([players[0], players.at(-1)])].join('–')
}

/** Whether people play as one team or against each other. Null when nobody else plays. */
export const sideOf = (game: GameId) =>
  isTableGame(game) ? (isTeam(game) ? 'team' : 'rivals') : null
export const sideName = (game: GameId) =>
  ({
    team: t('Cooperative', 'Miteinander'),
    rivals: t('Against each other', 'Gegeneinander'),
    alone: t('Solo', 'Allein'),
  })[sideOf(game) ?? 'alone']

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

/** What a Scoundrel card shows. */
export const scoundrelName = (card: AnyCard) =>
  card.suit === 'hearts'
    ? 'potion'
    : card.suit === 'diamonds'
      ? named(WEAPONS, card.rank)
      : named(MONSTERS, card.rank === 1 ? 14 : card.rank)

const SCOUNDREL_DE: Record<string, string> = {
  potion: 'Trank',
  greatsword: 'Großschwert',
  axe: 'Axt',
  dagger: 'Dolch',
  dragon: 'Drache',
  lich: 'Lich',
  witch: 'Hexe',
  wraith: 'Gespenst',
  ogre: 'Oger',
  skeleton: 'Skelett',
  rats: 'Ratten',
}
/** The same for the player. The plain name also finds the picture. */
export const scoundrelWord = (card: AnyCard) => {
  const name = scoundrelName(card)
  return t(name, SCOUNDREL_DE[name] ?? name)
}

/** The guild of each suit, its animal companion, its bright court and the Jester. */
const allyOf = (card: AnyCard) => {
  const court = COURT[card.rank - 11]
  if (court) return `/art/court/${court}-${card.suit}.webp`
  return `/art/regicide/crew/${card.suit ? `${card.suit}-${card.rank}` : 'jester'}.webp`
}

/** The court and the Jester. A number that means nothing but its value shows its suit instead. */
const courtOf = (card: AnyCard) => (card.rank === 0 || card.rank >= 11 ? allyOf(card) : null)

/** A figure that stands on light paper. In Regicide and Card Capture light paper means a friend. */
export function figureFor(game: GameId, card: AnyCard, foe = false): string | null {
  switch (game) {
    case 'regicide':
    case 'inferno':
      return card.rank <= 10 ? allyOf(card) : null
    case 'crown':
      return foe && card.rank > 10 ? null : allyOf(card)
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

/**
 * What an ace or a court card counts, printed small below its letter, so nobody has to remember it.
 * Null where it counts nothing by the rules, or where it is easy to remember.
 */
export function valueFor(game: GameId, { rank, suit }: AnyCard): number | null {
  if (rank !== 1 && rank <= 10) return null
  switch (game) {
    case 'scoundrel':
    case 'capture':
      return rank === 1 ? 14 : rank
    case 'duels':
      return rank
    case 'gin':
      return Math.min(10, rank)
    case 'regicide':
    case 'inferno':
      // Most of all for your own hand, once they are on your side.
      return rank === 1 ? null : (rank - 9) * 5
    case 'treasure':
      // Only diamonds are worth something there.
      return suit === 'diamonds' ? (rank === 1 ? 5 : 10) : null
    case 'cuttle':
    case 'crown':
    case 'dead':
    case 'emissary':
      return rank === 1 ? 1 : null
    case 'loop':
    case 'duel52':
    case 'collapsi':
      return null
  }
}

/** A picture that fills the card. */
export function artFor(game: GameId, card: AnyCard, foe = false): string | null {
  const court = COURT[card.rank - 11]
  switch (game) {
    case 'regicide':
    case 'inferno':
      // Dark paper with a light behind it means an enemy.
      return court ? `/art/${game}/court/${court}-${card.suit}.webp` : null
    case 'crown':
      // Dark paper means the other side, as in Regicide.
      return foe && court ? `/art/regicide/court/${court}-${card.suit}.webp` : null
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
      // The game knows only red and black.
      return court
        ? `/art/dead/${court}-${card.suit === 'hearts' || card.suit === 'diamonds' ? 'red' : 'black'}.webp`
        : null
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
