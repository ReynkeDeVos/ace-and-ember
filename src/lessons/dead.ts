import { cardsOf, joker, range } from '#/games/cards'
import type { DeadAction, DeadState } from '#/games/dead'

import { deal, ids, one, without } from './cards'
import { teach } from './lesson'

/**
 * The nine piles from the top left, then the twelve zombies: above, right, below and left.
 * A star marks an open zombie, a cross a beaten one.
 */
function night(piles: string, horde: string, deck: string, more: Partial<DeadState> = {}) {
  return (): DeadState => {
    const [cabin, next] = [deal(piles), deal(deck)]
    const drawn = more.drawn ? [more.drawn] : []
    return {
      v: 1,
      jokers: 2,
      cabin: cabin.map((card) => [card]),
      zombies: horde.split(' ').map((name) => ({
        card: one(name.replace(/\W/, '')),
        open: /\W/.test(name),
        dead: name.endsWith('+'),
      })),
      deck: [
        ...next,
        ...without([...cardsOf(range(1, 10)), joker(1), joker(2)], cabin, next, drawn),
      ],
      drawn: null,
      at: null,
      step: 'reveal',
      phase: 'playing',
      end: null,
      ...more,
    }
  }
}
const zombie = (n: number) => `[data-spot="zombie-${n}"]`
/** Plays on a pile, which glows by the card on top of it. */
const on = (pile: number, top: string) => ({
  do: { type: 'play', pile } as const,
  look: [`[data-card="${ids(top)[0]}"]`],
})

export const lesson = teach<DeadState, DeadAction>('dead', [
  {
    title: 'The cabin',
    start: night(
      'H7 C3 D9 S5 H2 C8 D4 S10 H6',
      'H11 C11 S13 D12 H13 S11 C12 D13 H12 S12 D11 C13',
      'D6 S9',
    ),
    steps: [
      {
        say: 'Twelve zombies stand around your cabin of nine piles. Beat all of them before your cards run out.',
      },
      {
        say: 'Each turn begins with a zombie. Turn one over.',
        do: { type: 'reveal', zombie: 1 },
        look: [zombie(1)],
      },
      {
        say: 'Then you draw a card and play it on a pile. On the same colour it has to be lower. Red on red: the 6 fits on the 7.',
        ...on(0, 'H7'),
      },
      { say: 'The next one.', do: { type: 'reveal', zombie: 4 }, look: [zombie(4)] },
      {
        say: 'On the other colour it has to be higher. Your black 9 goes on the red 6.',
        ...on(8, 'H6'),
      },
      {
        say: 'An equal number fits on both colours. A Joker fits everywhere, and everything fits on a Joker.',
      },
    ],
  },
  {
    title: 'Striking a Jack',
    start: night(
      'H7 C3 D9 S5 H2 C9 D4 S8 H6',
      'H11 C11* S13 D12 H13 S11 C12 D13 H12 S12 D11 C13',
      '',
      { drawn: one('D5'), step: 'play' },
    ),
    steps: [
      {
        say: 'The Jack of Clubs stands above the middle. Look down his line: the pile beside him, then two more.',
        look: [zombie(1)],
      },
      {
        say: 'Play on the pile right beside him, and the other two attack. Against a Jack they need 10 together. 2 and 8 will do.',
        ...on(1, 'C3'),
      },
      {
        say: 'Your 5 only opened the attack, it does not count. Strike!',
        do: { type: 'kill', zombie: 1 },
        look: [zombie(1)],
      },
      { say: 'One down. You may also let a zombie stand, if you want to strike another time.' },
    ],
  },
  {
    title: 'Queens and Kings',
    start: night(
      'H6 D5 D8 C2 S10 J D4 S9 H7',
      'H11 C11+ S13 H12* D13 S11 C12 C13 D12 S12 H13* D11',
      'H4',
      { drawn: one('C9'), step: 'play' },
    ),
    steps: [
      {
        say: 'A Queen needs 10 as well, and both cards have to be of her colour. The red 6 and 5 fit. Play beside her.',
        ...on(2, 'D8'),
      },
      { say: 'Strike the Queen.', do: { type: 'kill', zombie: 3 }, look: [zombie(3)] },
      {
        say: 'Now turn over the next zombie.',
        do: { type: 'reveal', zombie: 7 },
        look: [zombie(7)],
      },
      {
        say: 'A King falls only to 10 of his own suit. This King of Hearts laughs at your 10 of Spades. Play the 4 beside him anyway.',
        ...on(3, 'C2'),
      },
      {
        say: 'Nothing happened. Had the 10 been a heart, he would have fallen: a Joker has every suit, but it counts 0.',
        look: [zombie(10)],
      },
    ],
  },
  {
    title: 'Two at once',
    start: night(
      'H3 C9 S4 D8 H2 C8 S5 D4 H6',
      'H11* C13+ S13 D12+ H13 S11+ C12 D13 H12 C11* D11 S12',
      '',
      { drawn: one('D3'), step: 'play' },
    ),
    steps: [
      {
        say: 'Two Jacks at one corner, and both lines are strong enough. An equal number fits, so play the 3 on the 3.',
        ...on(0, 'H3'),
      },
      {
        say: 'One card beats only one zombie, so you choose. Tap the Jack on the left and strike him.',
        do: { type: 'kill', zombie: 9 },
        look: [zombie(9)],
      },
      {
        say: 'You lose if a card fits on no pile, or if no card is left to draw. So keep piles of both colours open.',
      },
      {
        say: 'With all twelve down you win, and the cards you have left are your score. Harder nights have one Joker, or none.',
      },
    ],
  },
])
