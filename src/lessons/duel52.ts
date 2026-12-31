import { cardsOf, range } from '#/games/cards'
import {
  duel52,
  PLAIN,
  type Duel52Action,
  type Duel52Options,
  type Duel52State,
  type Unit,
} from '#/games/duel52'

import { deal, one, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']

/** A card in a lane. The number names it for the moves of the lesson. */
const unit = (uid: number, name: string, owner: number, more: Partial<Unit> = {}): Unit => ({
  uid,
  card: one(name),
  owner,
  open: false,
  damage: 0,
  base: false,
  pair: null,
  attacks: 1,
  frozen: false,
  rushed: false,
  ...more,
})
const open = { open: true }
/** Two cards for each lane that lie there from the start. */
const SLEEPERS = ['C2 D2', 'D12 S2', 'C12 D13']

interface Table extends Partial<Omit<Duel52State, 'lanes' | 'deck'>> {
  options?: Duel52Options
  hand: string
  theirs: string
  /** By lane: your cards, then theirs. */
  lanes?: [Unit[], Unit[]][]
  next?: string
  /** The draw pile holds only the cards of `next`. */
  short?: boolean
}
function table({ hand, theirs, lanes = [], next = '', short = false, ...more }: Table) {
  return (): Duel52State => {
    const hands = [deal(hand), deal(theirs)]
    const field = SLEEPERS.map((pair, at) =>
      [0, 1].map((side) => {
        const own = lanes[at]?.[side] ?? []
        return [unit(at * 2 + side, pair.split(' ')[side]!, side, { base: true })].concat(own)
      }),
    )
    const first = deal(next)
    const used = [
      ...hands.flat(),
      ...first,
      ...field.flat(2).map(({ card }) => card),
      ...(more.heroes ?? []).map(({ card }) => card),
      ...(more.banners ?? []).flat(),
      ...(more.forts ?? []).map(({ card }) => card),
    ]
    return {
      ...duel52.create(1, 2, PLAIN),
      // The first turn is over, so everyone has three actions.
      turns: 4,
      actions: 3,
      hands,
      lanes: field,
      deck: short ? first : [...first, ...without(cardsOf(range(1, 13)), used)].slice(0, 20),
      nextUid: 60,
      ...more,
    }
  }
}
const lane = (n: number) => `[aria-label="Lane ${n}"]`
const card = (uid: number) => `[data-card="u${uid}"]`

export const lesson = teach<Duel52State, Duel52Action>('duel52', [
  {
    title: 'Three lanes',
    kit: {
      groups: [{ name: 'The deck', cards: cardsOf(range(1, 13)) }],
      steps: [
        {
          say: 'We play with one ordinary deck of 52 cards, without Jokers. The suits do not matter here. Every number has its own power.',
        },
        {
          say: 'All cards are shuffled. Each of you gets five, and one more sleeps face down on your side of every lane.',
        },
        {
          say: 'Ten more cards stay in the box, and nobody knows which. The other 26 are the draw pile. We take a shorter one here.',
        },
      ],
    },
    names,
    start: table({
      hand: 'S9 H10 D9 D5 H7 S4',
      theirs: 'C6 D8 H3 C11 D4',
      next: 'C10 D1 C13 S13 C7 H6 S12 C3 H5 C8 S11 D10 C9',
      short: true,
      turns: 0,
      actions: 2,
    }),
    steps: [
      {
        say: 'Three lanes, and in each one your side below and Mia’s above. Whoever wins two lanes wins the duel.',
        look: [lane(1), lane(2), lane(3)],
      },
      {
        say: 'One card of each side sleeps in every lane. Nobody knows them. They wake up when the draw pile is empty.',
      },
      {
        say: 'In your turn you draw a card and use three actions. Playing a card is one. Put the 9 into lane 1.',
        do: { type: 'play', cardId: 'spades-9', lane: 0 },
        look: [lane(1)],
      },
      {
        say: 'It lies face down, and only you may look at it. The very first turn has just two actions. Play the 10 beside it.',
        do: { type: 'play', cardId: 'hearts-10', lane: 0 },
        look: [lane(1)],
      },
      {
        say: 'Mia plays three cards.',
        auto: [
          { type: 'play', cardId: 'clubs-6', lane: 0 },
          { type: 'play', cardId: 'diamonds-8', lane: 0 },
          { type: 'play', cardId: 'hearts-3', lane: 1 },
        ],
      },
      {
        say: 'Turning a card over is an action too. Only open cards can attack. Turn your 9 over.',
        do: { type: 'flip', unit: 60 },
        look: [card(60)],
      },
      {
        say: 'Now attack. A card can only hit cards in its own lane. Tap your 9, then the lit card.',
        do: { type: 'attack', unit: 60, targets: [62] },
        look: [card(60), card(62)],
      },
      {
        say: 'One damage. Every card dies at two. Yours has attacked and has to wait for your next turn, but you must use all your actions if you can.',
      },
      {
        say: 'Play your other 9 into the same lane. That ends your turn.',
        do: { type: 'play', cardId: 'diamonds-9', lane: 0 },
        look: [lane(1)],
      },
    ],
  },
  {
    title: 'Powers',
    names,
    steps: [
      {
        say: 'Every number has its own power, and many happen when the card is turned over. Mia turns over a Six.',
        auto: [{ type: 'flip', unit: 62 }],
      },
      {
        say: 'It freezes your cards in this lane. In your next turn they cannot attack or turn over. Only an open Nine never freezes.',
        look: [card(61), card(65)],
      },
      {
        say: 'Mia turns over an Eight and plays another card.',
        auto: [
          { type: 'flip', unit: 63 },
          { type: 'play', cardId: 'clubs-11', lane: 0 },
        ],
      },
      {
        say: 'Your open 9 can still attack. Finish the Six.',
        do: { type: 'attack', unit: 60, targets: [62] },
        look: [card(60), card(62)],
      },
      {
        say: 'It is gone. You have two actions left, so prepare something in lane 2. First the 5.',
        do: { type: 'play', cardId: 'diamonds-5', lane: 1 },
        look: [lane(2)],
      },
      {
        say: 'And the 7 beside it.',
        do: { type: 'play', cardId: 'hearts-7', lane: 1 },
        look: [lane(2)],
      },
    ],
  },
  {
    title: 'Pairs',
    names,
    steps: [
      {
        say: 'Mia turns over a Jack, hits your 9 with the Eight and plays a card into lane 3.',
        auto: [
          { type: 'flip', unit: 66 },
          { type: 'attack', unit: 63, targets: [60] },
          { type: 'play', cardId: 'diamonds-4', lane: 2 },
        ],
      },
      {
        say: 'An open Jack protects all others in his lane. He has three health, and he has to fall first.',
        look: [card(66)],
      },
      {
        say: 'Your cards have thawed. Turn the second 9 over.',
        do: { type: 'flip', unit: 65 },
        look: [card(65)],
      },
      {
        say: 'Two open cards with the same number in one lane can become a pair. That costs an action. Tap one, then the other.',
        do: { type: 'pair', unit: 60, with: 65 },
        look: [card(60), card(65)],
      },
      {
        say: 'A pair attacks as one: a single action, two damage. And Nines hit a Jack harder, one more. Attack him.',
        do: { type: 'attack', unit: 60, targets: [66] },
        look: [card(60), card(66)],
      },
      {
        say: 'Three damage, and the Jack is gone. When one card of a pair falls or moves away, the other one fights on alone.',
      },
    ],
  },
  {
    title: 'Helpers',
    names,
    steps: [
      {
        say: 'Mia hits your closed 10 and plays two cards.',
        auto: [
          { type: 'attack', unit: 63, targets: [61] },
          { type: 'play', cardId: 'clubs-10', lane: 0 },
          { type: 'play', cardId: 'clubs-13', lane: 1 },
        ],
      },
      {
        say: 'Two of your cards are hurt. Time for lane 2. Put the Ace there.',
        do: { type: 'play', cardId: 'diamonds-1', lane: 1 },
        look: [lane(2)],
      },
      {
        say: 'A Five turns over all your closed cards in its lane, for one action. Turn it over.',
        do: { type: 'flip', unit: 67 },
        look: [card(67)],
      },
      {
        say: 'That wakes two powers at once, and you choose the order. First the Seven: it heals all your cards, in every lane.',
        do: { type: 'next', unit: 68 },
        look: [card(68)],
      },
      {
        say: 'The Ace came next by itself. It gives you one more action, and it may attack twice in this turn. Hit the closed card.',
        do: { type: 'attack', unit: 72, targets: [64] },
        look: [card(72), card(64)],
      },
      {
        say: 'And again.',
        do: { type: 'attack', unit: 72, targets: [64] },
        look: [card(72), card(64)],
      },
      {
        say: 'A trap! A Three that is killed face down comes back open and healthy. From now on it is an ordinary card.',
        look: [card(64)],
      },
    ],
  },
  {
    title: 'The King',
    names,
    steps: [
      {
        say: 'Mia hits your 10 again and plays two cards into lane 3.',
        auto: [
          { type: 'attack', unit: 63, targets: [61] },
          { type: 'play', cardId: 'clubs-7', lane: 2 },
          { type: 'play', cardId: 'spades-12', lane: 2 },
        ],
      },
      {
        say: 'A King calls the powers of all your open cards in his lane once more. Put yours into lane 2.',
        do: { type: 'play', cardId: 'spades-13', lane: 1 },
        look: [lane(2)],
      },
      { say: 'Turn him over.', do: { type: 'flip', unit: 75 }, look: [card(75)] },
      {
        say: 'Now you choose again. The Ace first, for another action and two attacks.',
        do: { type: 'next', unit: 72 },
        look: [card(72)],
      },
      {
        say: 'Then the Seven, which heals your 10.',
        do: { type: 'next', unit: 68 },
        look: [card(68)],
      },
      {
        say: 'The Five found nothing to turn over. Now strike the Three with your Ace.',
        do: { type: 'attack', unit: 72, targets: [64] },
        look: [card(72), card(64)],
      },
      {
        say: 'Once more. This time it stays down.',
        do: { type: 'attack', unit: 72, targets: [64] },
        look: [card(72), card(64)],
      },
    ],
  },
  {
    title: 'Two at once',
    names,
    steps: [
      {
        say: 'Mia turns over a Four. It looks at any closed card, so now Mia knows your 10. Then the Eight hits your 9.',
        auto: [
          { type: 'flip', unit: 69 },
          { type: 'peek', unit: 61 },
          { type: 'attack', unit: 63, targets: [60] },
          { type: 'play', cardId: 'hearts-5', lane: 2 },
        ],
      },
      {
        say: 'No secret any more, so turn the 10 over.',
        do: { type: 'flip', unit: 61 },
        look: [card(61)],
      },
      {
        say: 'A Ten hits two cards with one attack. Tap it, then both enemies in lane 1.',
        do: { type: 'attack', unit: 61, targets: [63, 70] },
        look: [card(61), card(63), card(70)],
      },
      {
        say: 'But the Eight has spikes: whoever attacks it takes one damage. Your 10 is hurt.',
        look: [card(61), card(63)],
      },
      {
        say: 'Nines ignore spikes. And a Ten can only hit an open Nine alone, not together with another card. Finish the Eight with your pair.',
        do: { type: 'attack', unit: 60, targets: [63] },
        look: [card(60), card(63)],
      },
      {
        say: 'Two powers are left. A Two draws a card, and then you throw one away. The Queen you will meet in a moment.',
      },
    ],
  },
  {
    title: 'Winning a lane',
    names,
    steps: [
      {
        say: 'Mia draws the last card and plays everything. The draw pile is empty.',
        auto: [
          { type: 'play', cardId: 'spades-11', lane: 2 },
          { type: 'play', cardId: 'clubs-9', lane: 2 },
          { type: 'flip', unit: 70 },
        ],
      },
      {
        say: 'So the sleepers are awake. They can now act and be attacked like all others.',
        look: [card(0), card(1), card(2), card(3), card(4), card(5)],
      },
      {
        say: 'You win a lane for good when no enemy is left in it and the other side has no hand card. Hit both in lane 1.',
        do: { type: 'attack', unit: 61, targets: [1, 70] },
        look: [card(61), card(70), card(1)],
      },
      {
        say: 'One fell. The other one is for your pair.',
        do: { type: 'attack', unit: 60, targets: [1] },
        look: [card(60), card(1)],
      },
      {
        say: 'Lane 1 is yours! Now see who has slept on your side in lane 2.',
        do: { type: 'flip', unit: 2 },
        look: [card(2)],
      },
      {
        say: 'A Queen! She brings one of your cards from another lane to hers. Fetch the 10, it has done its work.',
        do: { type: 'move', unit: 61 },
        look: [card(61)],
      },
      {
        say: 'Mia turns over a King, who finds nobody to call, and hits your 5.',
        auto: [
          { type: 'flip', unit: 71 },
          { type: 'attack', unit: 71, targets: [67] },
          { type: 'flip', unit: 3 },
        ],
      },
      {
        say: 'Two enemies in lane 2, and three actions. Hit both with the 10.',
        do: { type: 'attack', unit: 61, targets: [3, 71] },
        look: [card(61), card(71), card(3)],
      },
      {
        say: 'The 7 can fight too. Take the King.',
        do: { type: 'attack', unit: 68, targets: [71] },
        look: [card(68), card(71)],
      },
      {
        say: 'And the 5 takes the last one.',
        do: { type: 'attack', unit: 67, targets: [3] },
        look: [card(67), card(3)],
      },
      { say: 'Two lanes are yours, and you win the duel.' },
      {
        say: 'This was a short deck. Quick games leave 16 cards out and standard games 10. In a long game you play the whole deck.',
      },
    ],
  },
  {
    title: 'The expansion',
    names,
    scene: 'There is an expansion with heroes, banners and forts. We set up a table for it.',
    start: table({
      hand: 'H7 S9',
      theirs: 'C9 D4 C4',
      options: { ...PLAIN, heroes: true, banners: true, forts: true },
      heroes: [
        { card: one('C6'), state: 'ready' },
        { card: one('C11'), state: 'ready' },
      ],
      banners: [deal('C10 H1'), deal('D8 S5')],
      forts: [unit(40, 'D3', -1), unit(41, 'H12', -1), unit(42, 'D9', -1), unit(43, 'H13', -1)],
      actions: 2,
      lanes: [
        [
          [unit(20, 'S10', 0, open)],
          [
            unit(30, 'S8', 1, open),
            unit(31, 'H6', 1),
            unit(32, 'C5', 1, { open: true, damage: 1 }),
          ],
        ],
      ],
    }),
    steps: [
      {
        say: 'This is the expansion Heroes & Bannermen. You can switch each part on when you open a table.',
      },
      {
        say: 'Your hero stands beside your hand. Mages cast once per turn, without an action. Yours can freeze one enemy: tap it, then the Eight.',
        do: { type: 'cast', unit: 30 },
        look: ['[aria-label^="Your hero"]', card(30)],
      },
      {
        say: 'Mages only cast while there are cards to draw. Warriors, such as Mia’s Jack, enter a lane once instead. With an empty draw pile they have to.',
      },
      {
        say: 'Banners make all your cards of one number stronger. You choose two before the game. Yours are for Tens and Aces.',
      },
      {
        say: 'So your Ten hits three cards, not two. Tap it, then all three enemies.',
        do: { type: 'attack', unit: 20, targets: [30, 31, 32] },
        look: [card(20), card(30), card(31), card(32)],
      },
      {
        say: 'And forts: whoever faces three open cards in a lane gets one more sleeping card there, once per lane.',
      },
      {
        say: 'In this expansion you may also end your turn early. Tap the line on top to read what each hero and banner does.',
      },
    ],
  },
  {
    title: 'Other tables',
    names: ['You', 'Mia', 'Ben', 'Kim'],
    scene: 'You can also play with three or four. Two more friends sit down.',
    start: () => ({ ...duel52.create(11, 4, PLAIN), turns: 8, actions: 3 }),
    steps: [
      {
        say: 'Four players form two teams, and partners sit across from each other. You share your lanes and win together.',
      },
      {
        say: 'Closed cards stay closed for everybody here, even your own. So remember where you put what.',
      },
      {
        say: 'Four can also play a cup of duels for two. Whoever loses is out, in the long cup only after a second loss. A draw is played again.',
      },
      {
        say: 'Three players fight for themselves in four lanes. You hold a lane while you are alone in it, and with an empty draw pile two lanes win at once.',
      },
      {
        say: 'Alone you bet on one side and then play both as well as you can. There, Threes and Fours are vampires: a kill heals them.',
      },
    ],
  },
])
