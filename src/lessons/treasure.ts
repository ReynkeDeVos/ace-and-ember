import { cardsOf, joker, range } from '#/games/cards'
import { COLS, SPADES, SURFACE, type TreasureAction, type TreasureState } from '#/games/treasure'

import { one } from './cards'
import { teach } from './lesson'

/** The ground from the top. A small letter lies face down. */
const GROUND = [
  'C4 H6 C9 H2 C12',
  'c7 h3 c5 h9 h11',
  'd10 d3 j c2 h7',
  'd4 d7 d11 c8 h10',
  'h8 c6 d5 c3 h4',
  'h5 k d8 d9 c13',
  'c10 d2 d13 d6 h12',
  'h1 c1 d12 d1 h13',
]
const at = (row: number, column: number) => (row - 1) * COLS + column - 1
const place = (row: number, column: number) => `[aria-label$="row ${row}, column ${column}"]`
const dig = (row: number, column: number): TreasureAction => ({
  type: 'dig',
  cell: at(row, column),
})
const clear = (row: number, column: number): TreasureAction => ({
  type: 'clear',
  cell: at(row, column),
})
const both = (row: number, column: number) => [dig(row, column), clear(row, column)]

/** One dig, from the first shovel to the way back up. */
export const lesson = teach<TreasureState, TreasureAction>('treasure', [
  {
    title: 'Digging',
    kit: {
      groups: [
        { name: 'Your spades', cards: cardsOf(range(1, 13), ['spades']) },
        { name: 'Soil', cards: cardsOf([...range(1, 10), 12, 13], ['clubs']) },
        { name: 'Rock', cards: cardsOf(range(1, 13), ['hearts']) },
        { name: 'Treasure', cards: cardsOf(range(1, 13), ['diamonds']) },
        { name: 'Traps', cards: [joker(1), joker(2)] },
        { name: 'In the box', cards: cardsOf([11], ['clubs']), out: true },
      ],
      steps: [
        {
          say: 'We play with one ordinary deck of 52 cards and two Jokers. The suit decides what a card is.',
        },
        { say: 'All thirteen spades are yours. You pay with them while you dig.', lit: [0] },
        {
          say: 'Everything else is buried. Clubs are soil, hearts are rock, and diamonds are the treasure.',
          lit: [1, 2, 3],
        },
        {
          say: 'The two Jokers are traps. One club, any of them, stays in the box, so 40 cards fill the ground.',
          lit: [4, 5],
        },
      ],
    },
    start: () => ({
      v: 1,
      grid: GROUND.join(' ')
        .split(' ')
        .map((name) => ({ card: one(name.toUpperCase()), open: name === name.toUpperCase() })),
      at: SURFACE,
      spades: SPADES,
      clubs: [],
      hearts: [],
      diamonds: [],
      skull: 'none',
      traded: [],
      phase: 'playing',
      end: null,
      trap: null,
    }),
    steps: [
      {
        say: 'This is the ground, and only its first row is open. Dig out all thirteen diamonds and come back up. Your spades have to be enough.',
      },
      {
        say: 'Clearing soil is free. Clear the 4.',
        do: clear(1, 1),
        look: [place(1, 1)],
      },
      {
        say: 'Now you reach the closed card below. Turn it over.',
        do: dig(2, 1),
        look: [place(2, 1)],
      },
      { say: 'Soil again. Clear it.', do: clear(2, 1), look: [place(2, 1)] },
      {
        say: 'You reach every card beside your tunnel, also to the side. Turn over this one.',
        do: dig(2, 2),
        look: [place(2, 2)],
      },
      {
        say: 'Hearts are rock. Turning one over cost you a spade, and clearing it would cost another. A rock that is already open only costs one.',
      },
      { say: 'Leave it, and dig down instead.', do: dig(3, 1), look: [place(3, 1)] },
      { say: 'A diamond! Treasure costs nothing. Take it.', do: clear(3, 1), look: [place(3, 1)] },
    ],
  },
  {
    title: 'Traps',
    steps: [
      {
        say: 'From the third row down it gets dangerous. Two traps hide there, but never in the two lowest corners. Turn one over with your hands, and the dig is over.',
      },
      {
        say: 'A probe is safe. For one spade it opens the next two cards in a straight line, and rock costs nothing extra. Probe to the right.',
        do: { type: 'probe', from: at(3, 1), direction: 'right' },
        look: [place(3, 2)],
      },
      {
        say: 'There it is! An open trap waits. It goes off as soon as two places beside it are cleared: above, below, left or right.',
        look: [place(3, 3)],
      },
      {
        say: 'One place is allowed, so take the diamond beside it.',
        do: clear(3, 2),
        look: [place(3, 2)],
      },
      {
        say: 'You dig on below, and find even more.',
        auto: [...both(4, 1), ...both(4, 2), dig(4, 3)],
        fast: true,
      },
      {
        say: 'Stop! This diamond lies right under the trap. Taking it would clear a second place, and the trap would go off.',
        look: [place(4, 3), place(3, 3)],
      },
    ],
  },
  {
    title: 'Filling',
    steps: [
      {
        say: 'So put something back on its left. Filling a place costs a spade. Soil goes in first, and rock only when you have no soil.',
        do: { type: 'fill', cell: at(3, 2), stay: at(4, 2) },
        look: [place(3, 2)],
      },
      { say: 'Now it is safe. Take the diamond.', do: clear(4, 3), look: [place(4, 3)] },
      {
        say: 'A trap itself can never be cleared. You probe down and find a good way.',
        auto: [
          { type: 'probe', from: at(4, 3), direction: 'down' },
          clear(5, 3),
          clear(6, 3),
          ...both(7, 3),
        ],
        fast: true,
      },
      {
        say: 'The other trap still hides somewhere. Probe to the left.',
        do: { type: 'probe', from: at(6, 3), direction: 'left' },
        look: [place(6, 2)],
      },
      {
        say: 'There it is, and you have cleared the place on its right. Turn over the card below it.',
        do: dig(7, 2),
        look: [place(7, 2)],
      },
      {
        say: 'You want this one too. So fill the tunnel beside the trap. That cuts it in two, and you choose your side: touch it twice to stay below.',
        do: { type: 'fill', cell: at(6, 3), stay: at(7, 3) },
        look: [place(6, 3)],
      },
      { say: 'And take it.', do: clear(7, 2), look: [place(7, 2)] },
      {
        say: 'You move freely through your tunnel, but the upper part is out of reach now. You have to dig a new way up.',
      },
    ],
  },
  {
    title: 'Coming home',
    steps: [
      {
        say: 'If you run low, diamonds buy spades: 10 and above are worth 10 points, the others 5. Try it once: 15 points buy one spade.',
        do: { type: 'trade', cardIds: ['diamonds-10', 'diamonds-3'] },
        look: [
          '[data-spot="trade"]',
          '[aria-label="10 of Diamonds, 10 points"]',
          '[aria-label="3 of Diamonds, 5 points"]',
        ],
      },
      { say: 'Traded diamonds still count as found. You only lose their points.' },
      {
        say: 'You dig on and find the last ones.',
        auto: [...both(8, 3), ...both(7, 4), ...both(8, 4), ...both(6, 4)],
        fast: true,
      },
      {
        say: 'All thirteen! But you are not home yet. Your tunnel has to reach the surface. Turn over the card above you.',
        do: dig(5, 4),
        look: [place(5, 4)],
      },
      {
        say: 'Only soil. Clear it, and you are back in your old tunnel.',
        do: clear(5, 4),
        look: [place(5, 4)],
      },
      {
        say: 'You are up, and you have won: 100 points, plus the diamonds in your hands, plus 2 for every spade left.',
      },
      {
        say: 'You lose if you turn over a trap, set one off, turn over a rock without a spade, or have no move left.',
      },
      {
        say: 'For a harder dig add the Captain’s Skull before you start. It hides below the second row, and you have to clear it like a rock before you leave.',
      },
    ],
  },
])
