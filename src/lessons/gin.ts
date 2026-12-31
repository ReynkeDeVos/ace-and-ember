import { cardsOf, range } from '#/games/cards'
import { gin, type GinAction, type GinState } from '#/games/gin'

import { deal, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']

function table(mine: string, theirs: string, open: string, next: string, more: object = {}) {
  return (): GinState => {
    const [a, b, pile, first] = [deal(mine), deal(theirs), deal(open), deal(next)]
    return {
      ...gin.create(1, 2, { mode: 'classic' }),
      dealer: 1,
      turn: 0,
      step: 'draw',
      cards: [a, b],
      pile,
      stock: [...first, ...without(cardsOf(range(1, 13)), a, b, pile, first)],
      ...more,
    }
  }
}
const OPEN = '[aria-label^="Open card"]'
const HIDDEN = '[aria-label^="Hidden cards"]'

export const lesson = teach<GinState, GinAction>('gin', [
  {
    title: 'Sets and runs',
    names,
    start: table(
      'H4 H5 H6 C9 D9 S9 C2 S3 D7 S12',
      'S10 S11 S13 C4 D4 S4 D13 C6 H8 C13',
      'C1 H7',
      'D5 D1',
    ),
    steps: [
      {
        say: 'Turn your ten cards into melds. A run is three or more in a row of one suit, like your hearts. The coloured bar marks it.',
        look: ['[data-card="hearts-4"]', '[data-card="hearts-5"]', '[data-card="hearts-6"]'],
      },
      {
        say: 'A set is three or four cards of the same number, like your Nines. A card can only be in one meld.',
        look: ['[data-card="clubs-9"]', '[data-card="diamonds-9"]', '[data-card="spades-9"]'],
      },
      {
        say: 'All the rest is deadwood: 22 now. An ace is always low and counts 1, court cards count 10. You want as little of it as possible.',
      },
      {
        say: 'Each turn you take one card and throw one away. The open 7 of Hearts makes your run longer. Take it.',
        do: { type: 'take' },
        look: [OPEN],
      },
      {
        say: 'Now throw one away, but never the open card you just took. The Queen costs you the most.',
        do: { type: 'discard', cardId: 'spades-12' },
      },
      {
        say: 'Mia draws a hidden card and throws a King away.',
        auto: [{ type: 'draw' }, { type: 'discard', cardId: 'clubs-13' }],
      },
      {
        say: 'That King is no use to you. Draw a hidden card.',
        do: { type: 'draw' },
        look: [HIDDEN],
      },
      {
        say: 'An ace, only 1 deadwood. If you now throw the 7 of Diamonds away, 6 are left. That is so little that you may end the hand.',
      },
    ],
  },
  {
    title: 'Knocking',
    names,
    start: table(
      'H4 H5 H6 H7 C9 D9 S9 C2 S3 D1 D7',
      'S10 S11 S12 C4 D4 S4 D13 C6 H8 D5',
      'C1 C13',
      '',
      { step: 'discard' },
    ),
    steps: [
      {
        say: 'With 10 deadwood or less you may knock. Choose the 7 of Diamonds and knock with it.',
        do: { type: 'knock', cardId: 'diamonds-7' },
      },
      {
        say: 'Both hands lie open. Mia may add cards to your melds, so the 8 of Hearts joins your run and does not count.',
      },
      {
        say: 'Mia has 21 deadwood left and you have 6. You get the difference, 15 points.',
      },
      {
        say: 'The first with 100 points wins and gets 100 more, or 200 if the other has nothing. Each hand you won adds 20.',
      },
    ],
  },
  {
    title: 'Gin',
    names,
    start: table(
      'H4 H5 H6 H7 C9 D9 S9 C1 C2 S12',
      'S10 S11 S3 C4 D4 S4 D13 C6 H8 D5',
      'D8 C13',
      'C3',
      {},
    ),
    steps: [
      {
        say: 'You could have knocked long ago. But one more club would finish everything. Draw.',
        do: { type: 'draw' },
        look: [HIDDEN],
      },
      {
        say: 'The 3 of Clubs! Without the Queen every card is in a meld. That is gin.',
        do: { type: 'knock', cardId: 'spades-12' },
      },
      {
        say: 'For gin you get all their deadwood and 20 points on top. Nothing can be added to your melds.',
      },
    ],
  },
  {
    title: 'Undercut',
    names,
    start: table(
      'S5 S6 S7 H11 D11 C11 C9 D2 C2 H1',
      'C6 C7 C8 D3 H3 S3 S1 D1 C5 H4 D13',
      'C10 H9',
      '',
      { step: 'discard', turn: 1 },
    ),
    steps: [
      {
        say: 'Knocking early is a risk. Watch what happens to Mia.',
        auto: [{ type: 'knock', cardId: 'diamonds-13' }],
      },
      {
        say: 'Mia knocked with 6. Your 9 of Clubs fits the run of clubs, so you may lay it there. Only 5 deadwood is left to you.',
      },
      {
        say: 'You have as little as Mia or less: an undercut. You get the difference and 10 points on top.',
      },
    ],
  },
  {
    title: 'The first card',
    names,
    start: table(
      'H4 H5 H9 C9 D2 S10 C2 S3 D7 S12',
      'S11 S13 C4 D4 S4 D13 C6 H8 C13 D10',
      'S6',
      'D9',
      {
        options: { mode: 'oklahoma' },
        step: 'offer',
        limit: 6,
        double: true,
      },
    ),
    steps: [
      {
        say: 'A hand begins with one open card. First you may take it, then Mia. You have no use for it, so leave it.',
        do: { type: 'refuse' },
      },
      { say: 'Mia does not want it either.', auto: [{ type: 'refuse' }] },
      {
        say: 'Then you have to draw a hidden card, and the hand goes on as always.',
        do: { type: 'draw' },
        look: [HIDDEN],
      },
      {
        say: 'If only two hidden cards are left and nobody has knocked, the hand does not count.',
      },
      {
        say: 'This is Oklahoma, a variant you can choose. The first card sets the limit: here you need 6 or less. You play to 150.',
      },
      { say: 'And because that card is a spade, this hand counts double.' },
      {
        say: 'With three players, two play and one waits. Whoever loses the hand waits next.',
      },
    ],
  },
])
