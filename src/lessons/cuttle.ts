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
    kit: {
      groups: [
        { name: 'Points and spells', cards: cardsOf(range(1, 10)) },
        { name: 'Royals', cards: cardsOf([11, 12, 13]) },
      ],
      steps: [
        { say: 'We play with one ordinary deck of 52 cards, without Jokers.' },
        {
          say: 'The cards from ace to 10 bring you points. You can also use nearly all of them as a spell instead.',
          lit: [0],
        },
        {
          say: 'Jacks, Queens and Kings bring no points. They stay on the table and help you.',
          lit: [1],
        },
        {
          say: 'All 52 are shuffled into one deck. Whoever begins gets five cards, the other one six.',
        },
      ],
    },
    names,
    start: () => ({
      ...table(
        { hand: 'S10 D9 C1 D2 C3 H3' },
        { hand: 'C9 H10 S8 C4 H5' },
        'S13 D5 C12 S7 D4 D8 S4 H12 D12 H2 H8 H9 D10 D6 D11 C2 H13 C7',
      )(),
      turn: 1,
    }),
    steps: [
      {
        say: 'The other 41 cards are the draw pile. Whoever first has cards worth 21 points on the table wins at once.',
        look: ['[data-pile=""]'],
      },
      {
        say: 'In your turn you do exactly one thing. Mia begins and lays a 9 down as points.',
        auto: [{ type: 'points', cardId: 'clubs-9' }],
      },
      {
        say: 'Every card from Ace to 10 can be points. Play your 10.',
        do: { type: 'points', cardId: 'spades-10' },
      },
      { say: 'Mia draws a card. That is a whole turn as well.', auto: [{ type: 'draw' }] },
      {
        say: 'Any number card can attack points of a lower number. Then both are scrapped. That is called scuttling.',
      },
      {
        say: 'With equal numbers the suit decides: spades, hearts, diamonds, clubs. Tap your 9 of Diamonds, then this one, and scuttle it.',
        do: { type: 'scuttle', cardId: 'diamonds-9', targetId: 'clubs-9' },
        look: [on('clubs-9')],
      },
      { say: 'Mia lays down a 10.', auto: [{ type: 'points', cardId: 'hearts-10' }] },
      { say: 'Draw a card. You can hold eight.', do: { type: 'draw' } },
      { say: 'And now an 8.', auto: [{ type: 'points', cardId: 'spades-8' }] },
      { say: 'Mia has 18 points, only three short. Time to get nasty.' },
    ],
  },
  {
    title: 'Spells',
    names,
    steps: [
      {
        say: 'A number card can also be a spell that works once. Your Ace scraps all points on the table, yours too.',
        do: { type: 'oneOff', cardId: 'clubs-1' },
      },
      {
        say: 'Before a spell works, the other side may stop it with a Two. Mia has none and has to let it happen.',
        auto: [lets, { type: 'draw' }],
      },
      {
        say: 'A Three brings back any card from the scrap pile, except another Three.',
        do: { type: 'oneOff', cardId: 'clubs-3' },
      },
      { say: 'Mia lets it happen again.', auto: [lets] },
      {
        say: 'Take your 10 back, and keep it in your hand for later.',
        do: { type: 'choose', cardIds: ['spades-10'] },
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
    steps: [
      {
        say: 'Your hand is thin. A Five throws one card away and draws three.',
        do: { type: 'oneOff', cardId: 'diamonds-5' },
      },
      { say: 'Nobody stops it.', auto: [lets] },
      { say: 'Throw the 3 of Hearts away.', do: { type: 'choose', cardIds: ['hearts-3'] } },
      {
        say: 'Three new cards. Mia plays a King: he stays on the table and lowers Mia’s goal from 21 to 14. More Kings make it 10, 5 and 0.',
        auto: [{ type: 'royal', cardId: 'spades-13' }],
      },
      {
        say: 'A Seven turns up the top two cards of the deck. You have to play one of them at once.',
        do: { type: 'oneOff', cardId: 'spades-7' },
      },
      { say: 'Mia lets it happen.', auto: [lets] },
      {
        say: 'Play the 4 for points. The Queen goes back on top of the deck.',
        do: { type: 'points', cardId: 'spades-4' },
      },
      { say: 'And Mia draws that Queen.', auto: [{ type: 'draw' }] },
      {
        say: 'You do not want to see her on the table. So cast a Four of your own. Choose the card, then tap Mia’s name.',
        do: { type: 'oneOff', cardId: 'diamonds-4', seat: 1 },
        look: ['[data-pile="seat-1"]'],
      },
      {
        say: 'Mia has to show you three cards. With more in hand, Mia would choose which three. You decide which two of them go.',
        auto: [lets],
      },
      {
        say: 'Two Queens! Scrap them both.',
        do: { type: 'choose', cardIds: ['clubs-12', 'hearts-12'] },
      },
      {
        say: 'Spells win no points, but they decide who gets to keep theirs.',
        auto: [{ type: 'draw' }],
      },
    ],
  },
  {
    title: 'Cards that stay',
    names,
    steps: [
      {
        say: 'An 8 can be points, or glasses. With glasses on the table you see the hand of the enemy. Put them on.',
        do: { type: 'royal', cardId: 'diamonds-8' },
      },
      {
        say: 'There lies Mia’s hand, open for you. Another Queen!',
        look: ['[aria-label="Mia holds"] li'],
      },
      {
        say: 'Mia plays her at once. She protects all other cards of her side, so nothing can aim at the King.',
        auto: [{ type: 'royal', cardId: 'diamonds-12' }],
      },
      {
        say: 'But she cannot protect herself. Only two Queens guard each other. And with a Queen on your table, no Two can stop your spells.',
      },
      { say: 'You both draw.', auto: [{ type: 'draw' }, { type: 'draw' }] },
    ],
  },
  {
    title: 'Breaking a castle',
    names,
    steps: [
      {
        say: 'You found a Two. As a spell, it scraps one lasting card. Aim it at the Queen.',
        do: { type: 'oneOff', cardId: 'hearts-2', targetId: 'diamonds-12' },
        look: [on('diamonds-12')],
      },
      {
        say: 'It works. Mia puts on glasses and can see your cards as well.',
        auto: [lets, { type: 'royal', cardId: 'hearts-8' }],
      },
      { say: 'You both draw.', auto: [{ type: 'draw' }, { type: 'draw' }] },
      {
        say: 'A Nine puts one enemy card back on top of the deck. The Queen is gone, so you can reach the King.',
        do: { type: 'oneOff', cardId: 'hearts-9', targetId: 'spades-13' },
        look: [on('spades-13')],
      },
      { say: 'Mia draws the King again. That costs a whole turn.', auto: [lets, { type: 'draw' }] },
      {
        say: 'You draw, and Mia plays him once more.',
        auto: [{ type: 'draw' }, { type: 'royal', cardId: 'spades-13' }],
      },
      {
        say: 'Now a Six. It scraps all lasting cards on the table, on both sides. No Queen helps against it.',
        do: { type: 'oneOff', cardId: 'diamonds-6' },
      },
      {
        say: 'King and glasses are gone. The Ace, the Six and scuttling always get past a Queen. Mia plays a 10.',
        auto: [lets, { type: 'points', cardId: 'diamonds-10' }],
      },
    ],
  },
  {
    title: 'The last point',
    names,
    steps: [
      { say: 'You both draw.', auto: [{ type: 'draw' }, { type: 'draw' }] },
      {
        say: 'A Jack steals points and keeps them for as long as it lies on them. Take that 10.',
        do: { type: 'steal', cardId: 'diamonds-11', targetId: 'diamonds-10', seat: 0 },
        look: [on('diamonds-10')],
      },
      {
        say: '14 points for you! But Mia casts a Two at your Jack.',
        auto: [{ type: 'oneOff', cardId: 'clubs-2', targetId: 'diamonds-11' }],
      },
      { say: 'You have no Two left to stop it. Let it happen.', do: lets },
      {
        say: 'The Jack is scrapped, and the 10 goes back to Mia. You both draw.',
        auto: [{ type: 'draw' }, { type: 'draw' }],
      },
      {
        say: 'Now a King of your own. With him you only need 14.',
        do: { type: 'royal', cardId: 'hearts-13' },
      },
      {
        say: 'Mia has 17 points, but no King any more, and so needs 21.',
        auto: [{ type: 'points', cardId: 'clubs-7' }],
      },
      {
        say: 'You have 4 points, and you kept a 10. Play it!',
        do: { type: 'points', cardId: 'spades-10' },
      },
      { say: 'Exactly 14. You have won the duel.' },
    ],
  },
  {
    title: 'Other tables',
    names,
    scene: 'Not every duel ends so quickly. This is what happens when the deck runs out.',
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
