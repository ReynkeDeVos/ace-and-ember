import { cardsOf, range } from '#/games/cards'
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
function duel(mine: Side, theirs: Side, next = '') {
  return (): CrownState => {
    const players: CrownState['players'] = [player(mine, 'hearts'), player(theirs, 'spades')]
    const first = deal(next)
    const used = players.flatMap(({ hand, weapons, armor, corruption }) => [
      ...hand,
      ...weapons,
      ...armor,
      ...corruption.map(({ card }) => card),
    ])
    return {
      ...crown.create(1, 2, {}),
      jester: 0,
      turn: 0,
      players,
      deck: [...first, ...without(cardsOf(range(1, 10)), used, first)],
    }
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
    names,
    start: duel({ hand: 'C7 S5 H3' }, { hand: 'C4 S2 D6' }, 'H7 D3 C2'),
    steps: [
      {
        say: 'You lead a royal house: first its Jack, then the Queen, then the King. Whoever loses the King loses the duel.',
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
        auto: [place('spades-2', 'defense')],
      },
      {
        say: 'Your 7 beats Mia’s armour of 2: one health lost. Mia’s 4 does not get through your 5. An attack has to be stronger, not equal.',
      },
      {
        say: 'Weapons and armour stay for the next rounds. Each of you draws new cards: 3 for a Jack, 4 for a Queen, 5 for a King.',
      },
    ],
  },
  {
    title: 'Red cards',
    names,
    start: duel(
      { hand: 'H7 D3 C2', weapons: 'C7', armor: 'S5' },
      { hand: 'C9 D10 H1', weapons: 'C4', armor: 'S6' },
    ),
    steps: [
      {
        say: 'Hearts add their number for this round only. If a card in your stack has the same number, they count twice.',
        ...put('hearts-7', 'attack'),
      },
      { say: 'So your 7 brings 14 more.', auto: [place('clubs-9', 'attack')] },
      {
        say: 'Diamonds in attack hurt more: one more damage if you hit, two if the number lies in your stack.',
        ...put('diamonds-3', 'attack'),
      },
      { say: 'All cards are turned over.', auto: [place('diamonds-10', 'defense')] },
      {
        say: '21 against 6, and two health lost. Mia had put a diamond in defence: whoever is hit draws a card for it, or two if the number lies in the stack.',
      },
      {
        say: 'And look at Mia’s weapons: 4 and 9 count 10, the highest card plus one for each card below it.',
      },
    ],
  },
  {
    title: 'Stacks',
    names,
    start: duel(
      { hand: 'C9 S3 H2', weapons: 'C7', armor: 'S5' },
      { hand: 'C8 S9 H1', weapons: 'C4', armor: 'S6' },
    ),
    steps: [
      {
        say: 'A stack has to grow upwards. Put the 9 of Clubs on your 7, and together they count 10.',
        ...put('clubs-9', 'attack'),
      },
      { say: 'Mia places a card.', auto: [place('clubs-8', 'attack')] },
      {
        say: 'A lower card breaks all higher ones in the stack. The 3 would ruin your armour of 5. But it lies face down, so use it as a bluff in attack.',
        ...put('spades-3', 'attack'),
      },
      { say: 'And open.', auto: [place('spades-9', 'defense')] },
      {
        say: 'A spade does nothing in attack, but Mia could not know that. Your 10 met armour of 6 and 9, also 10: blocked. Mia’s 9 got through.',
      },
    ],
  },
  {
    title: 'Spells',
    names,
    start: duel(
      { hand: 'D6 C2 H3', weapons: 'C7 C8', armor: 'S5' },
      { hand: 'H1 H4 D1', weapons: 'C5', armor: 'S6 S10' },
    ),
    steps: [
      {
        say: 'Any card can also be a spell. Diamonds break the lowest enemy equipment, and everything with their own number.',
        ...put('diamonds-6', 'spell'),
      },
      { say: 'Mia places a card.', auto: [place('hearts-1', 'defense')] },
      {
        say: 'Clubs as a spell: your defence joins your attack for this round. Then nothing protects you.',
        ...put('clubs-2', 'spell'),
      },
      { say: 'Let us see.', auto: [place('hearts-4', 'attack')] },
      {
        say: 'Your attack grew from 9 to 14 and got through. But Mia’s 9 met no defence at all, so both of you lost one health.',
      },
      {
        say: 'Your diamond broke the 6 for its number, and the 5 because it was the lowest that was left. Red spells work after the fight.',
      },
      {
        say: 'Spades do the opposite of clubs. Hearts draw a card into your corruption, and one more for each enemy stack with their number.',
      },
      {
        say: 'If two of your own spells in a round have the same suit, they cancel each other. So do your club and your spade.',
      },
    ],
  },
  {
    title: 'Corruption',
    names,
    start: duel(
      { hand: 'H9 D8 C3', weapons: 'C6', armor: 'S5', corruption: 'S8 H8' },
      { hand: 'S2 H1 D1', weapons: 'C4', armor: 'S7' },
      'C10 D4 H5 C1 D2 H2',
    ),
    steps: [
      {
        say: 'The fourth place is corruption. Cards wait there, two already. Put the 9 of Hearts there as well.',
        ...put('hearts-9', 'corruption'),
      },
      {
        say: 'With as many cards there as your royal has health, corruption breaks out at the end of the round.',
        auto: [place('spades-2', 'attack')],
      },
      {
        say: 'Place the 8 in defence. It draws a card if you are hit.',
        ...put('diamonds-8', 'defense'),
      },
      { say: 'The round ends.', auto: [place('hearts-1', 'defense')] },
      {
        say: 'All three cards came to your hand, together with the new ones. You have six cards now, and Mia has three.',
      },
      {
        say: 'Whoever holds more cards places first, until both have the same number. So you place three in a row now.',
        ...put('clubs-10', 'attack'),
      },
      {
        say: 'While you are corrupt, nothing can go into corruption, and at the end you throw two cards away instead of one.',
      },
    ],
  },
  {
    title: 'A royal falls',
    names,
    start: duel(
      { hand: 'H8 S9 D2', weapons: 'C8', armor: 'S5' },
      { hand: 'C9 H2 D1', weapons: 'C4', armor: 'S7', damage: 2 },
    ),
    steps: [
      {
        say: 'Mia’s Jack has one health left. Your 8 of Hearts counts twice, because an 8 lies in your stack. Attack.',
        ...put('hearts-8', 'attack'),
      },
      { say: 'Mia arms the Jack.', auto: [place('clubs-9', 'attack')] },
      {
        say: 'Put the 9 of Spades on your armour.',
        ...put('spades-9', 'defense'),
      },
      { say: 'And open.', auto: [place('hearts-2', 'defense')] },
      {
        say: 'The Jack falls and takes all weapons and armour along. The Queen steps in with 4 health and draws 4 cards.',
      },
      {
        say: 'With equal hands the Jester decides who places first, and it changes sides each time. If both Kings fall together, nobody wins.',
      },
    ],
  },
])
