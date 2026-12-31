import { cardsOf, joker, range } from '#/games/cards'
import type { RegicideAction, RegicideState } from '#/games/regicide'

import { deal, ids, one, without } from './cards'
import { teach } from './lesson'

interface Table extends Partial<
  Omit<RegicideState, 'hands' | 'enemy' | 'castle' | 'tavern' | 'discard'>
> {
  enemy: string
  castle?: string
  hands: string[]
  /** The next cards of the tavern. */
  next?: string
  discard?: string
}
function table({ enemy, castle = 'H11 D12 C13', hands, next = '', discard = '', ...more }: Table) {
  return (): RegicideState => {
    const [own, first, gone] = [hands.map(deal), deal(next), deal(discard)]
    const jesters = hands.length > 2 ? [joker(1)] : []
    const played = (more.played ?? []).flatMap(({ cards }) => cards)
    const all = [...cardsOf(range(1, 10)), ...jesters]
    const nobody = own.map(() => null)
    return {
      v: 1,
      rng: 3,
      hands: own,
      tavern: [...first, ...without(all, ...own, first, gone, played)],
      castle: deal(castle),
      discard: gone,
      enemy: one(enemy),
      damage: 0,
      played: [],
      immunityCancelled: false,
      turn: 0,
      phase: 'play',
      yielded: own.map(() => false),
      jestersUsed: 0,
      signals: nobody,
      events: [],
      ...more,
    }
  }
}
const attack = (cards: string): RegicideAction => ({ type: 'attack', cardIds: ids(cards) })
const suffer = (cards: string): RegicideAction => ({ type: 'suffer', cardIds: ids(cards) })
const ENEMY = '[aria-label="Enemy"]'

export const lesson = teach<RegicideState, RegicideAction>('regicide', [
  {
    title: 'The first Jack',
    kit: {
      groups: [
        { name: 'Castle', cards: cardsOf([11, 12, 13]) },
        { name: 'Tavern', cards: cardsOf(range(1, 10)) },
        { name: 'Jesters', cards: [joker(1), joker(2)] },
      ],
      steps: [
        { say: 'We play with one ordinary deck of 52 cards and two Jokers.' },
        {
          say: 'The Jacks, Queens and Kings are your enemies. They wait in the castle: Jacks on top, then the Queens, then the Kings.',
          lit: [0],
        },
        {
          say: 'The cards from ace to 10 are the tavern, your draw pile. Alone you take eight of them into your hand.',
          lit: [1],
        },
        {
          say: 'The two Jokers are Jesters. Alone you keep both beside the table, as a way out of trouble.',
          lit: [2],
        },
      ],
    },
    start: table({
      enemy: 'D11',
      castle: 'C11 D12 S13',
      hands: ['S6 C7 H4 D3 C2 H9 S2 D8'],
      next: 'S10 C8 C3 H3 S3 C1 S5 D6 H1 S1 D10 H10 C10 C9 H8 D7 H5 D4',
    }),
    steps: [
      {
        say: 'Your first enemy steps out of the castle. A whole game has all twelve royals. Here we fight four: two Jacks, a Queen and a King.',
        look: [ENEMY],
      },
      {
        say: 'Each turn you play a card. Its number is your attack, and its suit adds a power. Spades weaken the hits of this enemy. Play the 6.',
        do: attack('S6'),
      },
      {
        say: 'The Jack still stands and hits back. He would hit for 10, but your 6 protects you. Discard cards worth 4 or more.',
        do: suffer('H4'),
      },
      {
        say: 'Your shield stays until this Jack falls. Now clubs: they do double damage.',
        do: attack('C7'),
      },
      {
        say: '6 and 14 make 20, exactly his health. An exact hit brings him to your side: he now lies on top of your deck, the tavern.',
      },
      {
        say: 'Whoever defeats a royal takes no hit and plays again. Hit for more than you need, and the royal goes to the discard pile.',
      },
    ],
  },
  {
    title: 'Fresh cards',
    steps: [
      {
        say: 'Your hand gets thin. Diamonds draw as many cards as their number, up to the 8 you may hold.',
        do: attack('D8'),
      },
      {
        say: 'There he is, the Jack you won over. The new one hits for the full 10. Pay with the 10 of Spades.',
        do: suffer('S10'),
      },
      {
        say: 'Hearts bring discarded cards back: up to nine of them go under the tavern. If it runs dry, you can draw nothing.',
        do: attack('H9'),
      },
      { say: 'He hits again. The 8 and the 2 are just enough.', do: suffer('C8 C2') },
      {
        say: 'He is a Jack of Clubs, so your clubs would not hit twice. No enemy minds the power of its own suit, but the damage still counts.',
        look: [ENEMY],
      },
      {
        say: 'In your hand a Jack is worth 10, a Queen 15 and a King 20. Send yours.',
        do: attack('D11'),
      },
      {
        say: 'He fell, and with his suit your Jack drew new cards on top. On to the next one.',
      },
    ],
  },
  {
    title: 'Two at once',
    steps: [
      {
        say: 'A Queen has 30 health and hits for 15. A King has 40 and hits for 20. For that you need more than one card.',
        look: [ENEMY],
      },
      {
        say: 'You can play two to four cards of the same number together, if they add up to 10 at most. Play these three 3s.',
        do: attack('C3 H3 S3'),
      },
      {
        say: 'Each suit worked with the whole 9: double damage, up to nine cards back, nine less for you to take. Pay the other 6.',
        do: suffer('D6'),
      },
      {
        say: 'An ace is an animal companion. It joins one other card and adds 1 and its suit. Play the 5 with the ace.',
        do: attack('S5 C1'),
      },
      {
        say: '6, doubled by the club of your companion: 30 altogether, exactly. The Queen is yours.',
      },
    ],
  },
  {
    title: 'A tight spot',
    steps: [
      {
        say: 'The last one is the King of Spades. Your spades cannot protect you from him, and he hits for 20.',
        look: [ENEMY],
      },
      { say: 'You only have two cards. Draw three with your diamond.', do: attack('D3') },
      {
        say: 'You need 20, and your whole hand is worth 19! If you cannot pay, you lose. But alone you have two Jesters: tap Jester, then Use it.',
        do: { type: 'refill' },
      },
      {
        say: 'A Jester throws your hand away and gives you eight new cards. Now you can pay.',
        do: suffer('D10 H10'),
      },
      { say: 'Hit him with your strongest club. That makes 20.', do: attack('C10') },
      { say: 'He hits once more. Keep the 9 of Clubs.', do: suffer('H8 D7 H5') },
      { say: 'And now finish him.', do: attack('C9') },
      {
        say: 'The castle is free! Winning without a Jester is gold, with one silver, with two bronze. You can also use one before you attack.',
      },
    ],
  },
  {
    title: 'Together',
    scene: 'With friends some things are different. We clear the table and invite two.',
    names: ['You', 'Mia', 'Ben'],
    start: table({
      enemy: 'S11',
      castle: 'H11 D12 C13',
      hands: ['D5 H10 S8 C2 C4', 'H2 S10 C3 D2', 'J H7 S3 D6 C5'],
      next: 'C9 D7 S2 H5 D4',
    }),
    steps: [
      {
        say: 'You all fight the same castle, one after the other. Two players hold 7 cards, three 6 and four 5.',
      },
      {
        say: 'Never tell each other which cards you hold. Diamonds now feed everyone: from you on, all draw in turn. Play the 5.',
        do: attack('D5'),
      },
      {
        say: 'Whoever attacked takes the hit alone. Pay with the 10 of Hearts.',
        do: suffer('H10'),
      },
      {
        say: 'Mia has no good attack and yields: no attack, only the hit. Mia pays it.',
        auto: [{ type: 'yield' }, suffer('S10')],
      },
      {
        say: 'You may not yield if everyone else did so on their last turn. Ben plays a Jester. With three or more players they are in the deck.',
        auto: [attack('J')],
      },
      {
        say: 'A Jester breaks the immunity of the enemy, and there is no hit. Then Ben chooses who goes next. You could now signal: I have a good play.',
        auto: [{ type: 'chooseNext', player: 0 }],
      },
      {
        say: 'Ben picked you. Before, your spades did nothing against the Jack of Spades. Now they work.',
        do: attack('S8'),
      },
      { say: 'Only 2 are left of his hit.', do: suffer('C2') },
      {
        say: 'If one of you cannot pay, all of you lose. So keep an eye on how many cards the others hold.',
      },
    ],
  },
])
