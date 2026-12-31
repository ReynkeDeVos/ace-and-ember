import { cardsOf, joker, range } from '#/games/cards'
import type { LoopAction, LoopState } from '#/games/loop'

import { deal } from './cards'
import { teach } from './lesson'

const LOOK: LoopAction = { type: 'look' }
const WALK_HERE: LoopAction = { type: 'explore', from: 0 }
const WALK_NEXT: LoopAction = { type: 'explore', from: 1 }

/** A small temple with 18 rooms, raided from the first look to the way out. */
export const lesson = teach<LoopState, LoopAction>('loop', [
  {
    title: 'Look and walk',
    kit: {
      groups: [
        { name: 'Jewels', cards: cardsOf([1]) },
        { name: 'Exit', cards: [joker()] },
        { name: 'Loot', cards: cardsOf(range(2, 10)) },
        { name: 'Traps', cards: cardsOf([11, 12, 13]) },
      ],
      steps: [
        {
          say: 'We play with one ordinary deck of 52 cards and one Joker. Together they build a temple with 53 rooms.',
        },
        { say: 'The four aces are the jewels you came for.', lit: [0] },
        {
          say: 'The cards from 2 to 10 are rooms with loot. Every Jack, Queen and King is a trap.',
          lit: [2, 3],
        },
        {
          say: 'The Joker is the only way out. All cards are shuffled and laid in a ring, face down.',
          lit: [1],
        },
      ],
    },
    start: () => ({
      v: 1,
      temple: deal('D2 D1 S1 S5 S2 D12 C13 J H10 H9 C1 D5 C5 H13 C10 D8 H3 H1').map((card) => ({
        card,
        open: false,
      })),
      notes: [],
      loot: [],
      phase: 'playing',
    }),
    steps: [
      {
        say: 'Here is the ring, and you stand on its top card. Take the four aces, then leave through the exit.',
      },
      {
        say: 'A real temple has 53 rooms. We raid a small one with 18. It is dark, so look around: that opens your room and the next one.',
        do: LOOK,
      },
      {
        say: 'An ace, right beside you! But the number you walk by decides where you end. Your 2 takes you exactly two rooms on. Walk 2.',
        do: WALK_HERE,
      },
      {
        say: 'You ended in a closed room, so nothing happens. The two rooms you left now wait at the far end of the ring.',
      },
      { say: 'It is dark again. Look around.', do: LOOK },
      {
        say: 'You stand on an ace now, but looking at it does not make it yours. You only take what you land on, and only if it is already open.',
      },
      {
        say: 'You may also walk by the number of the next room. Count along the row below: walk 5.',
        do: WALK_NEXT,
      },
    ],
  },
  {
    title: 'Loot',
    steps: [
      { say: 'Dark again. Look around.', do: LOOK },
      {
        say: 'You found the exit. Remember where it is. You still need the aces, so walk 10.',
        do: WALK_NEXT,
      },
      { say: 'Look around once more.', do: LOOK },
      {
        say: 'You are almost all the way round, and the rooms from the start lie ahead, open. The 2 ends on the first ace. Take it!',
        do: WALK_NEXT,
      },
      {
        say: 'An ace is yours. Its card has left the temple, so the ring is now one room shorter.',
      },
      { say: 'The 5 ends on the exit. Try it.', do: WALK_NEXT },
      {
        say: 'It stays shut until you carry all four aces. Landing here too early costs you nothing.',
      },
      { say: 'Walk 10 again. One room is gone, so now it ends on an ace.', do: WALK_NEXT },
    ],
  },
  {
    title: 'Your notes',
    steps: [
      {
        say: 'Two aces. You need not walk: you can mark the number you stand on. It goes into your notes, and you step into the next room.',
        do: { type: 'mark' },
      },
      {
        say: 'Your notes hold up to three numbers. And the ring is one room shorter again, which changes where every walk ends.',
      },
      { say: 'Walk 5 to the exit once more.', do: WALK_NEXT },
      { say: 'And 10 rooms on lies the third ace.', do: WALK_NEXT },
      {
        say: 'Only one is left. Mark this 5 as well, you will need it soon.',
        do: { type: 'mark' },
      },
      { say: 'Look around.', do: LOOK },
    ],
  },
  {
    title: 'Traps',
    steps: [
      {
        say: 'A Queen! Jacks, Queens and Kings are traps. Landing on an open one ends the raid. You cannot walk by her number either.',
        look: ['[data-card="diamonds-12"]'],
      },
      {
        say: 'Walking past a trap is safe. So put the 5 from your notes back on top of the temple. You stand on it at once.',
        do: { type: 'return', cardId: 'spades-5' },
        look: ['[aria-label="Put the 5 of Spades back on top"]'],
      },
      {
        say: 'Now the 2 would end right on the Queen. The 5 takes you past her, to the open 10.',
        do: WALK_HERE,
      },
      {
        say: 'Numbers are loot too, and all your loot counts for the score. But a number you carry away is also one way less.',
      },
      { say: 'Look around.', do: LOOK },
      {
        say: 'The last ace is right beside you, but no number is a 1. Put your 2 back on top. Then every room lies one step further away.',
        do: { type: 'return', cardId: 'diamonds-2' },
        look: ['[aria-label="Put the 2 of Diamonds back on top"]'],
      },
      { say: 'And now the 2 ends exactly on the ace.', do: WALK_HERE },
      {
        say: 'All four! That is the whole art: notes shift the ring until a walk ends where you want it to.',
      },
    ],
  },
  {
    title: 'The exit',
    steps: [
      { say: 'Now get out. Look around.', do: LOOK },
      { say: 'The exit is far away. Walk 5 to get closer.', do: WALK_HERE },
      { say: 'And look around.', do: LOOK },
      {
        say: 'There is a 5 beside you, and the exit is five rooms ahead. You have to land on it exactly. Go!',
        do: WALK_NEXT,
      },
      {
        say: 'You are out, with everything you carry. Your score is the number of cards you took.',
      },
      {
        say: 'You are lost if no move is left: no dark room to open, no number to walk by, and no note to put back.',
      },
      { say: 'So never use up your last numbers. Good luck in the temple.' },
    ],
  },
])
