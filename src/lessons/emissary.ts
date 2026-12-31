import { cardsOf, range } from '#/games/cards'
import type { EmissaryAction, EmissaryState } from '#/games/emissary'

import { deal, without } from './cards'
import { teach } from './lesson'

const RULERS = 'H12 C13 D13 S12 H13 C12 S13 D12'

function court(hand: string, deck: string, more: Partial<EmissaryState> = {}) {
  return (): EmissaryState => {
    const [own, next] = [deal(hand), deal(deck)]
    const used = [own, next, more.discard ?? [], more.scored ?? []]
    return {
      v: 1,
      rng: 5,
      rulers: deal(RULERS),
      won: [],
      spent: [],
      tired: [],
      at: null,
      hand: own,
      deck: [...next, ...without(cardsOf(range(1, 8)), ...used)],
      discard: [],
      scored: [],
      topic: null,
      last: null,
      discarding: false,
      phase: 'playing',
      ...more,
    }
  }
}
const ruler = (place: number) => `[aria-label="Kingdoms"] li:nth-child(${place + 1}) button`
const advisor = (suit: string) => `[aria-label^="${suit} advisor"]`

export const lesson = teach<EmissaryState, EmissaryAction>('emissary', [
  {
    title: 'A visit',
    start: court('C1 C3 D7 D2 H3 S1 S4 S6', 'D5 H8'),
    steps: [
      {
        say: 'Win over eight rulers. The number above each one tells how many debates they want you to win. Exactly that many.',
      },
      {
        say: 'You will debate once with every card in your hand. This hand is weak, so go where little is asked: the King of Clubs wants two.',
        do: { type: 'visit', place: 1 },
        look: [ruler(1)],
      },
      {
        say: 'His suit is trump now. Hear his topic, the top card of the deck.',
        do: { type: 'listen' },
      },
      {
        say: 'A 5 of Diamonds. If you can, you have to answer with the same suit. The higher card wins.',
        do: { type: 'answer', cardId: 'diamonds-7' },
      },
      { say: 'One win. Hear the next topic.', do: { type: 'listen' } },
      {
        say: 'Cards run from the ace, which is a 1, to the 8. Nothing beats this 8, and you have to follow with your heart.',
        do: { type: 'answer', cardId: 'hearts-3' },
      },
      {
        say: 'Lost, and that is fine. You need two wins and six defeats here. A good emissary knows how to lose.',
      },
    ],
  },
  {
    title: 'Exactly two wins',
    start: court('C3 H2', 'S6 D8', {
      at: 1,
      scored: deal('D7'),
      discard: deal('D5 H8 H3 S1 S7 S4 S8 C1 C6 D1 D2'),
    }),
    steps: [
      { say: 'Two cards left, and you still need one win.', do: { type: 'listen' } },
      {
        say: 'You have no spade, so you may answer with anything. A trump beats every other suit. Clubs are trump.',
        do: { type: 'answer', cardId: 'clubs-3' },
      },
      {
        say: 'That makes two, exactly what he wants. From now on you have to lose.',
        do: { type: 'listen' },
      },
      {
        say: 'Another suit that is not trump always loses, whatever its number.',
        do: { type: 'answer', cardId: 'hearts-2' },
      },
      {
        say: 'Your hand is empty and you have exactly two wins, so he supports you. One more or one less would end the journey.',
        look: [ruler(1)],
      },
      {
        say: 'All cards are shuffled, and you hold eight new ones for the next court. You choose the order of your visits.',
      },
    ],
  },
  {
    title: 'Your advisors',
    start: court('C2 C5 H6 S3', 'D8 D1 S7 H1', {
      at: 2,
      won: [1],
      scored: deal('D6'),
      discard: deal('D3 D2 D4 S1 S8 C1 C6'),
    }),
    steps: [
      {
        say: 'Before a debate your four advisors can help, each of them once per court. Clubs: draw a card for every club in your hand.',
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
        do: { type: 'discard', cardIds: ['clubs-2', 'spades-3'] },
      },
      {
        say: 'Hearts throw away every trump you hold. That helps when you would win too often.',
        do: { type: 'help', from: { suit: 'hearts' } },
        look: [advisor('Hearts')],
      },
      {
        say: 'Spades swap this ruler with one you have not visited. Choose the Queen of Clubs.',
        do: { type: 'help', from: { suit: 'spades' }, swapWith: 5 },
        look: [advisor('Spades'), ruler(5)],
      },
      {
        say: 'Clubs are trump now, but this seat still wants three wins. At the next court all four can help again.',
      },
    ],
  },
  {
    title: 'Old friends',
    start: court('S2 S7 H5 D6', 'C4 H7', {
      at: 3,
      won: [1, 0],
      scored: deal('S5 S6 D4 D8'),
      tired: ['hearts'],
      discard: deal('D3 D2 D1 S1 S3 C1 C6 H6'),
    }),
    steps: [
      {
        say: 'Four wins, as the Queen wants, but two trumps are left. Your Hearts advisor has already helped at this court.',
      },
      {
        say: 'A ruler who supports you can do the same as the advisor of that suit. Ask the Queen of Hearts.',
        do: { type: 'help', from: { place: 0 } },
        look: [ruler(0)],
      },
      {
        say: 'Both trumps are gone. But each ruler helps only once in the whole game, and it costs you a point.',
      },
      {
        say: 'Every kingdom gives two points, minus one for each ruler you asked. All eight without help would make sixteen.',
      },
    ],
  },
])
