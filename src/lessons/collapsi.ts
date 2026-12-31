import { collapsi, SIMPLE, type CollapsiAction, type CollapsiState } from '#/games/collapsi'

import { deal } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']
/** Four rows of four stones. */
const STONES = 'D11 C3 H2 S1 C1 D2 D4 H3 S3 H1 H11 S2 C2 H4 D1 D3'

function board(
  pawns: [mine: number, theirs: number],
  options: Partial<CollapsiState['options']> = {},
  standing?: number[],
) {
  return (): CollapsiState => ({
    ...collapsi.create(1, 2, SIMPLE),
    options: { ...SIMPLE, ...options },
    pawns,
    turn: 0,
    step: 'move',
    tiles: deal(STONES).map((card, i) => ({
      card,
      row: Math.floor(i / 4),
      col: i % 4,
      down: standing ? !standing.includes(i) : false,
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
    names,
    start: board([0, 10]),
    steps: [
      {
        say: 'You are the Fox and Mia is the Owl. Whoever can no longer move loses.',
      },
      {
        say: 'The stone you stand on tells you how far to walk, exactly. You begin on a Jack, which counts as 1. Go to the 3 beside you.',
        do: move(1),
        look: [stone(1, 2)],
      },
      {
        say: 'The stone you left has fallen, and nobody can walk there any more. Now Mia moves.',
        auto: [move(14)],
      },
      {
        say: 'You are on a 3, so take three steps. You may turn corners. Walk out over the top edge and you come back at the bottom. Go to the lit 3.',
        do: move(8),
        look: [stone(3, 1)],
      },
      { say: 'Mia takes one step.', auto: [move(15)] },
      {
        say: 'You may pass other players, but not end on them. And no stone counts twice in one move.',
      },
    ],
  },
  {
    title: 'The last stone',
    names,
    start: board([5, 14], { match: true }, [0, 1, 2, 5, 14]),
    steps: [
      {
        say: 'Not much is left. Mia stands on an ace and has to walk one step. The only stone Mia can reach is the 2 in the top row, over the edge.',
        look: [stone(1, 3)],
      },
      {
        say: 'You have two steps. Take that stone away from Mia.',
        do: move(2),
        look: [stone(1, 3)],
      },
      {
        say: 'Mia cannot move and loses the round. Often it is not about your own way, but about closing theirs.',
      },
      {
        say: 'One round can decide it all. In a match you also get a point for each stone that still stands, and the first with 16 wins.',
      },
    ],
  },
  {
    title: 'Sliding stones',
    names,
    start: board([0, 10], { shift: true }),
    steps: [
      {
        say: 'A variant: after each move you slide the row or column you stand in. Go to the 3, then choose the arrow down.',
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
