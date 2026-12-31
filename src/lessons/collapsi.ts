import { SUITS } from '#/games/cards'
import { collapsi, SIMPLE, type CollapsiAction, type CollapsiState } from '#/games/collapsi'

import { deal } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']
/** Four rows of four stones, and two players who stand on their Jacks. */
function board(stones: string, pawns: number[], options: Partial<CollapsiState['options']>) {
  return (): CollapsiState => ({
    ...collapsi.create(1, 2, SIMPLE),
    options: { ...SIMPLE, ...options },
    pawns,
    turn: 0,
    step: 'move',
    tiles: deal(stones).map((card, i) => ({
      card,
      row: Math.floor(i / 4),
      col: i % 4,
      down: false,
    })),
  })
}
const crowd = () => ({
  ...collapsi.create(5, 4, { ...SIMPLE, board: 'big', choice: true }),
  first: 0,
  turn: 0,
})
const stone = (row: number, column: number) => `[aria-label$="row ${row}, column ${column}"]`
const move = (tile: number, shift: (CollapsiAction & { type: 'move' })['shift'] = null) =>
  ({ type: 'move', tile, shift }) as const

export const lesson = teach<CollapsiState, CollapsiAction>('collapsi', [
  {
    title: 'Walking',
    kit: {
      groups: [
        { name: 'The board', cards: deal('D11 H11 C1 D1 H1 S1 C2 D2 H2 S2 C3 D3 H3 S3 D4 H4') },
      ],
      steps: [
        {
          say: 'We only need 16 cards of an ordinary deck: all aces, Twos and Threes, two Fours and two Jacks. The other 36 stay in the box.',
        },
        {
          say: 'They are shuffled and laid out as a board, four by four. The two Jacks are where the players begin.',
        },
      ],
    },
    names,
    start: board('H11 D2 D4 C3 D11 C2 H3 D1 S2 H1 H4 H2 S3 C1 S1 D3', [0, 4], { match: true }),
    steps: [
      {
        say: 'You are the Fox and Mia is the Owl. Whoever can no longer move loses.',
      },
      {
        say: 'The stone you stand on tells you how far to walk, exactly. You begin on a Jack, which counts as 1.',
        look: [stone(1, 1)],
      },
      {
        say: 'The board has no end: walk out over the top edge, and you come back at the bottom. Go to the lit 3.',
        do: move(12),
        look: [stone(4, 1)],
      },
      {
        say: 'The stone you left has fallen, and nobody can walk there any more. Now Mia moves.',
        auto: [move(5)],
      },
      {
        say: 'You are on a 3, so take three steps. You may turn corners. The stone right above you is one step away, but three steps lead there as well.',
        do: move(8),
        look: [stone(3, 1)],
      },
      {
        say: 'Mia walks two steps, over the edge too.',
        auto: [move(13)],
      },
      {
        say: 'You may walk past other players, but not end on them. And no stone counts twice in one move.',
      },
      {
        say: 'Two steps: out over the left edge, then down.',
        do: move(15),
        look: [stone(4, 4)],
      },
      { say: 'Mia takes one step.', auto: [move(14)] },
    ],
  },
  {
    title: 'The last stone',
    names,
    steps: [
      {
        say: 'Six stones have fallen already. From now on count where Mia can go, not only yourself.',
      },
      { say: 'Three steps: up, up and to the left.', do: move(6), look: [stone(2, 3)] },
      { say: 'Mia stands on an ace and takes one step up.', auto: [move(10)] },
      {
        say: 'Now look at the Owl. It stands on a 4, so it needs a way of exactly four steps.',
        look: [stone(3, 3)],
      },
      {
        say: 'Your stone falls when you leave it. Then the Owl has only one way of four steps, and it ends on the 4 in the top row. Three steps take you there. Go!',
        do: move(2),
        look: [stone(1, 3)],
      },
      {
        say: 'Mia cannot move and loses the round. Often it is not about your own way, but about closing theirs.',
      },
      {
        say: 'One round can decide it all. In a match you also get a point for each stone that still stands, here 7, and the first with 16 wins.',
      },
    ],
  },
  {
    title: 'Sliding stones',
    names,
    scene: 'There is another way to play this. We lay out new stones for it.',
    start: board('D11 C3 H2 S1 C1 D2 D4 H3 S3 H1 H11 S2 C2 H4 D1 D3', [0, 10], { shift: true }),
    steps: [
      {
        say: 'In this variant, after each move you slide the row or column you stand in. Go to the 3, then choose the arrow down.',
        do: move(1, 'down'),
        look: [stone(1, 2), '[aria-label="Walk, then slide down"]'],
      },
      {
        say: 'The whole column moved. Mia does the same with a row.',
        auto: [move(14, 'left')],
      },
      {
        say: 'The board gets ragged. Over an edge you still come back at the other end of that line, but nobody can jump a gap.',
      },
    ],
  },
  {
    title: 'More players',
    names: ['You', 'Mia', 'Ben', 'Kim'],
    kit: {
      groups: [
        {
          name: 'The board',
          cards: SUITS.flatMap((suit) =>
            [1, 1, 2, 2, 3, 3, 4, 4, 11].map((rank, i) => ({
              id: `${suit}-${rank}-${i}`,
              rank,
              suit,
            })),
          ),
        },
      ],
      steps: [
        {
          say: 'Two more friends join, and they need a bigger board. So we take a second deck: every ace, 2, 3 and 4 of both, and four Jacks.',
        },
        { say: 'That makes 36 cards, laid out six by six.' },
      ],
    },
    start: crowd,
    steps: [
      {
        say: 'Three or four players take the big board, six by six. Two can choose it as well.',
      },
      {
        say: 'And this is a free start: the Jacks are gone, and everyone chooses a stone to begin on. Take the lit one.',
        do: { type: 'start', tile: 14 },
        look: [stone(3, 3)],
      },
      {
        say: 'The others choose too.',
        auto: [
          { type: 'start', tile: 9 },
          { type: 'start', tile: 27 },
          { type: 'start', tile: 32 },
        ],
      },
      {
        say: 'Whoever cannot move is out, and the last one standing wins. In a match everyone begins one round.',
      },
      {
        say: 'Then the first one out gets nothing, the next one a point, and so on. The points of all rounds decide.',
      },
    ],
  },
])
