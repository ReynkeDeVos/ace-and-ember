import { cardsOf, joker, range } from '#/games/cards'
import { crown, type CrownAction, type CrownPlayer, type CrownState } from '#/games/crown'

import { deal, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']

type Side = Partial<Omit<CrownPlayer, 'hand' | 'weapons' | 'armor' | 'corruption'>> & {
  hand: string
  weapons?: string
  armor?: string
  corruption?: string
}
const player = (side: Side, suit: 'hearts' | 'spades'): CrownPlayer => ({
  suit,
  royal: 0,
  damage: 0,
  corrupt: false,
  placed: { attack: [], defense: [], spell: [] },
  ...side,
  hand: deal(side.hand),
  weapons: deal(side.weapons ?? ''),
  armor: deal(side.armor ?? ''),
  corruption: deal(side.corruption ?? '').map((card) => ({ card, secret: false })),
})
function duel(mine: Side, theirs: Side) {
  return (): CrownState => {
    const players: CrownState['players'] = [player(mine, 'hearts'), player(theirs, 'spades')]
    const used = players.flatMap(({ hand, weapons, armor, corruption, placed }) => [
      ...hand,
      ...Object.values(placed).flat(),
      ...weapons,
      ...armor,
      ...corruption.map(({ card }) => card),
    ])
    return {
      ...crown.create(1, 2, {}),
      jester: 0,
      turn: 0,
      players,
      deck: without(cardsOf(range(1, 10)), used),
    }
  }
}
/**
 * The new hands after a round, and what is drawn from the deck after them. These duels are long, so
 * a card may come back from the discard pile a little early.
 */
const hands =
  (mine: string, theirs: string, next = '') =>
  (state: CrownState): CrownState => {
    const [own, others, first] = [deal(mine), deal(theirs), deal(next)]
    const [a, b] = state.players
    return {
      ...state,
      players: [
        { ...a, hand: own },
        { ...b, hand: others },
      ],
      deck: [...first, ...without([...a.hand, ...b.hand, ...state.deck], own, others, first)],
      discard: without(state.discard, own, others, first),
    }
  }
const place = (cardId: string, zone: CrownAction['zone']): CrownAction => ({
  type: 'place',
  cardId,
  zone,
})

/** A move of the player: the card glows by itself, then its place. */
const put = (cardId: string, zone: CrownAction['zone']) => ({
  do: place(cardId, zone),
  look: [`[data-spot="${zone}"]:enabled`],
})

export const lesson = teach<CrownState, CrownAction>('crown', [
  {
    title: 'A round',
    kit: {
      groups: [
        { name: 'Your house', cards: cardsOf([11, 12, 13], ['hearts']) },
        { name: 'Mia’s house', cards: cardsOf([11, 12, 13], ['spades']) },
        { name: 'In the box', cards: cardsOf([11, 12, 13], ['clubs', 'diamonds']), out: true },
        { name: 'The deck', cards: cardsOf(range(1, 10)) },
        { name: 'Jester', cards: [joker()] },
      ],
      steps: [
        {
          say: 'We play with one ordinary deck of 52 cards. A Joker is the Jester, who only shows which of you begins.',
        },
        {
          say: 'Each of you leads the Jack, Queen and King of one suit. You get hearts and Mia gets spades. The other six stay in the box.',
          lit: [0, 1, 2],
        },
        {
          say: 'The cards from ace to 10 are shuffled into one deck for both of you. Each draws three to begin with.',
          lit: [3],
        },
      ],
    },
    names,
    start: duel({ hand: 'C7 S5 H3' }, { hand: 'C4 S6 D6' }),
    steps: [
      {
        say: 'Your Jack stands in front. When he falls, the Queen steps in, and then the King. Whoever loses the King loses the duel.',
      },
      {
        say: 'Both of you place cards in secret, one after the other. Clubs in attack are weapons. Tap the 7, then Attack.',
        ...put('clubs-7', 'attack'),
      },
      {
        say: 'Mia places one too. You only see where it lies.',
        auto: [place('clubs-4', 'attack')],
      },
      {
        say: 'Spades in defence are armour. Put your 5 there.',
        ...put('spades-5', 'defense'),
      },
      {
        say: 'Everyone keeps one card, and it is thrown away. Then all cards are turned over at once.',
        auto: [place('spades-6', 'defense')],
        stack: hands('H7 D3 D4', 'C8 D10 H10'),
      },
      {
        say: 'Your 7 beats Mia’s armour of 6: one health lost. Mia’s 4 does not get through your 5. An attack has to be stronger, not equal.',
      },
      {
        say: 'Weapons and armour stay for the next rounds. Each of you draws new cards: 3 for a Jack, 4 for a Queen, 5 for a King.',
      },
    ],
  },
  {
    title: 'Red cards',
    names,
    steps: [
      {
        say: 'With equal hands the Jester decides who places first, and it changes sides each time. So now Mia begins.',
        auto: [place('clubs-8', 'attack')],
      },
      {
        say: 'Hearts add their number for this round only. If a card in your stack has the same number, they count twice.',
        ...put('hearts-7', 'attack'),
      },
      { say: 'So your 7 brings 14 more.', auto: [place('diamonds-10', 'defense')] },
      {
        say: 'Diamonds in attack hurt more: one more damage if you hit, two if the number lies in your stack.',
        ...put('diamonds-3', 'attack'),
        stack: hands('C9 S3 S2', 'C5 S8 S9 H1 S1'),
      },
      {
        say: '21 against 6, and two health lost. With the one from before that makes three, and a Jack has no more. Mia’s Jack falls!',
      },
      {
        say: 'He takes all weapons and armour along. The Queen steps in with 4 health, and she draws 4 cards.',
      },
      {
        say: 'Mia also had a diamond in defence. Whoever is hit draws a card for it, or two if the number lies in the stack.',
      },
      {
        say: 'And Mia hit you as well: weapons of 4 and 8 count 9, the highest card plus one for each card below it. You lost one health.',
      },
    ],
  },
  {
    title: 'Stacks',
    names,
    steps: [
      {
        say: 'Mia holds five cards now. Whoever holds more places first, until both have the same number.',
        auto: [place('clubs-5', 'attack'), place('hearts-1', 'corruption')],
      },
      {
        say: 'A stack has to grow upwards. Put the 9 of Clubs on your 7, and together they count 10.',
        ...put('clubs-9', 'attack'),
      },
      { say: 'Mia places a card.', auto: [place('spades-8', 'defense')] },
      {
        say: 'A lower card breaks all higher ones in the stack. The 3 would ruin your armour of 5. But it lies face down, so use it as a bluff in attack.',
        ...put('spades-3', 'attack'),
      },
      {
        say: 'And open.',
        auto: [place('spades-9', 'defense')],
        stack: hands('D8 C2 C6', 'H4 D1 D2 S4'),
      },
      {
        say: 'A spade does nothing in attack, but Mia could not know that. Your 10 met armour of 8 and 9, also 10: blocked.',
      },
      { say: 'And Mia’s 5 was not stronger than your 5. Nobody was hurt.' },
    ],
  },
  {
    title: 'Spells',
    names,
    steps: [
      { say: 'Mia has one card more and begins.', auto: [place('hearts-4', 'attack')] },
      {
        say: 'Any card can also be a spell. Diamonds break the lowest enemy equipment, and everything with their own number.',
        ...put('diamonds-8', 'spell'),
      },
      { say: 'Mia places a card.', auto: [place('diamonds-1', 'corruption')] },
      {
        say: 'Clubs as a spell: your defence joins your attack for this round. Then nothing protects you.',
        ...put('clubs-2', 'spell'),
      },
      {
        say: 'Let us see.',
        auto: [place('diamonds-2', 'corruption')],
        stack: hands('H9 D7 H8', 'C3 S10 H2 S7', 'S6 C1'),
      },
      {
        say: 'Your attack grew from 10 to 15 and got through. But Mia’s 9 met no defence at all, so both of you lost one health.',
      },
      {
        say: 'Your diamond broke the 8 for its number, and the 5 because it was the lowest that was left. Red spells work after the fight.',
      },
      {
        say: 'Spades do the opposite of clubs: your attack joins your defence. If you cast a club and a spade in one round, they cancel each other.',
      },
      { say: 'Two of your own spells with the same suit cancel each other as well.' },
    ],
  },
  {
    title: 'Corruption',
    names,
    steps: [
      { say: 'Mia begins again.', auto: [place('clubs-3', 'attack')] },
      {
        say: 'The fourth place is corruption. Cards wait there, and Mia has three already. Put your 7 of Diamonds there.',
        ...put('diamonds-7', 'corruption'),
      },
      {
        say: 'With as many cards there as your royal has health, corruption breaks out at the end of the round. A Jack needs three.',
        auto: [place('spades-10', 'defense')],
      },
      {
        say: 'Hearts as a spell draw a card into your corruption, and one more for each enemy stack with their number. Mia has a 9, so cast yours.',
        ...put('hearts-9', 'spell'),
      },
      {
        say: 'The round ends.',
        auto: [place('hearts-2', 'attack')],
        stack: hands('C10 H5 H3 D7 S6 C1', 'H6 D9 D5 S4'),
      },
      {
        say: 'Two cards from the deck and your 7 make three. They all came to your hand, together with the new ones. Six cards against four!',
      },
      {
        say: 'While you are corrupt, nothing can go into corruption, and at the end you throw two cards away instead of one.',
      },
    ],
  },
  {
    title: 'A strong round',
    names,
    steps: [
      {
        say: 'You hold more cards, so you place first. Make your weapons stronger: 7, 9 and 10 count 12.',
        ...put('clubs-10', 'attack'),
      },
      {
        say: 'The 7 of Diamonds is worth a lot now, because a 7 lies in your stack: two more damage.',
        ...put('diamonds-7', 'attack'),
      },
      { say: 'Mia places a card.', auto: [place('hearts-6', 'attack')] },
      { say: 'Do not forget your Jack. Put the 6 on his armour.', ...put('spades-6', 'defense') },
      { say: 'Mia attacks.', auto: [place('diamonds-9', 'attack')] },
      {
        say: 'A 5 lies in your armour, so the 5 of Hearts counts twice.',
        ...put('hearts-5', 'defense'),
      },
      { say: 'And open.', auto: [place('diamonds-5', 'corruption')] },
      {
        say: '12 against 11: you got through for three health, and the Queen falls. Mia’s attack broke on your defence of 17.',
      },
      { say: 'Now only the King is left on Mia’s side, with 5 health and 5 cards.' },
    ],
  },
  {
    title: 'The last King',
    names,
    scene: 'Many rounds later. We clear the table and join the last round of a close duel.',
    start: duel(
      {
        royal: 2,
        damage: 3,
        weapons: 'C6 C8',
        armor: 'S5',
        hand: 'H8 S9 D2',
        placed: { attack: deal('S2'), defense: deal('S7'), spell: [] },
      },
      {
        royal: 2,
        damage: 4,
        weapons: 'C4',
        armor: 'S6',
        hand: 'C9 H2 D10',
        placed: { attack: deal('H3'), defense: deal('D1'), spell: [] },
      },
    ),
    steps: [
      {
        say: 'King against King, and both of you have placed two cards already. Mia’s King has one health left.',
      },
      {
        say: 'Your 8 of Hearts counts twice, because an 8 lies in your stack. Attack!',
        ...put('hearts-8', 'attack'),
      },
      { say: 'Mia arms the King.', auto: [place('clubs-9', 'attack')] },
      { say: 'Put the 9 of Spades on your armour.', ...put('spades-9', 'defense') },
      { say: 'And open.', auto: [place('hearts-2', 'defense')] },
      {
        say: 'Mia’s King falls, and you win the duel. You were hit too, but yours still stands. If both Kings fall together, nobody wins.',
      },
    ],
  },
])
