import type { Card } from './cards'

export const GAMES = ['regicide', 'scoundrel', 'loop'] as const
export type GameId = (typeof GAMES)[number]

export const GAME_INFO: Record<GameId, { name: string; line: string; players: string }> = {
  regicide: {
    name: 'Regicide',
    line: 'Twelve corrupted royals. Bring them all down.',
    players: 'Solo or 2 to 4 players',
  },
  scoundrel: {
    name: 'Scoundrel',
    line: 'Four cards to a room. Face three, or run.',
    players: 'Solo',
  },
  loop: {
    name: 'Loot the Loop',
    line: 'Four jewels, one exit, a temple without an end.',
    players: 'Solo',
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

/** Every number card of Regicide is a member of its suit's guild. */
export const figureFor = (game: GameId, card: Card): string | null =>
  game === 'regicide' && card.rank >= 2 && card.rank <= 10
    ? `/art/regicide/crew/${card.suit}-${card.rank}.webp`
    : null

export function artFor(game: GameId, card: Card): string | null {
  const court = COURT[card.rank - 11]
  switch (game) {
    case 'regicide':
      if (card.rank === 0) return '/art/regicide/jester.webp'
      if (card.rank === 1) return `/art/regicide/companion-${card.suit}.webp`
      return court ? `/art/regicide/court/${court}-${card.suit}.webp` : null
    case 'scoundrel':
      return `/art/scoundrel/${scoundrelName(card)}.webp`
    case 'loop':
      if (card.rank === 0) return '/art/loop/exit.webp'
      if (card.rank === 1) return `/art/loop/jewel-${card.suit}.webp`
      return court ? `/art/loop/trap-${court}.webp` : null
  }
}
