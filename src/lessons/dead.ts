import { cardsOf, joker, range } from '#/games/cards'
import type { DeadAction, DeadState } from '#/games/dead'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const cabin = deal('H7 C3 D9 S5 H2 C9 D4 S8 H6')
/** From the top left: three above, three on the right, three below, three on the left. */
const horde = deal('H11 C11 C12 H12 H13 S13 D12 D13 S12 S11 D11 C13')
/** The order that makes this night end well. */
const next = deal('D6 S9 D5 C10 J H10 C4 S6 D7 D8 S10 C7 C5 C8 D2 S7 C1')

const zombie = (n: number) => `[data-spot="zombie-${n}"]`
/** Plays on a pile, which glows by the card on top of it. */
const on = (pile: number, top: string) => ({
  do: { type: 'play', pile } as const,
  look: [`[data-card="${ids(top)[0]}"]`],
})
const turn = (n: number) => ({ do: { type: 'reveal', zombie: n } as const, look: [zombie(n)] })
const strike = (n: number) => ({ do: { type: 'kill', zombie: n } as const, look: [zombie(n)] })
const reveals = (n: number): DeadAction => ({ type: 'reveal', zombie: n })
const plays = (pile: number, beaten?: number): DeadAction[] => [
  { type: 'play', pile },
  ...(beaten === undefined ? [] : [{ type: 'kill', zombie: beaten } as const]),
]

/** One night, from the first zombie to the last. */
export const lesson = teach<DeadState, DeadAction>('dead', [
  {
    title: 'The cabin',
    kit: {
      groups: [
        { name: 'Zombies', cards: cardsOf([11, 12, 13]) },
        { name: 'Your cards', cards: [...cardsOf(range(1, 10)), joker(1), joker(2)] },
      ],
      steps: [
        { say: 'We play with one ordinary deck of 52 cards and two Jokers.' },
        {
          say: 'The Jacks, Queens and Kings are zombies. All twelve are shuffled and stand around your cabin, face down.',
          lit: [0],
        },
        {
          say: 'Everything else is yours: ace to 10 and both Jokers. Nine of these 42 cards build the cabin. The other 33 are your draw pile.',
          lit: [1],
        },
      ],
    },
    start: () => ({
      v: 1,
      jokers: 2,
      cabin: cabin.map((card) => [card]),
      zombies: horde.map((card) => ({ card, open: false, dead: false })),
      deck: [...next, ...without([...cardsOf(range(1, 10)), joker(1), joker(2)], cabin, next)],
      drawn: null,
      at: null,
      step: 'reveal',
      phase: 'playing',
      end: null,
    }),
    steps: [
      {
        say: 'Here is the cabin with its nine piles, and the draw pile is in the corner. Beat all twelve zombies before it runs out.',
        look: ['[data-pile=""]'],
      },
      { say: 'Each turn begins with a zombie. Turn one over.', ...turn(1) },
      {
        say: 'Then you draw a card and play it on a pile. On the same colour it has to be lower. Red on red: the 6 fits on the 7.',
        ...on(0, 'H7'),
      },
      { say: 'The next one.', ...turn(4) },
      {
        say: 'On the other colour it has to be higher. Your black 9 goes on the red 6.',
        ...on(8, 'H6'),
      },
      { say: 'So much for playing cards. Now we fight.' },
    ],
  },
  {
    title: 'Striking a Jack',
    steps: [
      { say: 'Turn the next one over.', ...turn(3) },
      {
        say: 'The Jack of Clubs stands above the middle. Look down his line: the pile beside him, then two more.',
        look: [zombie(1), ...ids('C3 H2 S8').map((id) => `[data-card="${id}"]`)],
      },
      {
        say: 'Play on the pile right beside him, and the other two attack. Against a Jack they need 10 together. 2 and 8 will do.',
        ...on(1, 'C3'),
      },
      {
        say: 'Your 5 only opened the attack, it does not count. Strike!',
        ...strike(1),
      },
      { say: 'One down. You may also let a zombie stand, if you want to strike another time.' },
    ],
  },
  {
    title: 'Queens and Kings',
    steps: [
      { say: 'On we go.', ...turn(7) },
      {
        say: 'Look at the Queen of Hearts. She needs 10 as well, and both cards have to be of her colour. The red 5 and 6 fit. Play beside her.',
        ...on(2, 'D9'),
      },
      { say: 'Strike the Queen.', ...strike(3) },
      {
        say: 'A King falls only to 10 of his own suit. For the King of Hearts, the two piles in his row must show hearts.',
        look: [zombie(4)],
      },
      { say: 'First the next zombie.', ...turn(0) },
      {
        say: 'A Joker! It fits everywhere, and everything fits on it. In an attack it has every suit, but it counts 0. Put it in the middle.',
        ...on(4, 'H2'),
      },
      { say: 'Next one.', ...turn(9) },
      { say: 'And here is the 10 of Hearts. Put it into his row too.', ...on(3, 'S5') },
      { say: 'Everything is ready.', ...turn(10) },
      {
        say: 'Now open the attack: play beside the King.',
        ...on(5, 'C9'),
      },
      { say: '10 of Hearts and a Joker. Strike the King!', ...strike(4) },
    ],
  },
  {
    title: 'Two at once',
    steps: [
      { say: 'Turn another one over.', ...turn(11) },
      {
        say: 'Two Jacks stand at the top left corner. An equal number fits on both colours, so play the 6 on the 6.',
        ...on(0, 'D6'),
      },
      {
        say: 'Both lines are strong enough. But one card beats only one zombie, so you choose. Tap the Jack on the left and strike him.',
        ...strike(9),
      },
      { say: 'The other one is next.', ...turn(2) },
      { say: 'Play on the corner again.', ...on(0, 'S6') },
      { say: 'And strike.', ...strike(0) },
      { say: 'Five are down. Now you know enough for the rest of the night.' },
    ],
  },
  {
    title: 'The rest of the night',
    steps: [
      {
        say: 'You turn over the last ones. When all are open, you only draw and play.',
        auto: [reveals(5), ...plays(4), reveals(6), ...plays(6, 6), reveals(8), ...plays(8, 5)],
        fast: true,
      },
      {
        say: 'Each card prepares the next attack. One after the other falls.',
        auto: [...plays(7, 7), ...plays(6, 11), ...plays(3, 10), ...plays(8, 8)],
        fast: true,
      },
      { say: 'Only the Queen of Clubs is left. Play beside her.', ...on(2, 'C10') },
      { say: 'The black 4 and 7 in her line make 11. Strike!', ...strike(2) },
      {
        say: 'All twelve are down, and you have won. The cards you have left are your score.',
      },
      {
        say: 'You lose if a card fits on no pile, or if no card is left to draw. So keep piles of both colours open.',
      },
      { say: 'Harder nights have only one Joker, or none.' },
    ],
  },
])
