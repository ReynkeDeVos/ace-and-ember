import { cardsOf, joker, range } from '#/games/cards'
import type { LoopAction, LoopState } from '#/games/loop'

import { deal, without } from './cards'
import { teach } from './lesson'

/** Rooms from the top of the temple on. A star marks an open one. */
function temple(line: string, more: Partial<LoopState> = {}, size = 53) {
  return (): LoopState => {
    const cards = deal(line.replaceAll('*', ''))
    const open = line.split(' ').map((name) => name.endsWith('*'))
    const others = without(
      [...cardsOf(range(1, 13)), joker()],
      cards,
      more.loot ?? [],
      more.notes ?? [],
    )
    return {
      v: 1,
      temple: [...cards, ...others]
        .slice(0, size)
        .map((card, i) => ({ card, open: open[i] ?? false })),
      notes: [],
      loot: [],
      phase: 'playing',
      ...more,
    }
  }
}
const WALK_HERE: LoopAction = { type: 'explore', from: 0 }
const WALK_NEXT: LoopAction = { type: 'explore', from: 1 }

export const lesson = teach<LoopState, LoopAction>('loop', [
  {
    title: 'Look and walk',
    start: temple('H5 C3 S8 D4 C9 S2 D7 H10 C6 S9 D3 H4 C10'),
    steps: [
      {
        say: 'This deck is a temple in the shape of a ring, and you stand on its top card. Loot the four aces, then leave through the exit.',
      },
      {
        say: 'It is dark. Look around: that opens your room and the next one.',
        do: { type: 'look' },
      },
      {
        say: 'An open number is a way forward. The 5 takes you exactly five rooms on. Walk 5.',
        do: WALK_HERE,
      },
      {
        say: 'You landed in a closed room, so nothing happens. The rooms you passed now wait at the far end of the ring.',
      },
      { say: 'Your new room is dark. Look around again.', do: { type: 'look' } },
      {
        say: 'You may also walk by the number of the next room. Take the 7 this time.',
        do: WALK_NEXT,
      },
      {
        say: 'You always walk forward, and the big ring shows where each number ends. High numbers go round and round when the ring gets short.',
      },
    ],
  },
  {
    title: 'Loot and traps',
    start: temple('C4* H7* S9 D3 D1* C2 H5 S13* C6 D9 D8* H3 S4 C10 D12 H9 S6 C8 D5 H2', {}, 20),
    steps: [
      {
        say: 'Later in the same raid. Some rooms are open already, so you see what waits for you.',
      },
      {
        say: 'Walk 7 would end on the King. Jacks, Queens and Kings are traps. Landing on an open one ends the raid. Walking past it is safe.',
      },
      { say: 'Walk 4 ends on an ace. That is what you came for.', do: WALK_HERE },
      {
        say: 'You loot what you land on, if it is open. The card leaves the temple, and the ring gets shorter.',
      },
      { say: 'Look around in the new room.', do: { type: 'look' } },
      {
        say: 'Now the 2 leads straight to the King. The 5 ends on an open 8. Numbers are loot too.',
        do: WALK_NEXT,
      },
      {
        say: 'All your loot counts for the score. But a number you carry away is also one way less.',
      },
    ],
  },
  {
    title: 'Your notes',
    start: temple('H2* S6* C3 H1 D9 C10 S4 D11 H8 C5 S10 D6', { loot: deal('D1 D8') }, 40),
    steps: [
      {
        say: 'You need not walk. Mark the number you stand on: it goes into your notes, and the next room becomes yours.',
        do: { type: 'mark' },
      },
      { say: 'Your notes hold three numbers. Mark the 6 as well.', do: { type: 'mark' } },
      { say: 'Now you stand in the dark again, so you can look.', do: { type: 'look' } },
      {
        say: 'An ace right beside you, but no number is a 1. Put the 2 back on top. Then every room lies one step further away.',
        do: { type: 'return', cardId: 'hearts-2' },
        look: ['[aria-label="Put the 2 of Hearts back on top"]'],
      },
      { say: 'And now the 2 ends exactly on the ace.', do: WALK_HERE },
      {
        say: 'That is the whole art. Notes shift the ring until a walk ends where you want it to.',
      },
    ],
  },
  {
    title: 'The exit',
    start: temple(
      'C5* D3* S7 J* H4* C8 D10 S1* C7 D6 H9 S5 C2 D13 H11 S3',
      { loot: deal('D1 H1 C1 D8 H6') },
      16,
    ),
    steps: [
      { say: 'Three aces are yours. The door ahead is the exit. Try it: walk 3.', do: WALK_NEXT },
      {
        say: 'It stays shut until you carry all four aces. Landing here too early costs you nothing.',
      },
      { say: 'The last ace is four rooms ahead. Get it.', do: WALK_NEXT },
      {
        say: 'All four! Now you only have to land on the exit once more. Then you are out, with everything you carry.',
      },
      {
        say: 'You are lost if no move is left: no dark room to open, no number to walk by, and no note to put back.',
      },
      { say: 'So never use up your last numbers. Good luck in the temple.' },
    ],
  },
])
