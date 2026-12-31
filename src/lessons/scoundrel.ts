import { cardsOf, range } from '#/games/cards'
import { MAX_HEALTH, type ScoundrelAction, type ScoundrelState } from '#/games/scoundrel'

import { deal, ids } from './cards'
import { teach } from './lesson'

const take = (name: string): ScoundrelAction => ({
  type: 'take',
  cardId: ids(name)[0]!,
  barehanded: false,
})
const fists = (name: string): ScoundrelAction => ({
  type: 'take',
  cardId: ids(name)[0]!,
  barehanded: true,
})

/** A small dungeon of 17 cards, played from the first room to the way out. */
export const lesson = teach<ScoundrelState, ScoundrelAction>('scoundrel', [
  {
    title: 'The first room',
    kit: {
      groups: [
        { name: 'Monsters', cards: cardsOf(range(1, 13), ['clubs', 'spades']) },
        { name: 'Weapons', cards: cardsOf(range(2, 10), ['diamonds']) },
        { name: 'Potions', cards: cardsOf(range(2, 10), ['hearts']) },
        {
          name: 'In the box',
          cards: cardsOf([1, 11, 12, 13], ['diamonds', 'hearts']),
          out: true,
        },
      ],
      steps: [
        { say: 'This is all we need: one ordinary deck of 52 cards, without Jokers.' },
        {
          say: 'The red aces and the red Jacks, Queens and Kings stay in the box. The other 44 cards become a dungeon.',
          lit: [3],
        },
        {
          say: 'All 26 black cards are monsters. Their number is their strength: Jack 11, Queen 12, King 13 and ace 14.',
          lit: [0],
        },
        {
          say: 'The red cards help you. Nine diamonds are weapons, and nine hearts are potions.',
          lit: [1, 2],
        },
      ],
    },
    start: () => ({
      v: 1,
      room: deal('S5 D6 H4 C9'),
      dungeon: deal('C4 D9 S13 H10 S3 H9 S1 C1 S12 D8 H6 S4 C10'),
      health: MAX_HEALTH,
      weapon: null,
      discarded: 0,
      taken: 0,
      potionUsed: false,
      avoidedLast: false,
      phase: 'playing',
      score: null,
    }),
    steps: [
      {
        say: 'Welcome, scoundrel. The dungeon is the pile up here. A real one has all 44 cards, but we take a small one with 17. Get out alive.',
        look: ['[data-pile=""]'],
      },
      {
        say: 'Four cards make a room. Face three of them, in any order. The fourth one waits for the next room.',
      },
      {
        say: 'A monster! You have no weapon yet, so beat the 5 with bare hands. It costs you 5 of your 20 health.',
        do: fists('S5'),
      },
      { say: 'That hurt. Diamonds are weapons. Pick up the axe.', do: take('D6') },
      {
        say: 'A weapon takes its number off the hit. The monster has 9 and your axe 6, so you only lose 3.',
        do: take('C9'),
      },
      {
        say: 'Three cards are done, so three new ones came in. The potion you left is still here.',
        look: ['[data-card="hearts-4"]'],
      },
    ],
  },
  {
    title: 'Worn weapons',
    steps: [
      {
        say: 'Look at your axe. It has killed a 9, so from now on it only hits weaker monsters, not even another 9.',
        look: ['[data-card="diamonds-6"]', '[data-card="clubs-9"]'],
      },
      {
        say: 'The 4 is weaker, and the axe takes 6 off. Kill it without a scratch.',
        do: take('C4'),
      },
      {
        say: 'But now the axe only hits below 4, and a King is waiting. Take the new sword. It replaces the axe.',
        do: take('D9'),
      },
      {
        say: 'A fresh weapon hits everything. Jack counts 11, Queen 12 and King 13. So the King costs you 4.',
        do: take('S13'),
      },
      {
        say: 'Always kill the strong ones first. This sword can still hit everything up to a Queen.',
        look: ['[data-card="diamonds-9"]', '[data-card="spades-13"]'],
      },
    ],
  },
  {
    title: 'Potions',
    steps: [
      { say: 'You have 8 health left. Hearts are potions: drink the 10.', do: take('H10') },
      {
        say: 'Only the first potion in a room heals. A second one is thrown away. We do that with the 4, because the 9 is worth more later.',
        do: take('H4'),
      },
      {
        say: 'With the sword, the 3 would cost nothing. But then the sword would only hit below 3. You may always use bare hands, so spare it.',
        do: fists('S3'),
      },
      {
        say: 'That is the trick: decide what you carry over. The 9 of Hearts comes with you, and in the new room potions work again.',
        look: ['[data-card="hearts-9"]'],
      },
    ],
  },
  {
    title: 'Running away',
    steps: [
      {
        say: 'Two aces and a Queen! The ace is the worst monster of all: it counts 14.',
        look: ['[data-card="spades-1"]', '[data-card="clubs-1"]'],
      },
      {
        say: 'As long as you have not touched a card, you may avoid the whole room. Run!',
        do: { type: 'avoid' },
      },
      {
        say: 'Those four now lie under the dungeon and will come back. And you can never avoid two rooms in a row, so here you must fight.',
      },
      {
        say: 'Drink the 6. Your health never goes above 20, so you only gain 5.',
        do: take('H6'),
      },
      { say: 'Now the strong one first. The sword takes 9 off the 10.', do: take('C10') },
      { say: 'And then the weak one, for free.', do: take('S4') },
      {
        say: 'Here they are again. But now you are healthy, and a fresh axe is waiting. That is why you run in time.',
        look: ['[data-card="diamonds-8"]'],
      },
    ],
  },
  {
    title: 'The way out',
    steps: [
      { say: 'Your sword is worn. Swap it for the axe.', do: take('D8') },
      { say: 'Hit the ace first. It costs you 6.', do: take('S1') },
      { say: 'Then the Queen. She is below 14, so the axe still works.', do: take('S12') },
      {
        say: 'The dungeon is empty. In the last room you face everything, and you cannot run from it.',
      },
      {
        say: 'An ace is not below 12, so the axe is useless, and bare hands cost 14. You only have 9. Drink first!',
        do: take('H9'),
      },
      { say: 'Now you survive it. Finish the last monster with bare hands.', do: fists('C1') },
      { say: 'You are out! Your score is the health you have left.' },
      {
        say: 'End on a full 20 with a potion as your last card, and its number counts on top.',
      },
      {
        say: 'If you die, every monster left in the dungeon counts against you. So even a lost run is worth a fight.',
      },
    ],
  },
])
