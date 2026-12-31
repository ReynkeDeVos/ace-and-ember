import { type CaptureAction, type CaptureState } from '#/games/capture'
import { cardsOf, joker, range } from '#/games/cards'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const base: Omit<CaptureState, 'enemies' | 'row' | 'deck' | 'hand'> = {
  v: 1,
  // The first shuffle brings back the 6 of Hearts.
  rng: 18,
  discard: [],
  lost: [],
  step: 'act',
  round: 1,
  phase: 'playing',
}
const row = deal('S9 H6 D8 C7')
/** Who joins the row next. Nobles come late, so the row stays easy to read. */
const next = deal('S13 H10 C11 S5 H5')
const hand = deal('H4 H3 C2 S4')
const draw = (cards = ''): CaptureAction => ({ type: 'draw', cardIds: ids(cards) })
const capture = (enemy: string, cards: string): CaptureAction => ({
  type: 'capture',
  enemyId: ids(enemy)[0]!,
  cardIds: ids(cards),
})

export const lesson = teach<CaptureState, CaptureAction>('capture', [
  {
    title: 'Catching beasts',
    kit: {
      groups: [
        { name: 'Yours', cards: [...cardsOf([2, 3, 4]), joker(1), joker(2)] },
        { name: 'Beasts', cards: cardsOf(range(5, 10)) },
        { name: 'Nobles', cards: cardsOf([1, 11, 12, 13]) },
      ],
      steps: [
        {
          say: 'We play with one ordinary deck of 52 cards and two Jokers. It is split into two piles.',
        },
        {
          say: 'The weak cards are yours: every 2, 3 and 4, and both Jokers. These 14 cards are your first pile.',
          lit: [0],
        },
        {
          say: 'The other 40 cards are the wild. Everything from 5 to 10 is a beast. Aces, Jacks, Queens and Kings are nobles.',
          lit: [1, 2],
        },
      ],
    },
    start: () => ({
      ...base,
      row,
      hand,
      enemies: [
        ...next,
        ...without(cardsOf([1, ...range(5, 13)]), row, next).toSorted(
          (a, b) => (a.rank % 11) - (b.rank % 11),
        ),
      ],
      deck: deal('S3 S2 J D4 D2 C3 H2 D3 C4 K'),
    }),
    steps: [
      {
        say: 'The wild comes to you in a row of four. Below lie your own pile and your hand of four cards.',
        look: [
          '[aria-label="Enemies"]',
          '[data-pile=""]',
          ...ids('H4 H3 C2 S4').map((id) => `[data-card="${id}"]`),
        ],
      },
      {
        say: 'The wild hides sixteen nobles: the four aces, and every Jack, Queen and King. Bring all of them to your side.',
      },
      {
        say: 'Spend cards of the beast’s own suit. Together they have to reach its number, and more is fine. Catch the 6 with your 4 and your 3.',
        do: capture('H6', 'H4 H3'),
      },
      {
        say: 'All three went to your discard pile. When your deck runs out, that pile becomes your new deck. Then the 6 fights for you.',
      },
      {
        say: 'A new round. First throw away what you do not need, then your hand fills up to four. The 2 of Clubs can go.',
        do: draw('C2'),
      },
      { say: 'Three spades! 4, 3 and 2 make exactly 9.', do: capture('S9', 'S4 S3 S2') },
      {
        say: 'A King! Jacks count 11, Queens 12, Kings 13 and aces 14. For them you need strong beasts.',
        look: ['[data-card="spades-13"]'],
      },
    ],
  },
  {
    title: 'The Joker',
    steps: [
      { say: 'You hold a Joker. Keep it, and draw three cards.', do: draw() },
      {
        say: 'A Joker counts as much as the best card of that suit in your hand. Beside your 4 it is another 4, and that makes 8.',
        do: capture('D8', 'D4 J'),
      },
      {
        say: 'Without a diamond in your hand the Joker would have been worth nothing against it.',
      },
    ],
  },
  {
    title: 'When nothing fits',
    steps: [
      { say: 'Fill your hand again.', do: draw() },
      {
        say: 'No suit is strong enough here. But you have to act, so you can yield: the beast in front leaves and takes one of your cards.',
      },
      {
        say: 'Both are lost for good. Give it the 2 of Diamonds.',
        do: { type: 'yield', cardId: 'diamonds-2' },
      },
      { say: 'The row moves up. Keep your cards and draw.', do: draw() },
      {
        say: 'Now the King stands in front. If you yield to him he is lost, and so is the game. A noble of your own must never go either.',
      },
      {
        say: 'Drive him away instead. Two of your cards are lost for good, and any beast you choose goes back under its pile.',
        do: { type: 'sacrifice', enemyId: 'spades-13', cardIds: ids('H2 D3') },
      },
      {
        say: 'He comes back later, and by then you want better spades. Losing weak cards also makes your deck stronger.',
      },
    ],
  },
  {
    title: 'Your own beasts',
    steps: [
      {
        say: 'Draw two. Your deck only has one card left, so your discard pile is shuffled and becomes the new deck.',
        do: draw(),
        // What comes next is what the beasts of the first rounds are good for.
        stack: (state) => ({
          ...state,
          deck: [
            ...deal('H4 S9 D8').filter(({ id }) => state.deck.some((card) => card.id === id)),
            ...without(state.deck, deal('H4 S9 D8')),
          ],
        }),
      },
      {
        say: 'Look, the 6 of Hearts is on your side now. And you can catch the Jack: 3 and 4, and the Joker is another 4. That makes 11.',
        do: capture('C11', 'C3 C4 K'),
      },
      { say: 'Your first noble. Draw three.', do: draw() },
      {
        say: 'Strong cards at last! 6 and 4 make 10, so catch the big one in front.',
        do: capture('H10', 'H6 H4'),
      },
      {
        say: 'That is how it grows: every beast you catch helps you to catch a stronger one.',
      },
    ],
  },
  {
    title: 'The last noble',
    scene: 'Many rounds later. We clear the table and go to the end of a good hunt.',
    start: () => ({
      ...base,
      round: 24,
      row: deal('H12 S8'),
      hand: deal('H9 H5 D10 S11'),
      enemies: [],
      deck: [],
      discard: deal('D1 S1 C1 H1 D11 D12 D13 C11 C12 C13 S12 S13 H11 H13 D9 C10'),
      lost: deal('C2 C3 H2 D4 S2 S3 D2'),
    }),
    steps: [
      {
        say: 'Fifteen nobles are yours, and the Queen of Hearts is the last one. 9 and 5 make 14.',
        do: capture('H12', 'H9 H5'),
      },
      {
        say: 'All sixteen! But you only win when no beast is left at all. So the 8 has to go as well, caught or given away.',
      },
      { say: 'Draw first.', do: draw() },
      { say: 'Your Jack of Spades is strong enough alone.', do: capture('S8', 'S11') },
      {
        say: 'The wild is empty, and you have won. You lose when a noble is lost for good, or when you have no card left.',
      },
      { say: 'Keep your deck small and strong, and catch high beasts of all four suits.' },
    ],
  },
])
