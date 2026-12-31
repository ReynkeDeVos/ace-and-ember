import { type CaptureAction, type CaptureState } from '#/games/capture'
import { cardsOf, joker, range } from '#/games/cards'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

function hunt(row: string, hand: string, deck: string, more: Partial<CaptureState> = {}) {
  return (): CaptureState => {
    const [front, own, next] = [deal(row), deal(hand), deal(deck)]
    const known = [front, own, next, more.discard ?? [], more.lost ?? []]
    const beasts = without(cardsOf([1, ...range(5, 13)]), ...known)
    return {
      v: 1,
      rng: 7,
      // Nobles come late, so the row stays easy to read.
      enemies: beasts.toSorted((a, b) => (a.rank % 11) - (b.rank % 11)),
      row: front,
      deck: [...next, ...without([...cardsOf([2, 3, 4]), joker(1), joker(2)], ...known)],
      hand: own,
      discard: [],
      lost: [],
      step: 'act',
      round: 2,
      phase: 'playing',
      ...more,
    }
  }
}

export const lesson = teach<CaptureState, CaptureAction>('capture', [
  {
    title: 'Catching beasts',
    start: hunt('S9 H6 D8 C11', 'H4 H3 C2 S4', 'S3 S2 H2', { round: 1 }),
    steps: [
      {
        say: 'The wild hides sixteen nobles: the four aces, and every Jack, Queen and King. Bring all of them to your side.',
      },
      {
        say: 'Spend cards of the beast’s own suit. Together they have to reach its number. Catch the 6 with your 4 and your 3.',
        do: { type: 'capture', enemyId: 'hearts-6', cardIds: ids('H4 H3') },
      },
      {
        say: 'All three go to your discard pile. Once your deck runs out, that pile becomes your new deck. Then the 6 fights for you.',
      },
      {
        say: 'A new round. First throw away what you do not need, then your hand fills up to four. The 2 of Clubs can go.',
        do: { type: 'draw', cardIds: ids('C2') },
      },
      {
        say: 'Three spades! 4, 3 and 2 make exactly 9.',
        do: { type: 'capture', enemyId: 'spades-9', cardIds: ids('S4 S3 S2') },
      },
      { say: 'Jacks count 11, Queens 12, Kings 13 and aces 14. For them you need strong beasts.' },
    ],
  },
  {
    title: 'The Joker',
    start: hunt('C9 D13 S7 H8', 'D8 D3 J C4', 'S3 H2 C2', { discard: deal('D4 S2 H3 H4') }),
    steps: [
      {
        say: 'A King! A Joker counts as much as the best card of that suit in your hand. Beside your 8 it is another 8.',
      },
      {
        say: '8 and 8 make 16, and that is enough for 13. More than enough is fine.',
        do: { type: 'capture', enemyId: 'diamonds-13', cardIds: ids('D8 J') },
      },
      {
        say: 'Your first noble. Without a diamond in your hand the Joker would have been worth nothing.',
      },
    ],
  },
  {
    title: 'When nothing fits',
    start: hunt('S10 S13 H9 D7', 'C2 C3 H2 D4', 'S2 H3 C4', { discard: deal('D2 D3 S3') }),
    steps: [
      {
        say: 'No suit is strong enough here. You have to act, so you can yield: the beast in front leaves and takes one of your cards.',
      },
      {
        say: 'Both are lost for good. Give it the 2 of Clubs.',
        do: { type: 'yield', cardId: 'clubs-2' },
      },
      { say: 'The row moves up. Keep your cards and draw.', do: { type: 'draw', cardIds: [] } },
      {
        say: 'Now a King stands in front. If you yield to him, he is lost, and so is the game. Even an ace or court card of yours must never go.',
      },
      {
        say: 'Drive him away instead. Two cards are lost for good, and any beast you choose goes back under its pile.',
        do: { type: 'sacrifice', enemyId: 'spades-13', cardIds: ids('H2 S2') },
      },
      {
        say: 'He comes back later. By then you want better spades. Weak cards you lose here also make your deck stronger.',
      },
    ],
  },
  {
    title: 'The last noble',
    start: hunt('H12 S8 C7', 'H9 H5 C4 S11', '', {
      enemies: [],
      deck: [],
      discard: deal('D1 S1 C1 H1 D11 D12 D13 C11 C12 C13 S12 S13 H11 H13 D9 D10'),
      lost: deal('C2 C3 H2 D4 S2 S3 D2'),
    }),
    steps: [
      { say: 'Fifteen nobles are yours, and the Queen of Hearts is the last one.' },
      {
        say: '9 and 5 make 14.',
        do: { type: 'capture', enemyId: 'hearts-12', cardIds: ids('H9 H5') },
      },
      {
        say: 'All sixteen! You win as soon as no beast is left at all. So these two still have to go, caught or given away.',
      },
      {
        say: 'You lose when a noble is lost for good. Keep your deck small and strong, and catch high beasts of all four suits.',
      },
    ],
  },
])
