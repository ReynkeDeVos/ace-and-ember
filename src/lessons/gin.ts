import { cardsOf, range } from '#/games/cards'
import { gin, type GinAction, type GinState } from '#/games/gin'
import { ginForAll, type GinTeamsState } from '#/games/gin-teams'

import { deal, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']

/** A new hand: yours, Mia's, the open card and the cards that come next. */
function hand(mine: string, theirs: string, open: string, next: string) {
  const [a, b, pile, first] = [deal(mine), deal(theirs), deal(open), deal(next)]
  return {
    cards: [a, b],
    pile,
    stock: [...first, ...without(cardsOf(range(1, 13)), a, b, pile, first)],
  }
}
const OPEN = '[aria-label^="Open card"]'
const HIDDEN = '[aria-label^="Hidden cards"]'
const both = [{ type: 'refuse' }, { type: 'refuse' }] as const

/** Two hands beside each other, both shortly before a knock. You sit at the first one. */
function teams(): GinTeamsState | GinState {
  const state = ginForAll.create(1, 4, { mode: 'classic' })
  if (!('teams' in state)) return state
  const near = (turn: number, cards: ReturnType<typeof hand>): GinState => ({
    ...gin.create(1, 2, { mode: 'classic' }),
    dealer: 1 - turn,
    turn,
    step: 'discard',
    ...cards,
  })
  return {
    ...state,
    scores: [61, 74],
    wins: [2, 2],
    tables: [
      {
        at: [0, 1],
        hand: near(
          0,
          hand('H4 H5 H6 C9 D9 S9 C2 D2 S2 S1 H13', 'D10 D11 D12 C4 D4 S4 S13 C6 H8 C13', 'D7', ''),
        ),
      },
      {
        at: [2, 3],
        hand: near(
          1,
          hand('S8 S9 S10 C2 D2 H2 D5 S5 H1 C1', 'C5 C6 C7 D3 H3 S3 H10 H11 H12 D1 S12', 'D13', ''),
        ),
      },
    ],
  }
}

/** A short match over three hands, and then two tables for the variants. */
export const lesson = teach<GinState | GinTeamsState, GinAction>('gin', [
  {
    title: 'Sets and runs',
    kit: {
      groups: [{ name: 'The deck', cards: cardsOf(range(1, 13)) }],
      steps: [
        {
          say: 'We play with one ordinary deck of 52 cards, without Jokers. Every card is in the game.',
        },
        {
          say: 'All cards are shuffled, and each of you gets ten. One more card is turned open, and the other 31 are the hidden pile.',
        },
      ],
    },
    names,
    start: () => ({
      ...gin.create(1, 2, { mode: 'classic' }),
      dealer: 1,
      turn: 0,
      ...hand(
        'H4 H5 H6 C9 D9 S9 C2 S3 D7 S12',
        'D10 D11 D12 C4 D4 S4 S13 C6 H8 C13',
        'H7',
        'D5 D1',
      ),
    }),
    steps: [
      {
        say: 'Here are the hidden pile and the open card. Your ten cards are below, and Mia holds ten that you cannot see.',
        look: [HIDDEN, OPEN],
      },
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
        say: 'A hand begins with one open card, and you may take it first. The 7 of Hearts makes your run longer. Take it.',
        do: { type: 'take' },
        look: [OPEN],
      },
      {
        say: 'Then you always throw one card away, but never the open card you just took. The Queen costs you the most.',
        do: { type: 'discard', cardId: 'spades-12' },
      },
      {
        say: 'Mia draws a hidden card and throws a King away.',
        auto: [{ type: 'draw' }, { type: 'discard', cardId: 'clubs-13' }],
      },
      {
        say: 'Each turn you choose: the open card or a hidden one. That King is no use to you, so draw a hidden card.',
        do: { type: 'draw' },
        look: [HIDDEN],
      },
    ],
  },
  {
    title: 'Knocking',
    names,
    steps: [
      {
        say: 'An ace, only 1 deadwood. Without the 7 of Diamonds you have 6 left. With 10 or less you may end the hand.',
      },
      {
        say: 'That is called knocking. Choose the 7 of Diamonds and knock with it.',
        do: { type: 'knock', cardId: 'diamonds-7' },
      },
      {
        say: 'Both hands lie open. Mia may add cards to your melds, so the 8 of Hearts joins your run and does not count.',
      },
      {
        say: 'Mia has 21 deadwood left and you have 6. You get the difference, 15 points.',
      },
      { say: 'The first with 100 points wins. On to the next hand.', do: { type: 'next' } },
      {
        say: 'New cards. Whoever won the last hand deals, and the other one begins.',
        auto: [{ type: 'next' }],
        stack: (state) => ({
          ...state,
          ...hand(
            'S5 S6 S7 H11 D11 C11 C9 D2 C2 H1',
            'C6 C7 C8 D3 H3 S3 S1 D1 H4 D13',
            'S13',
            'C5',
          ),
        }),
      },
    ],
  },
  {
    title: 'Undercut',
    names,
    steps: [
      {
        say: 'Mia may take the open King first, but does not want it.',
        auto: [{ type: 'refuse' }],
      },
      { say: 'It is no use to you either. Leave it.', do: { type: 'refuse' } },
      {
        say: 'Nobody took it, so Mia has to draw a hidden card. And Mia knocks at once! That is a risk.',
        auto: [{ type: 'draw' }, { type: 'knock', cardId: 'diamonds-13' }],
      },
      {
        say: 'Mia knocked with 6. Your 9 of Clubs fits the run of clubs, so you may lay it there. Only 5 deadwood is left to you.',
      },
      {
        say: 'You have as little as Mia or less: an undercut. You get the difference and 10 points on top.',
      },
      { say: 'You lead with 26. Next hand.', do: { type: 'next' } },
      {
        say: 'You are dealt a wonderful hand.',
        auto: [{ type: 'next' }],
        stack: (state) => ({
          ...state,
          ...hand(
            'H4 H5 H6 H7 C9 D9 S9 C1 C2 S12',
            'S10 S11 S3 C4 D4 S4 D13 C6 H8 D7',
            'D8',
            'C12 C3',
          ),
        }),
      },
    ],
  },
  {
    title: 'Gin',
    names,
    steps: [
      {
        say: 'Nobody wants the open card, so Mia draws and throws a Queen away.',
        auto: [...both, { type: 'draw' }, { type: 'discard', cardId: 'clubs-12' }],
      },
      {
        say: 'Without the Queen you have only 3 deadwood, so knocking is close. But one more club would even finish everything. Draw.',
        do: { type: 'draw' },
        look: [HIDDEN],
      },
      {
        say: 'The 3 of Clubs! Without the Queen every card is in a meld. That is gin. End the hand with her.',
        do: { type: 'knock', cardId: 'spades-12' },
      },
      {
        say: 'For gin you get all their deadwood, here 54, and 20 points on top. Nothing can be added to your melds.',
      },
      {
        say: 'That makes 100, and you win the match. The winner gets 100 more, or 200 if the other has nothing. Each hand you won adds 20.',
      },
    ],
  },
  {
    title: 'Oklahoma',
    names,
    scene: 'There is a variant with a changing limit. We deal a new match for it.',
    start: () => ({
      ...gin.create(1, 2, { mode: 'oklahoma' }),
      dealer: 1,
      turn: 0,
      limit: 6,
      double: true,
      ...hand('H4 H5 H9 C9 D2 S10 C2 S3 D7 S12', 'S11 S13 C4 D4 S4 D13 C6 H8 C13 D10', 'S6', 'D9'),
    }),
    steps: [
      {
        say: 'This is Oklahoma. The first open card sets the limit: in this hand you need 6 deadwood or less to knock.',
        look: [OPEN],
      },
      { say: 'And because that card is a spade, this hand counts double. You play to 150.' },
      { say: 'All the rest stays the same. Leave the 6.', do: { type: 'refuse' } },
      { say: 'Mia does not want it either.', auto: [{ type: 'refuse' }] },
      {
        say: 'So you have to draw a hidden card, and the hand goes on as always.',
        do: { type: 'draw' },
        look: [HIDDEN],
      },
      {
        say: 'If only two hidden cards are left and nobody has knocked, the hand does not count.',
      },
      {
        say: 'With three players, two play and one waits. Whoever loses the hand waits next.',
      },
    ],
  },
  {
    title: 'In teams',
    names: ['You', 'Mia', 'Ben', 'Kim'],
    scene:
      'Four can play too, in two teams. Ben and Kim sit down, and we join them in the middle of a deal.',
    start: teams,
    steps: [
      {
        say: 'Partners sit across from each other: you and Ben play against Mia and Kim. Their points and yours stand up here.',
        look: ['[data-pile="seat-0"]', '[data-pile="seat-1"]'],
      },
      {
        say: 'Everyone plays a hand of their own, so we need two decks. You play against Mia now, and this line shows how Ben is doing against Kim.',
        look: ['[data-across]'],
      },
      {
        say: 'Only the ace is left over when the King goes. Knock with him.',
        do: { type: 'knock', cardId: 'hearts-13' },
      },
      {
        say: 'Your hand is over, but the deal is not. Now Kim knocks against Ben.',
        auto: [{ type: 'knock', cardId: 'spades-12' }],
      },
      {
        say: 'Each team has won a hand, so the better one gets the difference. If you had both won, all points would be yours.',
      },
      {
        say: 'With the next deal the opponents change: you play Kim, and Ben plays Mia. The first team with 125 points wins.',
      },
    ],
  },
])
