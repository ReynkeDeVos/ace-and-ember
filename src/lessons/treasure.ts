import { SPADES, SURFACE, type TreasureAction, type TreasureState } from '#/games/treasure'

import { deal, one } from './cards'
import { teach } from './lesson'

/** Rows of the ground. A small letter lies face down, a dot is a cleared place. */
function ground(rows: string[], more: Partial<TreasureState> = {}) {
  return (): TreasureState => ({
    v: 1,
    grid: rows
      .join(' ')
      .split(' ')
      .map((name) =>
        name === '.' ? null : { card: one(name.toUpperCase()), open: name === name.toUpperCase() },
      ),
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
    ...more,
  })
}
const place = (cell: number) =>
  `[aria-label$="row ${Math.floor(cell / 5) + 1}, column ${(cell % 5) + 1}"]`
const dig = (cell: number) => ({ do: { type: 'dig', cell } as const, look: [place(cell)] })
const clear = (cell: number) => ({ do: { type: 'clear', cell } as const, look: [place(cell)] })

export const lesson = teach<TreasureState, TreasureAction>('treasure', [
  {
    title: 'Digging',
    start: ground([
      'C4 H6 C9 H2 C12',
      'c7 d10 h3 c5 h9',
      'h11 c2 d4 c8 h7',
      'd12 j c3 h10 d2',
      'c11 d6 h5 d9 c13',
      'h4 c10 d3 h12 d13',
      'd5 h8 k d7 c6',
      'h1 d11 d8 h13 d1',
    ]),
    steps: [
      {
        say: 'Thirteen diamonds lie in this ground. Dig them all out and come back up. Thirteen spades have to be enough.',
      },
      {
        say: 'The first row is open. Clubs are soil, and clearing soil is free. Clear the 4.',
        ...clear(0),
      },
      { say: 'Now you reach the closed card below. Turn it over.', ...dig(5) },
      { say: 'Soil again. Clear it.', ...clear(5) },
      {
        say: 'You reach every card beside your tunnel, also to the side. Turn over this one.',
        ...dig(6),
      },
      { say: 'A jewel! Treasure costs nothing to take.', ...clear(6) },
      { say: 'Dig on to the right.', ...dig(7) },
      {
        say: 'Hearts are rock. Turning one over costs a spade at once, and clearing it costs another.',
        ...clear(7),
      },
      {
        say: 'Eleven spades left. The open rocks in the first row cost only one. So what you can see is always cheaper.',
      },
    ],
  },
  {
    title: 'Traps',
    start: ground(
      [
        '. C9 H2 C12 H6',
        '. h8 c3 d4 c6',
        '. j d11 c5 h7',
        'c8 h10 d2 h3 d9',
        'c11 d6 h5 d5 c13',
        'h4 c1 d3 h12 d13',
        'd12 h9 k d7 c2',
        'h1 h11 d8 h13 d1',
      ],
      { at: 10, spades: 9, clubs: deal('C4 C7 C10'), diamonds: deal('D10') },
    ),
    steps: [
      {
        say: 'Two traps hide from the third row down, never in the lowest corners. Turn one over with your hands, and the dig is over.',
      },
      {
        say: 'A probe finds them from afar. For a spade it shows the next two cards in a straight line, and rock costs nothing extra. Probe to the right.',
        do: { type: 'probe', from: 10, direction: 'right' },
        look: [place(11)],
      },
      {
        say: 'There it is! An open trap waits. It goes off when two places beside it are cleared: above, below, left or right.',
        look: [place(11)],
      },
      {
        say: 'One is cleared already, and that is where you stand. Put soil back there. Filling costs a spade.',
        do: { type: 'fill', cell: 10, stay: 5 },
        look: [place(10)],
      },
      {
        say: 'Now the trap has solid ground on every side, and you can pass it on another one. A trap can never be cleared.',
      },
    ],
  },
  {
    title: 'Filling and trading',
    start: ground(
      [
        '. C9 H2 C12 H6',
        '. c8 c3 d4 c6',
        '. c5 d11 j h7',
        '. h10 d2 h3 d9',
        'c11 d6 h5 d5 c13',
        'h4 c1 c10 h12 d13',
        'd12 h9 k d7 c2',
        'h1 h11 d8 h13 d1',
      ],
      { at: 15, spades: 2, hearts: deal('H8'), clubs: deal('C4'), diamonds: deal('D10 D3') },
    ),
    steps: [
      {
        say: 'You move freely through your tunnel. If you fill a place in its middle, it is cut in two, and you choose your side. Stay up here.',
        do: { type: 'fill', cell: 5, stay: 0 },
        look: [place(5)],
      },
      {
        say: 'Soil goes in first, rock only when no soil is left. The lower part is out of reach until you dig through again.',
      },
      {
        say: 'One spade left! Diamonds buy more. Ten and above are worth 10 points, the others 5. Fifteen points buy one spade.',
        do: { type: 'trade', cardIds: ['diamonds-10', 'diamonds-3'] },
        look: [
          '[data-spot="trade"]',
          '[aria-label="10 of Diamonds, 10 points"]',
          '[aria-label="3 of Diamonds, 5 points"]',
        ],
      },
      {
        say: 'Traded diamonds still count as found. You only lose their points.',
      },
    ],
  },
  {
    title: 'Coming home',
    start: ground(
      [
        '. H9 H2 C12 H6',
        'C4 h8 c3 c10 c6',
        '. D7 c5 j h7',
        '. h10 . h3 .',
        'c11 . h5 . c13',
        'h4 c1 . h12 .',
        '. h1 k . c2',
        'c9 h11 . h13 .',
      ],
      {
        at: 10,
        spades: 3,
        clubs: deal('C7 C8'),
        diamonds: deal('D1 D2 D4 D5 D6 D8 D9 D11 D12 D13'),
        traded: deal('D10 D3'),
      },
    ),
    steps: [
      { say: 'The last diamond is right beside you.', ...clear(11) },
      {
        say: 'All thirteen! But you are not home yet. Your tunnel has to reach the surface, and the soil above still blocks it.',
        look: [place(5)],
      },
      {
        say: 'Clear it, and you have won: 100 points, plus the diamonds in your hands, plus 2 for every spade left.',
      },
      {
        say: 'You lose if you open a trap, set one off, turn over a rock without a spade, or have no move left.',
      },
      {
        say: 'For a harder dig add the Captain’s Skull before you start. It hides below the second row, and you have to clear it like a rock before you leave.',
      },
    ],
  },
])
