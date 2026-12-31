import { cardsOf, range } from '#/games/cards'
import { cuttle, type CuttleAction, type CuttlePlace, type CuttleState } from '#/games/cuttle'

import { deal, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']

interface Side {
  hand: string
  points?: string
  royals?: string
}
const lay = (line: string | undefined, owner: number): CuttlePlace[] =>
  deal(line ?? '').map((card) => ({ card, owner, thieves: [] }))
function table(
  mine: Side,
  theirs: Side,
  next: string,
  more: { scrap?: string; empty?: boolean } = {},
) {
  return (): CuttleState => {
    const [first, scrap] = [deal(next), deal(more.scrap ?? '')]
    const players = [mine, theirs].map((side, seat) => ({
      hand: deal(side.hand),
      points: lay(side.points, seat),
      royals: lay(side.royals, seat),
    }))
    const used = players.flatMap(({ hand, points, royals }) => [
      ...hand,
      ...[...points, ...royals].map(({ card }) => card),
    ])
    const rest = without(cardsOf(range(1, 13)), used, first, scrap)
    return {
      ...cuttle.create(1, 2, {}),
      players,
      deck: more.empty ? [] : [...first, ...rest],
      scrap: more.empty ? [...scrap, ...rest] : scrap,
    }
  }
}
const lets = { type: 'counter', cardId: null } as const
const on = (id: string) => `[data-card="${id}"]`

export const lesson = teach<CuttleState, CuttleAction>('cuttle', [
  {
    title: 'First points',
    names,
    start: table({ hand: 'S10 D9 H7 C5 S11' }, { hand: 'C9 H4 D6 S3 C12 H2' }, 'S8 D1'),
    steps: [
      {
        say: 'A duel with a plain deck. Whoever first has cards worth 21 points on the table wins at once.',
      },
      {
        say: 'In your turn you do exactly one thing. An Ace to a 10 can lie down as points. Play your 10.',
        do: { type: 'points', cardId: 'spades-10' },
      },
      { say: 'Mia plays points too.', auto: [{ type: 'points', cardId: 'clubs-9' }] },
      {
        say: 'Any number card can attack points of a lower number. Then both are scrapped. That is called scuttling.',
      },
      {
        say: 'With equal numbers the suit decides: spades, hearts, diamonds, clubs. Tap your 9 of Diamonds, then this one, and scuttle it.',
        do: { type: 'scuttle', cardId: 'diamonds-9', targetId: 'clubs-9' },
        look: [on('clubs-9')],
      },
      { say: 'Mia draws a card. That is a whole turn as well.', auto: [{ type: 'draw' }] },
      {
        say: 'Draw one too. You can hold eight cards.',
        do: { type: 'draw' },
      },
      {
        say: 'You have 10 points and Mia has none. But almost every card can do something else, and that is where it gets nasty.',
      },
    ],
  },
  {
    title: 'Spells',
    names,
    start: table({ hand: 'C1 C3 D2 H7' }, { hand: 'C4 H5 D6 S7', points: 'H10 S8' }, 'S4 D12', {
      scrap: 'C9 D9',
    }),
    steps: [
      {
        say: 'Mia has 18 points. A number card can also be a spell that works once. Your Ace scraps all points on the table.',
        do: { type: 'oneOff', cardId: 'clubs-1' },
      },
      {
        say: 'Before a spell works, the other side may stop it with a Two. Mia has to let it happen.',
        auto: [lets, { type: 'draw' }],
      },
      {
        say: 'A Three brings back any card from the scrap pile, except another Three.',
        do: { type: 'oneOff', cardId: 'clubs-3' },
      },
      { say: 'Mia lets it happen again.', auto: [lets] },
      {
        say: 'Take the 10 that Mia has just lost.',
        do: { type: 'choose', cardIds: ['hearts-10'] },
      },
      {
        say: 'Now Mia casts a Four. It would cost you two cards.',
        auto: [{ type: 'oneOff', cardId: 'clubs-4', seat: 0 }],
      },
      {
        say: 'But you hold a Two. Use the button below to stop it.',
        do: { type: 'counter', cardId: 'diamonds-2' },
        look: ['[data-spot="counter"]'],
        onlyLook: true,
      },
      {
        say: 'Another Two could have stopped yours. Mia has none, so the Four is lost without any effect.',
        auto: [lets],
      },
    ],
  },
  {
    title: 'More cards',
    names,
    start: table({ hand: 'D5 S7 D4 C2' }, { hand: 'C6 H5 D8 S9' }, 'H3 C8 S1 H8 S10 H12 H1'),
    steps: [
      {
        say: 'Your hand is thin. A Five throws one card away and draws three.',
        do: { type: 'oneOff', cardId: 'diamonds-5' },
      },
      { say: 'Nobody stops it.', auto: [lets] },
      {
        say: 'Throw the 2 of Clubs away.',
        do: { type: 'choose', cardIds: ['clubs-2'] },
      },
      { say: 'Three new cards. Mia draws one.', auto: [{ type: 'draw' }] },
      {
        say: 'A Seven turns up the top two cards of the deck. You have to play one of them at once.',
        do: { type: 'oneOff', cardId: 'spades-7' },
      },
      { say: 'Mia lets it happen.', auto: [lets] },
      {
        say: 'Play the 10 for points. The Queen goes back on top of the deck.',
        do: { type: 'points', cardId: 'spades-10' },
      },
      { say: 'Mia draws that Queen.', auto: [{ type: 'draw' }] },
      {
        say: 'Now a Four of your own. Choose the card, then tap Mia’s name.',
        do: { type: 'oneOff', cardId: 'diamonds-4', seat: 1 },
        look: ['[data-pile="seat-1"]'],
      },
      {
        say: 'Mia has to show you three cards, and you decide which two of them go.',
        auto: [lets, { type: 'choose', cardIds: ['clubs-6', 'diamonds-8', 'hearts-12'] }],
      },
      {
        say: 'The Queen and the 8 look dangerous. Scrap those two.',
        do: { type: 'choose', cardIds: ['diamonds-8', 'hearts-12'] },
      },
      { say: 'Spells win no points, but they decide who gets to keep theirs.' },
    ],
  },
  {
    title: 'Cards that stay',
    names,
    start: table({ hand: 'H13 D11 S8 C4 H6', points: 'C3' }, { hand: 'S10 C12 D3 H2 C5' }, 'D7 H9'),
    steps: [
      {
        say: 'Royals stay on the table. A King lowers your goal: from 21 to 14, then to 10, 5 and 0. Play yours.',
        do: { type: 'royal', cardId: 'hearts-13' },
      },
      { say: 'Mia plays a 10.', auto: [{ type: 'points', cardId: 'spades-10' }] },
      {
        say: 'A Jack steals points and keeps them for as long as it lies on them. Take that 10.',
        do: { type: 'steal', cardId: 'diamonds-11', targetId: 'spades-10', seat: 0 },
        look: [on('spades-10')],
      },
      {
        say: '13 points, one short of your goal. Mia plays a Queen: she protects all other cards of her side.',
        auto: [{ type: 'royal', cardId: 'clubs-12' }],
      },
      {
        say: 'An 8 can be points, or glasses. With glasses on the table you see the hand of the enemy.',
        do: { type: 'royal', cardId: 'spades-8' },
      },
      {
        say: 'There lies Mia’s hand, open for you. The 2 of Hearts in it could scrap your Jack, and then the 10 would go back.',
        look: ['[aria-label="Mia holds"] li'],
      },
    ],
  },
  {
    title: 'Breaking a castle',
    names,
    start: table(
      { hand: 'H2 H9 D6 C8', points: 'S7' },
      { hand: 'C5 D3 S6', points: 'D10', royals: 'C12 S13 D8' },
      'H4 C1',
    ),
    steps: [
      {
        say: 'Mia has a King, a Queen and glasses. The Queen stops every card that aims at one of the others, but she cannot protect herself.',
      },
      {
        say: 'Two Queens guard each other. And while you have a Queen on the table, no Two can stop your spells.',
      },
      {
        say: 'As a spell, a Two scraps one lasting card. Aim it at the Queen.',
        do: { type: 'oneOff', cardId: 'hearts-2', targetId: 'clubs-12' },
        look: [on('clubs-12')],
      },
      { say: 'It works, and Mia draws a card.', auto: [lets, { type: 'draw' }] },
      {
        say: 'A Nine puts one enemy card back on top of the deck. Now the King can be reached.',
        do: { type: 'oneOff', cardId: 'hearts-9', targetId: 'spades-13' },
        look: [on('spades-13')],
      },
      {
        say: 'Mia draws the King again, but that costs a whole turn.',
        auto: [lets, { type: 'draw' }],
      },
      {
        say: 'And a Six scraps all lasting cards on the table, on both sides. No Queen helps against it.',
        do: { type: 'oneOff', cardId: 'diamonds-6' },
      },
      {
        say: 'The glasses are gone, and Mia sees nothing any more. The Ace, the Six and scuttling always get past a Queen.',
        auto: [lets],
      },
    ],
  },
  {
    title: 'How it ends',
    names,
    start: table({ hand: 'H2 D7', points: 'S7 C6' }, { hand: 'C12 H11', points: 'D10' }, '', {
      empty: true,
    }),
    steps: [
      {
        say: 'The deck is empty. Between two players both hands are open from now on, and instead of drawing you pass.',
        do: { type: 'draw' },
      },
      { say: 'Three passes in a row, and the game is a draw.' },
      {
        say: 'With three or four players two Jokers join. A Joker steals a lasting card, as a Jack steals points. You hold up to seven cards.',
      },
      {
        say: 'Three players fight for themselves. Their goal is 14, and with Kings 9, 5 and 0.',
      },
      {
        say: 'Four play in two teams. Partners win together, but one of them has to reach 21 alone. Stolen cards may go to any player.',
      },
      {
        say: 'At a table of four, a Nine can also answer a lasting card and send it straight back to its owner’s hand.',
      },
    ],
  },
])
