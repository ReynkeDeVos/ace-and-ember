import { card, cardsOf, range } from '#/games/cards'
import { MAX_HEALTH, type ScoundrelAction, type ScoundrelState } from '#/games/scoundrel'

import { teach } from './lesson'

const D = (rank: number) => card(rank, 'diamonds')
const H = (rank: number) => card(rank, 'hearts')
const S = (rank: number) => card(rank, 'spades')
const C = (rank: number) => card(rank, 'clubs')

/** The four open cards, then the cards that follow them. The others wait below in any order. */
function dungeon(cards: ReturnType<typeof card>[], rest: Partial<ScoundrelState> = {}) {
  const { weapon } = rest
  const known = weapon ? [weapon.card, ...weapon.slain] : []
  const named = new Set([...cards, ...known].map(({ id }) => id))
  const others = [
    ...cardsOf(range(1, 13), ['clubs', 'spades']),
    ...cardsOf(range(2, 10), ['diamonds', 'hearts']),
  ].filter(({ id }) => !named.has(id))
  return (): ScoundrelState => ({
    v: 1,
    room: cards.slice(0, 4),
    dungeon: [...cards.slice(4), ...others],
    health: MAX_HEALTH,
    weapon: null,
    discarded: 0,
    taken: 0,
    potionUsed: false,
    avoidedLast: false,
    phase: 'playing',
    score: null,
    ...rest,
  })
}
const take = (cardId: string): ScoundrelAction => ({ type: 'take', cardId, barehanded: false })
const fists = (cardId: string): ScoundrelAction => ({ type: 'take', cardId, barehanded: true })

export const lesson = teach<ScoundrelState, ScoundrelAction>('scoundrel', [
  {
    title: 'The first rooms',
    start: dungeon([S(5), D(6), H(4), C(9), S(13), H(7), D(3), C(4), S(11)]),
    steps: [
      { say: 'Welcome, scoundrel. This deck is a dungeon. Get through all 44 cards alive.' },
      {
        say: 'Four cards make a room. Face three of them, in any order. The fourth waits for the next room.',
      },
      {
        say: 'Black cards are monsters, and their number is their strength. Beat the 5 with bare hands. It costs you 5 health.',
        do: fists('spades-5'),
      },
      {
        say: 'That hurt. Diamonds are weapons. Pick up the axe.',
        do: take('diamonds-6'),
      },
      {
        say: 'A weapon takes its number off the hit. The monster has 9, your axe 6, so you only lose 3.',
        do: take('clubs-9'),
      },
      {
        say: 'Three cards are done, so three new ones came in. The potion you left is still here. Now the axe is worn.',
        look: ['[data-card="hearts-4"]'],
      },
    ],
  },
  {
    title: 'Worn weapons',
    start: dungeon([S(13), C(4), H(7), D(9), S(9), C(8), H(2), S(2)], {
      health: 12,
      weapon: { card: D(6), slain: [C(9)] },
      discarded: 1,
    }),
    steps: [
      {
        say: 'Your axe has killed a 9. From now on it only hits weaker monsters, not even another 9. To spare it, you may always fight with bare hands.',
      },
      {
        say: 'The 4 is weaker, and the axe takes 6 off. Kill it without a scratch.',
        do: take('clubs-4'),
      },
      {
        say: 'Careful, now the axe only hits below 4. So always kill the strong ones first. Take the new sword.',
        do: take('diamonds-9'),
      },
      {
        say: 'A new weapon replaces the old one, and it is fresh. It hits everything. The King has 13: you lose only 4.',
        do: take('spades-13'),
      },
      {
        say: 'Jack counts 11, Queen 12 and King 13. The Ace is the worst of them all with 14.',
      },
    ],
  },
  {
    title: 'Potions',
    start: dungeon([H(9), H(5), S(3), H(10), S(6), C(7), D(4)], {
      health: 15,
      weapon: { card: D(5), slain: [] },
    }),
    steps: [
      {
        say: 'Hearts are potions. Drink the 9. Your health never goes above 20, so you only gain 5.',
        do: take('hearts-9'),
      },
      {
        say: 'Only the first potion in a room heals. A second one is thrown away. Sometimes that is right, to get past it.',
        do: take('hearts-5'),
      },
      {
        say: 'Use your axe on the rats. The 10 of Hearts is worth more later, so let it wait.',
        do: take('spades-3'),
      },
      {
        say: 'A new room, and potions work again. That is the trick: decide what you carry over.',
        look: ['[data-card="hearts-10"]'],
      },
    ],
  },
  {
    title: 'Running away',
    start: dungeon([S(1), C(1), S(12), C(12), H(6), S(4), D(8), C(3)], { health: 14 }),
    steps: [
      {
        say: 'Two aces and two Queens: this room would kill you. Before you touch a card you may avoid a whole room.',
        do: { type: 'avoid' },
      },
      {
        say: 'Those four now lie under the dungeon. They will come back, but by then you may be armed.',
      },
      {
        say: 'You can never avoid two rooms in a row, so the button is off. Take the greatsword.',
        do: take('diamonds-8'),
      },
      { say: 'And drink. Then this room is easy.', do: take('hearts-6') },
      { say: 'With one more card this room is done, and you may run again.', do: take('spades-4') },
      { say: 'Run early, when a room is only bad. In the next one you may have no choice.' },
    ],
  },
  {
    title: 'The way out',
    start: () => ({
      ...dungeon([S(8), C(2), H(6)])(),
      room: [S(8), C(2), H(6), null],
      dungeon: [],
      health: 17,
      weapon: { card: D(7), slain: [S(10)] },
      discarded: 38,
    }),
    steps: [
      {
        say: 'The dungeon is empty and this is the last room. Here you face everything, and you cannot run.',
      },
      { say: 'Your sword still hits below 10.', do: take('spades-8') },
      {
        say: 'Alive, your score is your health. End on a full 20 with a potion as your last card, and its number counts on top.',
      },
      {
        say: 'If you die, every monster left in the dungeon counts against you. So even a lost run is worth a fight.',
      },
      { say: 'That is Scoundrel. Kill the strong ones first, save potions, and run in time.' },
    ],
  },
])
