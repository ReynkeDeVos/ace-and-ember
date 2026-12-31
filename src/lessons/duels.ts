import { cardsOf, range, type Card } from '#/games/cards'
import { duels, PLAIN_DUEL, type DuelsAction, type DuelsState } from '#/games/duels'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']
const DECK = cardsOf(range(1, 13))
/** The second deck lies on the same table, so its cards have names of their own. */
const rival = (cards: readonly Card[]) => cards.map((card) => ({ ...card, id: `rival-${card.id}` }))
const theirs = (line: string) => ids(line).map((id) => `rival-${id}`)

/** A hand and the cards that come after it. The lesson plays with a few cards less. */
const stacked = (hand: string, next: string, size = 40) => {
  const [held, first] = [deal(hand), deal(next)]
  return { hand: held, deck: [...first, ...without(DECK, held, first)].slice(0, size) }
}
const foes = (hand: string, next: string, size?: number) => {
  const { hand: held, deck } = stacked(hand, next, size)
  return { hand: rival(held), deck: rival(deck) }
}

const RAMPART = '[data-spot="0"]'
const BASH = '[data-spot="1"]'
const MARCH = '[data-spot="2"]'
const BULWARK = '[data-spot="3"]'
const foe = (ability: string) => `[aria-label^="Mia: ${ability}"]`
const YOU = 'button[aria-label^="You:"]'
const MIA = 'button[aria-label^="Mia:"][aria-label$="Show abilities"]'

function duel(): DuelsState {
  const state = duels.create(1, 2, PLAIN_DUEL)
  Object.assign(
    state.players[0],
    stacked(
      'H4 C4 H9 H12 S6',
      'D6 H2 C8 S3 D2 C6 H7 S8 D11 H5 S5 C3 D8 C2 H6 D10 S9 S4 C12 D3 C9 S10 D9 H3 H8 H13 D5 C5',
    ),
  )
  Object.assign(
    state.players[1],
    foes(
      'S2 S7 D7 C11 D5',
      'C2 H8 D12 S12 H3 D9 D3 H4 C13 C9 H7 S3 H2 D2 H5 C6 D8 S9 H9 D10 C12 H11 S6 S10 C7 H13 D4 S8 D6 S5 H12 D11 C3 H6 D1 S11',
    ),
  )
  return { ...state, turn: 0 }
}

function nemesis(): DuelsState {
  const state = duels.create(1, 2, { rival: 'nemesis', start: 0 })
  Object.assign(state.players[0], stacked('S9 C9 D2 H7 C12', 'D8 S8 C3'), { hero: 'warden' })
  Object.assign(state.players[1], foes('C5 C9 D4 S12 H11', ''), { hero: 'blade' })
  return { ...state, turn: 0, step: 'act', actions: 2 }
}

export const lesson = teach<DuelsState, DuelsAction>('duels', [
  {
    title: 'Your hero',
    kit: {
      groups: [
        { name: 'Your deck', cards: DECK },
        { name: 'Mia’s deck', cards: rival(DECK) },
      ],
      steps: [
        {
          say: 'Everyone has a whole deck of 52 cards here, without Jokers. Your deck is what you fight with, and it is also your life.',
          lit: [0],
        },
        { say: 'Mia has the same one. Nobody ever takes a card from the other deck.', lit: [1] },
        {
          say: 'Both are shuffled, and each of you draws five cards. For this lesson a few cards stay in the box, so it does not take too long.',
        },
      ],
    },
    names,
    start: duel,
    steps: [
      {
        say: 'First you choose a hero. Each one fights in another way. Take the Warden.',
        do: { type: 'pick', hero: 'warden' },
        look: ['[data-hero="warden"]'],
      },
      { say: 'Mia takes the Blade.', auto: [{ type: 'pick', hero: 'blade' }] },
      {
        say: 'This is you. The bar shows how many cards you can still lose. Tap it at any time to read what your hero can do.',
        look: [YOU],
      },
      {
        say: 'These are your four abilities. Each one needs cards that fit together: one suit, one number, cards in a row, or a full house.',
        look: [RAMPART, BASH, MARCH, BULWARK],
      },
      {
        say: 'Whoever begins has one action. Bash wants cards of one number, and two of them hit for 6. Tap both 4s, then Bash, and use it now.',
        do: { type: 'add', slot: 1, cardIds: ids('H4 C4'), fire: true },
        look: [BASH],
      },
      {
        say: 'Six cards went from Mia’s deck to her wounds. Once somebody needs a card and has none left, the duel is lost.',
        look: [MIA],
      },
    ],
  },
  {
    title: 'Being hit',
    names,
    steps: [
      {
        say: 'You drew back up to five cards. Now Mia has two actions, and the Blade strikes with two 7s.',
        auto: [{ type: 'add', slot: 1, cardIds: theirs('S7 D7'), fire: true }],
      },
      {
        say: 'You may defend once against every hit. Each hero does it in another way. The Warden stops 1 damage with each card of one suit. Tap the 2 and the Queen.',
        do: { type: 'defend', cardIds: ids('H2 H12') },
      },
      {
        say: 'You stopped 2 of 5, so only 3 cards went to your wounds. But what you defend with is missing in your next turn, so think twice.',
        look: [YOU],
      },
      {
        say: 'With the second action Mia puts a 2 at Cuts and waits. Cards may lie there and grow in number.',
        auto: [{ type: 'add', slot: 0, cardIds: theirs('S2'), fire: false }],
        look: [foe('Cuts')],
      },
    ],
  },
  {
    title: 'Waiting for more',
    names,
    steps: [
      {
        say: 'You can do that too. Two 6s hit for 6, but three of them would hit for 11. Put yours at Bash and wait for more.',
        do: { type: 'add', slot: 1, cardIds: ids('S6 D6'), fire: false },
        look: [BASH],
      },
      {
        say: 'Some abilities help while cards lie there. At Rampart every hit on you gets 1 weaker. Put the 9 there.',
        do: { type: 'add', slot: 0, cardIds: ids('H9'), fire: false },
        look: [RAMPART],
      },
      {
        say: 'Mia adds a 3 and a 4 to the 2. That makes three in a row.',
        auto: [{ type: 'add', slot: 0, cardIds: theirs('D3 H4'), fire: true }],
      },
      {
        say: 'Cuts hits for 6, and your Rampart takes one off. Your cards are good, so keep them and take the 5.',
        do: { type: 'defend', cardIds: [] },
      },
    ],
  },
  {
    title: 'Items',
    names,
    steps: [
      {
        say: 'Now Mia throws a card of clubs at your Bash. One 6 is gone!',
        auto: [{ type: 'bomb', cardId: theirs('C11')[0]!, slot: 1, place: 0 }],
        look: [BASH],
      },
      {
        say: 'Every card is also an item, and its suit says which. Clubs are bombs. They destroy a card at an ability, or a random one in the hand.',
      },
      {
        say: 'Hearts are potions. They bring your top wound back, and yours is a 6! Tap the 7 of Hearts, then Potion, then Bash. Do not use it yet.',
        do: { type: 'potion', cardId: ids('H7')[0]!, slot: 1, fire: false },
        look: [BASH],
      },
      {
        say: 'One action is left. Add the third 6. A full ability is always used at once.',
        do: { type: 'add', slot: 1, cardIds: ids('C6'), fire: true },
        look: [BASH],
      },
      { say: 'Eleven damage. Waiting was worth it.', look: [MIA] },
    ],
  },
  {
    title: 'Levels',
    names,
    steps: [
      {
        say: 'Mia pays with a 9 and a 5 and reaches level 1. Then a King goes to Smoke.',
        auto: [
          { type: 'level', cardIds: theirs('C9 D5') },
          { type: 'add', slot: 2, cardIds: theirs('C13'), fire: false },
        ],
      },
      {
        say: 'Your first level costs 15. You could also save up for it over several actions. But your 5 and your 10 are enough at once. They leave the game for good.',
        do: { type: 'level', cardIds: ids('H5 D10') },
      },
      {
        say: 'Now defending always stops 1 more. Each hero has three levels, and what they give lasts for the whole duel.',
        look: [YOU],
      },
      {
        say: 'Diamonds are crystals. Throw away what you do not need and draw up to five cards. Tap the Jack, then Crystal. Keep the rest and only draw.',
        do: { type: 'crystal', cardId: ids('D11')[0]!, cardIds: [] },
      },
      {
        say: 'Mia hits with two 7s again. Level 1 made her Knives sharper.',
        auto: [{ type: 'add', slot: 1, cardIds: theirs('H7 C7'), fire: true }],
      },
      {
        say: 'Five would get through. Defend with the 3 of Diamonds alone. Thanks to your level it stops 2.',
        do: { type: 'defend', cardIds: ids('D3') },
      },
      {
        say: 'Mia puts a 10 at Cuts.',
        auto: [{ type: 'add', slot: 0, cardIds: theirs('S10'), fire: false }],
      },
    ],
  },
  {
    title: 'The cloak',
    names,
    steps: [
      {
        say: 'March needs three cards in a row. You have an 8 and a 9. Put them there first.',
        do: { type: 'add', slot: 2, cardIds: ids('S8 S9'), fire: false },
        look: [MARCH],
      },
      {
        say: 'Spades are cloaks. They hide another card, which then counts as whatever you need. Tap the 4, Cloak, the Queen and March, and use it now.',
        do: { type: 'cloak', cardId: ids('S4')[0]!, wildId: ids('C12')[0]!, slot: 2, fire: true },
        look: [MARCH],
      },
      {
        say: 'Mia can defend too. The Blade needs cards in a row for it, and each stops 2.',
        auto: [{ type: 'defend', cardIds: theirs('S3 D4') }],
      },
      {
        say: 'Still three more wounds. Your hand is empty, so you draw five new cards.',
        look: [MIA],
      },
    ],
  },
  {
    title: 'The last hit',
    names,
    steps: [
      {
        say: 'Mia collects cards for a big hit.',
        auto: [
          { type: 'add', slot: 1, cardIds: theirs('D6'), fire: false },
          { type: 'add', slot: 3, cardIds: theirs('H13'), fire: false },
        ],
      },
      {
        say: 'But you are faster. Your 9 of Hearts still lies at Rampart, and it takes four of one suit. Add your three hearts.',
        do: { type: 'add', slot: 0, cardIds: ids('H3 H8 H13'), fire: true },
        look: [RAMPART],
      },
      {
        say: 'Nine damage, and one of your wounds is healed. Mia’s deck ran out on the way, so the cards she has used became a new one. Wounds do not come back.',
        look: [MIA],
      },
      {
        say: 'Five cards are left there. Finish it with your two 5s at Bash.',
        do: { type: 'add', slot: 1, cardIds: ids('D5 C5'), fire: true },
        look: [BASH],
      },
      {
        say: 'Mia needs a sixth card and has none. You win the duel! With no good move you could also have ended your turn early.',
      },
    ],
  },
  {
    title: 'The Nemesis',
    names: ['You', 'Mia'],
    scene: 'You can also play alone, against a Nemesis. That is the dark side of another hero.',
    start: nemesis,
    steps: [
      {
        say: 'The Nemesis has one ability for every suit. It thinks about nothing and always follows the same rules.',
        look: [foe('Needles'), foe('Glint'), foe('Feint'), foe('Dusk')],
      },
      {
        say: 'You always begin, with two actions. Put your two 9s at Bash and use them now.',
        do: { type: 'add', slot: 1, cardIds: ids('S9 C9'), fire: true },
        look: [BASH],
      },
      {
        say: 'It showed its hand and defended with a diamond. It always takes the lowest cards that fit, and never more than it needs.',
        look: [MIA],
      },
      {
        say: 'Put the 7 at Rampart, then it is the turn of the Nemesis.',
        do: { type: 'add', slot: 0, cardIds: ids('H7'), fire: false },
        look: [RAMPART],
      },
      {
        say: 'It lays its whole hand down, each card at its suit. Court cards raise its level instead. Two are enough for the first one.',
        auto: [{ type: 'onward' }],
        look: [foe('Needles')],
      },
      {
        say: 'Then its abilities work from left to right, if the number of cards is right.',
        auto: [{ type: 'onward' }],
      },
      {
        say: 'Two clubs hit for 4, and your Rampart takes one off. This time defend with the 2 of Diamonds.',
        do: { type: 'defend', cardIds: ids('D2') },
      },
      {
        say: 'Now you know everything. A stronger Nemesis begins with a level or two. Or play against a friend, or against a computer that thinks like one.',
      },
    ],
  },
])
