import { spoken, t } from '#/lib/language'

import type { Suit } from './cards'

export const HERO_IDS = ['warden', 'blade', 'healer', 'smith', 'witch', 'gambler'] as const
export type HeroId = (typeof HERO_IDS)[number]

/** What the cards at an ability must have in common. */
export type Need = 'suit' | 'rank' | 'run' | 'house'

/** Everything happens in this order, the damage last. */
export interface Effect {
  /** The other one loses cards from the hand at random. */
  spoil?: number
  /** Wounds go from the top of the pile to the discard pile. */
  heal?: number
  draw?: number
  /** One more action in this turn. */
  again?: number
  damage?: number
}
export interface Step {
  /** The number of cards that sets it off. */
  at: number
  effect: Effect
}
export interface Ability {
  name: string
  need: Need
  steps: Step[]
  /** Comes with every use. */
  bonus?: Effect
  /** Works as long as cards lie here: less damage from each hit, or more for your other abilities. */
  while?: { shield?: number; fury?: number }
}
/** What a new level gives, for the rest of the game. */
export type Gift =
  | { type: 'guard'; n: number }
  | { type: 'power'; slot: number; n: number }
  | { type: 'hand'; n: number }
  | { type: 'mend'; n: number }
  | { type: 'rush' }
  | { type: 'trick' }
/** Which cards stop damage, and how much each of them. */
export interface Ward {
  by: 'alike' | 'pair' | 'run' | 'high' | 'any' | Suit
  each: number
}
export interface Level {
  /** The numbers of the cards must add up to this. */
  sum: number
  gift: Gift
}
export interface Hero {
  name: string
  line: string
  abilities: [Ability, Ability, Ability, Ability]
  levels: [Level, Level, Level]
  ward: Ward
  /** The other side of the sheet, for a game against the Nemesis. */
  nemesis: Nemesis
}
/** Every suit has an ability of its own. Court cards raise the level. */
export interface Nemesis {
  abilities: Record<Suit, { name: string; steps: Step[] }>
  /** Gifts for 2, then 3, then 3 court cards. A slot is a suit in the order of `NEMESIS_SUITS`. */
  gifts: [Gift, Gift, Gift]
  ward: { by: Suit; each: number }
}
export const NEMESIS_SUITS = ['clubs', 'diamonds', 'hearts', 'spades'] as const
export const NEMESIS_LEVELS = [2, 3, 3]

/**
 * The published game sells its characters as printed sheets. These six are our own, made for the
 * same rules. Their numbers come from many games of the computer against itself.
 */
export const HEROES = spoken((): Record<HeroId, Hero> => ({
  warden: {
    name: t('Warden', 'Wächter'),
    line: t('Stands like a wall and strikes back.', 'Steht wie eine Mauer und schlägt zurück.'),
    abilities: [
      {
        name: t('Rampart', 'Wall'),
        need: 'suit',
        steps: [
          { at: 2, effect: { damage: 4 } },
          { at: 4, effect: { heal: 1, damage: 9 } },
        ],
        while: { shield: 1 },
      },
      {
        name: t('Bash', 'Hieb'),
        need: 'rank',
        steps: [
          { at: 2, effect: { damage: 6 } },
          { at: 3, effect: { damage: 11 } },
        ],
      },
      {
        name: t('March', 'Marsch'),
        need: 'run',
        steps: [
          { at: 3, effect: { damage: 7 } },
          { at: 5, effect: { damage: 14 } },
        ],
      },
      {
        name: t('Bulwark', 'Bollwerk'),
        need: 'house',
        steps: [{ at: 5, effect: { heal: 3, damage: 14 } }],
      },
    ],
    levels: [
      { sum: 15, gift: { type: 'guard', n: 1 } },
      { sum: 22, gift: { type: 'power', slot: 1, n: 2 } },
      { sum: 28, gift: { type: 'mend', n: 1 } },
    ],
    ward: { by: 'alike', each: 1 },
    nemesis: {
      abilities: {
        clubs: { name: t('Fist', 'Faust'), steps: [{ at: 2, effect: { damage: 4 } }] },
        diamonds: {
          name: t('Rubble', 'Geröll'),
          steps: [
            { at: 1, effect: { damage: 1 } },
            { at: 3, effect: { damage: 7 } },
          ],
        },
        hearts: { name: t('Moss', 'Moos'), steps: [{ at: 2, effect: { heal: 3, damage: 2 } }] },
        spades: { name: t('Quake', 'Beben'), steps: [{ at: 3, effect: { damage: 8 } }] },
      },
      gifts: [
        { type: 'guard', n: 1 },
        { type: 'power', slot: 0, n: 2 },
        { type: 'hand', n: 1 },
      ],
      ward: { by: 'spades', each: 2 },
    },
  },
  blade: {
    name: t('Blade', 'Klinge'),
    line: t(
      'Many quick cuts, one after the other.',
      'Viele schnelle Schnitte, einer nach dem anderen.',
    ),
    abilities: [
      {
        name: t('Cuts', 'Schnitte'),
        need: 'run',
        steps: [
          { at: 2, effect: { damage: 2 } },
          { at: 3, effect: { damage: 6 } },
          { at: 4, effect: { damage: 9 } },
        ],
        bonus: { draw: 1 },
      },
      {
        name: t('Knives', 'Messer'),
        need: 'rank',
        steps: [{ at: 2, effect: { damage: 5 } }],
      },
      {
        name: t('Smoke', 'Rauch'),
        need: 'suit',
        steps: [{ at: 3, effect: { again: 1, damage: 4 } }],
      },
      {
        name: t('Dance', 'Tanz'),
        need: 'run',
        steps: [
          { at: 4, effect: { damage: 9 } },
          { at: 6, effect: { damage: 18 } },
        ],
      },
    ],
    levels: [
      { sum: 14, gift: { type: 'power', slot: 1, n: 1 } },
      { sum: 21, gift: { type: 'hand', n: 1 } },
      { sum: 30, gift: { type: 'rush' } },
    ],
    ward: { by: 'run', each: 2 },
    nemesis: {
      abilities: {
        clubs: {
          name: t('Needles', 'Nadeln'),
          steps: [
            { at: 1, effect: { damage: 2 } },
            { at: 2, effect: { damage: 4 } },
          ],
        },
        diamonds: { name: t('Glint', 'Funkeln'), steps: [{ at: 1, effect: { damage: 2 } }] },
        hearts: { name: t('Feint', 'Finte'), steps: [{ at: 2, effect: { spoil: 1, damage: 3 } }] },
        spades: { name: t('Dusk', 'Nacht'), steps: [{ at: 2, effect: { damage: 6 } }] },
      },
      gifts: [
        { type: 'power', slot: 1, n: 1 },
        { type: 'hand', n: 1 },
        { type: 'power', slot: 3, n: 3 },
      ],
      ward: { by: 'diamonds', each: 1 },
    },
  },
  healer: {
    name: t('Healer', 'Heilerin'),
    line: t(
      'Closes every wound and waits for the right moon.',
      'Schließt jede Wunde und wartet auf den richtigen Mond.',
    ),
    abilities: [
      {
        name: t('Glow', 'Schein'),
        need: 'suit',
        steps: [
          { at: 2, effect: { heal: 1, damage: 2 } },
          { at: 3, effect: { heal: 2, damage: 4 } },
          { at: 4, effect: { heal: 4, damage: 7 } },
        ],
      },
      {
        name: t('Beam', 'Strahl'),
        need: 'rank',
        steps: [
          { at: 2, effect: { damage: 6 } },
          { at: 3, effect: { damage: 11 } },
          { at: 4, effect: { damage: 17 } },
        ],
      },
      {
        name: t('Tide', 'Flut'),
        need: 'run',
        steps: [
          { at: 3, effect: { heal: 1, damage: 7 } },
          { at: 5, effect: { heal: 3, damage: 12 } },
        ],
      },
      {
        name: t('Eclipse', 'Finsternis'),
        need: 'house',
        steps: [{ at: 5, effect: { damage: 17 } }],
      },
    ],
    levels: [
      { sum: 16, gift: { type: 'mend', n: 1 } },
      { sum: 22, gift: { type: 'power', slot: 1, n: 1 } },
      { sum: 28, gift: { type: 'hand', n: 1 } },
    ],
    ward: { by: 'hearts', each: 2 },
    nemesis: {
      abilities: {
        clubs: { name: t('Frost', 'Frost'), steps: [{ at: 2, effect: { damage: 4 } }] },
        diamonds: { name: t('Pallor', 'Blässe'), steps: [{ at: 2, effect: { damage: 5 } }] },
        hearts: { name: t('Dew', 'Tau'), steps: [{ at: 1, effect: { heal: 2 } }] },
        spades: {
          name: t('Flood', 'Sturmflut'),
          steps: [
            { at: 1, effect: { damage: 1 } },
            { at: 3, effect: { heal: 2, damage: 7 } },
          ],
        },
      },
      gifts: [
        { type: 'mend', n: 1 },
        { type: 'power', slot: 1, n: 2 },
        { type: 'hand', n: 1 },
      ],
      ward: { by: 'hearts', each: 2 },
    },
  },
  smith: {
    name: t('Smith', 'Schmied'),
    line: t('Takes his time, then the hammer falls.', 'Lässt sich Zeit, dann fällt der Hammer.'),
    abilities: [
      {
        name: t('Hammer', 'Hammer'),
        need: 'rank',
        steps: [
          { at: 2, effect: { damage: 5 } },
          { at: 3, effect: { damage: 10 } },
          { at: 4, effect: { damage: 16 } },
        ],
      },
      {
        name: t('Anvil', 'Amboss'),
        need: 'house',
        steps: [{ at: 5, effect: { damage: 17 } }],
      },
      {
        name: t('Bellows', 'Blasebalg'),
        need: 'suit',
        steps: [
          { at: 3, effect: { damage: 5 } },
          { at: 5, effect: { damage: 13 } },
        ],
        while: { fury: 1 },
      },
      {
        name: t('Sparks', 'Funken'),
        need: 'run',
        steps: [{ at: 3, effect: { damage: 6 } }],
        bonus: { draw: 1 },
      },
    ],
    levels: [
      { sum: 18, gift: { type: 'power', slot: 0, n: 2 } },
      { sum: 24, gift: { type: 'guard', n: 1 } },
      { sum: 30, gift: { type: 'power', slot: 2, n: 3 } },
    ],
    ward: { by: 'high', each: 2 },
    nemesis: {
      abilities: {
        clubs: { name: t('Crush', 'Wucht'), steps: [{ at: 3, effect: { damage: 10 } }] },
        diamonds: { name: t('Gold', 'Gold'), steps: [{ at: 2, effect: { damage: 5 } }] },
        hearts: { name: t('Embers', 'Glut'), steps: [{ at: 1, effect: { damage: 1 } }] },
        spades: { name: t('Iron', 'Eisen'), steps: [{ at: 2, effect: { damage: 7 } }] },
      },
      gifts: [
        { type: 'power', slot: 3, n: 1 },
        { type: 'guard', n: 1 },
        { type: 'power', slot: 0, n: 4 },
      ],
      ward: { by: 'clubs', each: 2 },
    },
  },
  witch: {
    name: t('Witch', 'Hexe'),
    line: t('Tears the cards right out of your hand.', 'Reißt dir die Karten aus der Hand.'),
    abilities: [
      {
        name: t('Thorns', 'Dornen'),
        need: 'suit',
        steps: [
          { at: 2, effect: { spoil: 1, damage: 1 } },
          { at: 3, effect: { spoil: 1, damage: 4 } },
          { at: 4, effect: { spoil: 2, damage: 6 } },
        ],
      },
      {
        name: t('Curse', 'Fluch'),
        need: 'rank',
        steps: [
          { at: 2, effect: { damage: 5 } },
          { at: 3, effect: { damage: 9 } },
        ],
        bonus: { spoil: 1 },
      },
      {
        name: t('Brew', 'Gebräu'),
        need: 'run',
        steps: [
          { at: 3, effect: { heal: 1, damage: 5 } },
          { at: 4, effect: { heal: 2, damage: 7 } },
        ],
      },
      {
        name: t('Nightmare', 'Albtraum'),
        need: 'house',
        steps: [{ at: 5, effect: { spoil: 2, damage: 13 } }],
      },
    ],
    levels: [
      { sum: 15, gift: { type: 'power', slot: 0, n: 1 } },
      { sum: 21, gift: { type: 'mend', n: 1 } },
      { sum: 27, gift: { type: 'hand', n: 1 } },
    ],
    ward: { by: 'pair', each: 3 },
    nemesis: {
      abilities: {
        clubs: { name: t('Bramble', 'Ranken'), steps: [{ at: 1, effect: { spoil: 1 } }] },
        diamonds: { name: t('Hex', 'Bann'), steps: [{ at: 2, effect: { damage: 4 } }] },
        hearts: { name: t('Leech', 'Egel'), steps: [{ at: 2, effect: { heal: 2, damage: 3 } }] },
        spades: { name: t('Dream', 'Traum'), steps: [{ at: 2, effect: { spoil: 1, damage: 3 } }] },
      },
      gifts: [
        { type: 'power', slot: 1, n: 1 },
        { type: 'mend', n: 1 },
        { type: 'hand', n: 1 },
      ],
      ward: { by: 'clubs', each: 2 },
    },
  },
  gambler: {
    name: t('Gambler', 'Zocker'),
    line: t('Always one card more than you think.', 'Immer eine Karte mehr, als du denkst.'),
    abilities: [
      {
        name: t('Pair', 'Paar'),
        need: 'rank',
        steps: [
          { at: 2, effect: { damage: 4 } },
          { at: 3, effect: { damage: 8 } },
        ],
        bonus: { draw: 1 },
      },
      {
        name: t('Straight', 'Straße'),
        need: 'run',
        steps: [
          { at: 3, effect: { draw: 1, damage: 7 } },
          { at: 5, effect: { draw: 2, damage: 14 } },
        ],
      },
      {
        name: t('Flush', 'Flush'),
        need: 'suit',
        steps: [
          { at: 3, effect: { damage: 8 } },
          { at: 5, effect: { damage: 15 } },
        ],
      },
      {
        name: t('Jackpot', 'Jackpot'),
        need: 'house',
        steps: [{ at: 5, effect: { draw: 3, damage: 17 } }],
      },
    ],
    levels: [
      { sum: 14, gift: { type: 'trick' } },
      { sum: 21, gift: { type: 'hand', n: 1 } },
      { sum: 27, gift: { type: 'power', slot: 2, n: 2 } },
    ],
    ward: { by: 'any', each: 1 },
    nemesis: {
      abilities: {
        clubs: { name: t('Dice', 'Würfel'), steps: [{ at: 2, effect: { damage: 5 } }] },
        diamonds: { name: t('Deal', 'Blatt'), steps: [{ at: 1, effect: { draw: 1, damage: 1 } }] },
        hearts: { name: t('Bluff', 'Bluff'), steps: [{ at: 2, effect: { spoil: 1, damage: 3 } }] },
        spades: { name: t('All in', 'All in'), steps: [{ at: 3, effect: { damage: 10 } }] },
      },
      gifts: [
        { type: 'hand', n: 1 },
        { type: 'power', slot: 0, n: 2 },
        { type: 'power', slot: 1, n: 1 },
      ],
      ward: { by: 'diamonds', each: 1 },
    },
  },
}))
