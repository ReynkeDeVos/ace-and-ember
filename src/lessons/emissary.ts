import { cardsOf, range } from '#/games/cards'
import type { EmissaryAction, EmissaryState } from '#/games/emissary'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const base = {
  v: 1,
  rng: 5,
  rulers: deal('H12 C13 D13 S12 H13 C12 S13 D12'),
  won: [],
  spent: [],
  tired: [],
  at: null,
  discard: [],
  scored: [],
  topic: null,
  last: null,
  discarding: false,
  phase: 'playing',
} satisfies Partial<EmissaryState>

const ALL = cardsOf(range(1, 8))
/** A hand, and the topics that follow. The other cards wait below. */
function cards(hand: string, topics: string) {
  const [own, next] = [deal(hand), deal(topics)]
  return { hand: own, deck: [...next, ...without(ALL, own, next)] }
}
const ruler = (place: number) => `[aria-label="Kingdoms"] li:nth-child(${place + 1}) button`
const advisor = (suit: string) => `[aria-label^="${suit} advisor"]`

const LISTEN: EmissaryAction = { type: 'listen' }
const answer = (name: string): EmissaryAction => ({ type: 'answer', cardId: ids(name)[0]! })
const debates = (...answers: string[]) => answers.flatMap((name) => [LISTEN, answer(name)])

export const lesson = teach<EmissaryState, EmissaryAction>('emissary', [
  {
    title: 'A visit',
    kit: {
      groups: [
        { name: 'Rulers', cards: cardsOf([12, 13]) },
        { name: 'Your deck', cards: ALL },
        { name: 'In the box', cards: cardsOf([9, 10, 11]), out: true },
      ],
      steps: [
        { say: 'We play with one ordinary deck of 52 cards, without Jokers.' },
        {
          say: 'The four Queens and four Kings are the rulers. They are shuffled and sit down in a row.',
          lit: [0],
        },
        {
          say: 'The cards from ace to 8 are your deck. Eight of them go into your hand. The other 24 are the topics you will talk about.',
          lit: [1],
        },
        { say: 'Every 9, 10 and Jack stays in the box.', lit: [2] },
      ],
    },
    start: () => ({ ...base, ...cards('C1 C3 D1 D7 H2 H3 S1 S4', 'D5 H8 S7 S8 C6 D2 S6 D8') }),
    steps: [
      {
        say: 'Win over eight rulers. The number above each one tells how many debates they want you to win. Exactly that many.',
        look: ['[aria-label="Kingdoms"]'],
      },
      {
        say: 'You will debate once with every card in your hand. This hand is weak, so go where little is asked: the King of Clubs wants two.',
        do: { type: 'visit', place: 1 },
        look: [ruler(1)],
      },
      { say: 'His suit is trump now. Hear his topic, the top card of the deck.', do: LISTEN },
      {
        say: 'A 5 of Diamonds. If you can, you have to answer with the same suit. The higher card wins.',
        do: answer('D7'),
      },
      { say: 'One win. Hear the next topic.', do: LISTEN },
      {
        say: 'Cards run from the ace, which is a 1, to the 8. Nothing beats this 8, and you have to follow with a heart. Give the 3.',
        do: answer('H3'),
      },
      {
        say: 'Lost, and that is fine. You need two wins and six defeats here. A good emissary knows how to lose.',
      },
    ],
  },
  {
    title: 'Exactly two wins',
    steps: [
      {
        say: 'So you lose four more debates with your weak cards. Watch, you always follow the suit.',
        auto: debates('S4', 'S1', 'C1', 'D1'),
        fast: true,
      },
      { say: 'Two cards left, and you still need one win.', do: LISTEN },
      {
        say: 'You have no spade, so you may answer with anything. A trump beats every other suit. Clubs are trump.',
        do: answer('C3'),
      },
      { say: 'That makes two, exactly what he wants. Now you have to lose.', do: LISTEN },
      {
        say: 'Another suit that is not trump always loses, whatever its number.',
        do: answer('H2'),
        stack: (state) => ({
          ...state,
          ...cards('C2 C5 D3 D6 H1 H6 S2 S3', 'D8 D1 S7 H2 C7 S5 H4 S4 H3 H7 S8 C8'),
        }),
      },
      {
        say: 'Your hand was empty and you had exactly two wins, so he supports you. One more or one less would have ended the journey.',
        look: [ruler(1)],
      },
      {
        say: 'All cards were shuffled, and you hold eight new ones for the next court. You choose the order of your visits.',
      },
    ],
  },
  {
    title: 'Your advisors',
    steps: [
      {
        say: 'Next, the King of Diamonds. He wants three wins.',
        do: { type: 'visit', place: 2 },
        look: [ruler(2)],
      },
      {
        say: 'Between two debates your four advisors can help, each of them once per court. Clubs: draw a card for every club in your hand.',
        do: { type: 'help', from: { suit: 'clubs' } },
        look: [advisor('Clubs')],
      },
      {
        say: 'Two clubs, two cards. More cards also mean more debates. Diamonds: draw two, then throw two away.',
        do: { type: 'help', from: { suit: 'diamonds' } },
        look: [advisor('Diamonds')],
      },
      {
        say: 'Throw away the 2 of Clubs and the 3 of Spades.',
        do: { type: 'discard', cardIds: ids('C2 S3') },
      },
      {
        say: 'You hold four trumps now, and they would win too often. Hearts throw away every trump you hold.',
        do: { type: 'help', from: { suit: 'hearts' } },
        look: [advisor('Hearts')],
      },
      {
        say: 'Spades swap this ruler with one you have not visited. Choose the Queen of Clubs.',
        do: { type: 'help', from: { suit: 'spades' }, swapWith: 5 },
        look: [advisor('Spades'), ruler(5)],
      },
      { say: 'Clubs are trump now, but this seat still wants three wins.' },
    ],
  },
  {
    title: 'Old friends',
    steps: [
      {
        say: 'One more strong card would help, but your advisors are tired until the next court.',
      },
      {
        say: 'A ruler who supports you can do the same as the advisor of that suit. Ask the King of Clubs.',
        do: { type: 'help', from: { place: 1 } },
        look: [ruler(1)],
      },
      {
        say: 'You hold one club, so you drew one card, and it is a trump. But each ruler helps only once in the whole game, and it costs you a point.',
      },
      { say: 'Now debate.', do: LISTEN },
      { say: 'Your 7 beats this 5.', do: answer('S7') },
      {
        say: 'You win once more, then you lose three times.',
        auto: debates('H6', 'S2', 'H1', 'H2'),
        fast: true,
      },
      { say: 'Two trumps are left, and you need one more win.', do: LISTEN },
      { say: 'Take it with the 5.', do: answer('C5') },
      { say: 'And now?', do: LISTEN },
      {
        say: 'A lucky topic: it is a trump, and higher than yours. So you lose, just as you want.',
        do: answer('C7'),
      },
      {
        say: 'Three wins, so the Queen supports you too. At the next court all four advisors can help again.',
        look: [ruler(2)],
      },
    ],
  },
  {
    title: 'The last court',
    scene: 'Five courts later. We clear the table and join you at the last one.',
    start: () => ({
      ...base,
      rulers: deal('H12 C13 C12 S12 H13 D13 S13 D12'),
      at: 3,
      won: [1, 2, 0, 5, 4, 7, 6],
      spent: [1],
      hand: deal('S5 H1'),
      scored: deal('S6 D4 S8'),
      discard: deal('D3 D2 S7 C1 C5 H6 D1 S1'),
      deck: [
        ...deal('D8 C3'),
        ...without(ALL, deal('S5 H1 S6 D4 S8 D3 D2 S7 C1 C5 H6 D1 S1 D8 C3')),
      ],
    }),
    steps: [
      {
        say: 'Seven rulers support you. The Queen of Spades wants four wins, and you have three.',
        look: [ruler(3)],
      },
      { say: 'Two debates are left.', do: LISTEN },
      { say: 'No diamond in your hand, so play your trump.', do: answer('S5') },
      { say: 'Four! Now lose the last one.', do: LISTEN },
      { say: 'Nothing is easier.', do: answer('H1') },
      {
        say: 'All eight support you, and you have won. Every kingdom gives two points, minus one for each ruler you asked.',
      },
      { say: 'All eight without their help would make sixteen. That is the perfect journey.' },
    ],
  },
])
