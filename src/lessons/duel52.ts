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
const SLEEPERS = ['C2 D2', 'H2 S2', 'C12 D13']

interface Table extends Partial<Omit<Duel52State, 'lanes' | 'deck'>> {
  options?: Duel52Options
  hand: string
  theirs: string
  /** By lane: your cards, then theirs. */
  lanes?: [Unit[], Unit[]][]
  next?: string
  /** The draw pile is empty and everyone is awake. */
  late?: boolean
}
function table({ hand, theirs, lanes = [], next = '', late = false, ...more }: Table) {
  return (): Duel52State => {
    const hands = [deal(hand), deal(theirs)]
    const field = SLEEPERS.map((pair, at) =>
      [0, 1].map((side) => {
        const own = lanes[at]?.[side] ?? []
        const base = unit(at * 2 + side, pair.split(' ')[side]!, side, { base: true })
        return late ? own : [base].concat(own)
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
      deck: late ? [] : [...first, ...without(cardsOf(range(1, 13)), used)].slice(0, 20),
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
    names,
    start: table({
      hand: 'S9 H10 C7 D5 H4 C11',
      theirs: 'S6 D8 H3 C13 D4',
      next: 'S13 D1 C4',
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
          { type: 'play', cardId: 'spades-6', lane: 0 },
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
        say: 'One damage. Every card dies at two. Yours has attacked and has to wait for your next turn, but one action is left.',
      },
    ],
  },
  {
    title: 'Pairs',
    names,
    start: table({
      hand: 'C7 D5',
      theirs: 'C13 D4 C4',
      lanes: [
        [
          [unit(20, 'S9', 0, open), unit(21, 'D9', 0, open)],
          [unit(30, 'S6', 1), unit(31, 'C11', 1, open)],
        ],
      ],
    }),
    steps: [
      {
        say: 'Two open cards with the same number in one lane can become a pair. That costs an action. Tap one, then the other.',
        do: { type: 'pair', unit: 20, with: 21 },
        look: [card(20), card(21)],
      },
      {
        say: 'A pair attacks as one: a single action, two damage. But an open Jack stands in the way. It has three health and has to fall first.',
      },
      {
        say: 'Nines hit a Jack harder, one damage more. Together that is three. Attack it.',
        do: { type: 'attack', unit: 20, targets: [31] },
        look: [card(20), card(31)],
      },
      {
        say: 'The Jack is gone. When a card of a pair falls or moves away, the other one fights on alone.',
      },
      {
        say: 'You have to use all your actions if you can. Play the 7 into lane 2 to end your turn.',
        do: { type: 'play', cardId: 'clubs-7', lane: 1 },
        look: [lane(2)],
      },
      { say: 'Now Mia would draw and play.' },
    ],
  },
  {
    title: 'Powers, part one',
    names,
    start: table({
      hand: 'S1 H4',
      theirs: 'C13 D4 C4',
      next: 'S13',
      lanes: [
        [
          [unit(20, 'H5', 0), unit(21, 'S6', 0), unit(22, 'D7', 0)],
          [unit(30, 'S8', 1, open), unit(31, 'C3', 1)],
        ],
        [[unit(23, 'S10', 0, { open: true, damage: 1 })], [unit(32, 'H3', 1)]],
      ],
    }),
    steps: [
      {
        say: 'Every number has its own power. Many of them happen when you turn the card over. The sign on a card tells you which.',
      },
      {
        say: 'A Five turns over all your closed cards in its lane, for one action. Turn it over.',
        do: { type: 'flip', unit: 20 },
        look: [card(20)],
      },
      {
        say: 'That wakes two powers at once, and you choose the order. First the Six: it freezes all enemies in this lane.',
        do: { type: 'next', unit: 21 },
        look: [card(21)],
      },
      {
        say: 'The Seven came next by itself and healed all your cards, in every lane. Your 10 is as good as new.',
        look: [card(23)],
      },
      {
        say: 'Frozen cards cannot attack or turn over in Mia’s next turn. After it they thaw.',
        look: [card(30), card(31)],
      },
    ],
  },
  {
    title: 'Powers, part two',
    names,
    start: table({
      hand: 'H9 C10',
      theirs: 'C9 D4 C4',
      next: 'H7 S3',
      lanes: [
        [
          [unit(20, 'D1', 0), unit(21, 'S13', 0)],
          [unit(30, 'S8', 1), unit(31, 'C3', 1)],
        ],
        [[unit(22, 'S4', 0)], [unit(32, 'H3', 1)]],
        [[unit(23, 'H12', 0)], []],
      ],
    }),
    steps: [
      {
        say: 'An Ace gives you one more action and may attack twice in this turn. Turn it over.',
        do: { type: 'flip', unit: 20 },
        look: [card(20)],
      },
      {
        say: 'Still three actions. A King calls the powers of your open cards in his lane again. Turn him over.',
        do: { type: 'flip', unit: 21 },
        look: [card(21)],
      },
      {
        say: 'The Ace gave you another action, so you still have three. A Four looks at any closed card. Turn it over.',
        do: { type: 'flip', unit: 22 },
        look: [card(22)],
      },
      {
        say: 'Look at the card in front of it.',
        do: { type: 'peek', unit: 32 },
        look: [card(32)],
      },
      {
        say: 'A Three. You will soon see why it was good to know. Now the Queen: she brings one of your cards to her lane.',
        do: { type: 'flip', unit: 23 },
        look: [card(23)],
      },
      {
        say: 'Fetch the Four.',
        do: { type: 'move', unit: 22 },
        look: [card(22)],
      },
      {
        say: 'And a Two draws a card, and then you throw one away.',
      },
    ],
  },
  {
    title: 'Fighters and traps',
    names,
    start: table({
      hand: 'H7 D7',
      theirs: 'C9 D4 C4',
      lanes: [
        [
          [unit(20, 'S10', 0, open), unit(21, 'H9', 0, open)],
          [unit(30, 'S8', 1, open), unit(31, 'H6', 1, { open: true, damage: 1 })],
        ],
        [
          [
            unit(22, 'C5', 0, { open: true, pair: 23 }),
            unit(23, 'D5', 0, { open: true, pair: 22 }),
          ],
          [unit(32, 'H3', 1)],
        ],
      ],
    }),
    steps: [
      {
        say: 'Some powers always work. A Ten hits two cards with one attack. Tap it, then both enemies in lane 1.',
        do: { type: 'attack', unit: 20, targets: [30, 31] },
        look: [card(20), card(30), card(31)],
      },
      {
        say: 'One fell. But the Eight has spikes: whoever attacks it takes one damage.',
        look: [card(20), card(30)],
      },
      {
        say: 'A Nine ignores spikes and never freezes. A Ten can only hit it alone, not together with another card. Finish the Eight.',
        do: { type: 'attack', unit: 21, targets: [30] },
        look: [card(21), card(30)],
      },
      {
        say: 'Your pair in lane 2 kills any closed card. Try it.',
        do: { type: 'attack', unit: 22, targets: [32] },
        look: [card(22), card(32)],
      },
      {
        say: 'A trap! A Three that is killed face down comes back open and healthy. An open Three is an ordinary card.',
        look: [card(32)],
      },
    ],
  },
  {
    title: 'Winning a lane',
    names,
    start: table({
      hand: '',
      theirs: '',
      late: true,
      actions: 2,
      lanes: [
        [[unit(20, 'S10', 0, open)], [unit(30, 'S6', 1, { open: true, damage: 1 })]],
        [[unit(21, 'C5', 0)], [unit(31, 'H3', 1, open)]],
        [[unit(22, 'D7', 0, open)], [unit(32, 'C13', 1)]],
      ],
    }),
    steps: [
      {
        say: 'The draw pile is empty. The sleepers are awake, and they can now act and be attacked like all others.',
      },
      {
        say: 'You win a lane for good when no enemy is left in it and the other side has no hand card. Attack in lane 1.',
        do: { type: 'attack', unit: 20, targets: [30] },
        look: [card(20), card(30)],
      },
      {
        say: 'Lane 1 is yours. One more, and you win the duel.',
        look: [lane(1)],
      },
      {
        say: 'Not all cards are in the game: quick games leave 16 out and standard games 10. In a long game you play the whole deck.',
      },
    ],
  },
  {
    title: 'The expansion',
    names,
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
    start: () => ({ ...duel52.create(11, 4, PLAIN), turns: 8, actions: 3 }),
    steps: [
      {
        say: 'Four players form two teams, and partners sit across from each other. You share your lanes and win together.',
      },
      {
        say: 'Closed cards stay closed for everybody here, even your own. So remember where you put what.',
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
