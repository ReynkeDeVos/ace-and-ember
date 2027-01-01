import { cardsOf, joker, range } from '#/games/cards'
import { crown, type CrownAction, type CrownPlayer, type CrownState } from '#/games/crown'
import { t } from '#/lib/language'

import { deal, without } from './cards'
import { teach } from './lesson'

type Side = Partial<Omit<CrownPlayer, 'hand' | 'weapons' | 'armor'>> & {
  hand: string
  weapons?: string
  armor?: string
}
const player = (side: Side, suit: 'hearts' | 'spades'): CrownPlayer => ({
  suit,
  royal: 0,
  damage: 0,
  corrupt: false,
  placed: { attack: [], defense: [], spell: [] },
  corruption: [],
  ...side,
  hand: deal(side.hand),
  weapons: deal(side.weapons ?? ''),
  armor: deal(side.armor ?? ''),
})
function duel(mine: Side, theirs: Side) {
  return (): CrownState => {
    const players: CrownState['players'] = [player(mine, 'hearts'), player(theirs, 'spades')]
    const used = players.flatMap(({ hand, weapons, armor, placed }) => [
      ...hand,
      ...Object.values(placed).flat(),
      ...weapons,
      ...armor,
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

export const lesson = () =>
  teach<CrownState, CrownAction>('crown', [
    {
      title: t('A round', 'Eine Runde'),
      kit: {
        groups: [
          { name: t('Your house', 'Dein Haus'), cards: cardsOf([11, 12, 13], ['hearts']) },
          { name: t('Mia’s house', 'Mias Haus'), cards: cardsOf([11, 12, 13], ['spades']) },
          {
            name: t('In the box', 'In der Schachtel'),
            cards: cardsOf([11, 12, 13], ['clubs', 'diamonds']),
            out: true,
          },
          { name: t('The deck', 'Das Deck'), cards: cardsOf(range(1, 10)) },
          { name: t('Jester', 'Narr'), cards: [joker()] },
        ],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards. A Joker is the Jester, who only shows which of you begins.',
              'Wir spielen mit einem normalen Deck aus 52 Karten. Ein Joker ist der Narr, der nur zeigt, wer von euch beginnt.',
            ),
          },
          {
            say: t(
              'Each of you leads the Jack, Queen and King of one suit. You get hearts and Mia gets spades. The other six stay in the box.',
              'Jeder führt Bube, Dame und König einer Farbe. Du bekommst Herz und Mia Pik. Die anderen sechs bleiben in der Schachtel.',
            ),
            lit: [0, 1, 2],
          },
          {
            say: t(
              'The cards from ace to 10 are shuffled into one deck for both of you. Each draws three to begin with.',
              'Die Karten von Ass bis 10 werden zu einem Deck für euch beide gemischt. Am Anfang zieht jeder drei.',
            ),
            lit: [3],
          },
          {
            say: t(
              'Each Jack stands in front, with the Queen and the King waiting behind him. The other 34 cards lie between you as a closed draw pile.',
              'Vor jedem steht sein Bube, Dame und König warten dahinter. Die übrigen 34 Karten liegen als verdeckter Nachziehstapel bereit.',
            ),
            lit: [0, 1, 3],
          },
        ],
      },
      start: duel({ hand: 'C7 S5 H3' }, { hand: 'C4 S6 D6' }),
      steps: [
        {
          say: t(
            'Your Jack stands in front. When he falls, the Queen steps in, and then the King. Whoever loses the King loses the duel.',
            'Vorne steht dein Bube. Fällt er, kommt die Dame, und dann der König. Wer den König verliert, verliert das Duell.',
          ),
        },
        {
          say: t(
            'Both of you place cards in secret, one after the other. Clubs in attack are weapons. Tap the 7, then Attack.',
            'Ihr legt abwechselnd Karten, und zwar verdeckt. Kreuzkarten im Angriff sind Waffen. Tippe auf die 7, dann auf Angriff.',
          ),
          ...put('clubs-7', 'attack'),
        },
        {
          say: t(
            'Mia places one too. You only see where it lies.',
            'Auch Mia legt eine. Du siehst nur, wo sie liegt.',
          ),
          auto: [place('clubs-4', 'attack')],
        },
        {
          say: t(
            'Spades in defence are armour. Put your 5 there.',
            'Pikkarten in der Abwehr sind Rüstung. Leg deine 5 dorthin.',
          ),
          ...put('spades-5', 'defense'),
        },
        {
          say: t(
            'One card is left over for each of you, and it is thrown away. Then all cards are turned over at once.',
            'Eine Karte bleibt bei jedem übrig und wird abgeworfen. Dann werden alle Karten auf einmal aufgedeckt.',
          ),
          auto: [place('spades-6', 'defense')],
          stack: hands('H7 D3 D4', 'C8 D10 H10'),
        },
        {
          say: t(
            'Your 7 beats Mia’s armour of 6, so Mia loses one health. Mia’s 4 does not get through your 5. An attack has to be stronger, not equal.',
            'Deine 7 schlägt Mias Rüstung von 6, also verliert Mia ein Leben. Mias 4 kommt nicht durch deine 5. Ein Angriff muss stärker sein, gleich reicht nicht.',
          ),
        },
        {
          say: t(
            'Weapons and armour stay for the next rounds. Each of you draws new cards: 3 for a Jack, 4 for a Queen, 5 for a King.',
            'Waffen und Rüstung bleiben für die nächsten Runden. Jeder zieht neue Karten: 3 beim Buben, 4 bei der Dame, 5 beim König.',
          ),
        },
      ],
    },
    {
      title: t('Red cards', 'Rote Karten'),
      steps: [
        {
          say: t(
            'With equal hands the Jester decides who places first, and it changes sides each time. So now Mia begins.',
            'Bei gleich vielen Karten entscheidet der Narr, wer zuerst legt, und er wechselt jedes Mal die Seite. Jetzt beginnt also Mia.',
          ),
          auto: [place('clubs-8', 'attack')],
        },
        {
          say: t(
            'Hearts add their number for this round only. If a weapon or armour there has the same number, they count twice.',
            'Herz zählt mit seiner Zahl nur in dieser Runde dazu. Hat dort eine Waffe oder Rüstung dieselbe Zahl, zählt es doppelt.',
          ),
          ...put('hearts-7', 'attack'),
        },
        {
          say: t('So your 7 brings 14 more.', 'Deine 7 bringt also 14 mehr.'),
          auto: [place('diamonds-10', 'defense')],
        },
        {
          say: t(
            'Diamonds in attack hurt more: one more damage if you hit, two if a weapon there has the same number.',
            'Karo im Angriff tut mehr weh: ein Schaden mehr, wenn du triffst, und zwei, wenn dort eine Waffe dieselbe Zahl hat.',
          ),
          ...put('diamonds-3', 'attack'),
          stack: hands('C9 S3 S2', 'C5 S8 S9 H1 S1'),
        },
        {
          say: t(
            '21 against 6, and Mia loses two health. With the one from before that makes three, and a Jack has no more. Mia’s Jack falls!',
            '21 gegen 6, und Mia verliert zwei Leben. Mit dem von vorhin sind das drei, und mehr hat ein Bube nicht. Mias Bube fällt!',
          ),
        },
        {
          say: t(
            'He takes all weapons and armour along. The Queen steps in with 4 health, and she draws 4 cards.',
            'Er nimmt alle Waffen und Rüstungen mit. Die Dame kommt mit 4 Leben, und sie zieht 4 Karten.',
          ),
        },
        {
          say: t(
            'Mia also had a diamond in defence. Whoever is hit draws a card for it, or two if the armour there has the same number.',
            'Mia hatte auch ein Karo in der Abwehr. Wer getroffen wird, zieht dafür eine Karte, oder zwei, wenn dort eine Rüstung dieselbe Zahl hat.',
          ),
        },
        {
          say: t(
            'But Mia hit you as well. Weapons of 4 and 8 count 9: the highest card, plus one for each card below it. You lost one health.',
            'Aber Mia hat dich auch getroffen. Waffen mit 4 und 8 zählen 9: die höchste Karte, plus eins für jede darunter. Du hast ein Leben verloren.',
          ),
        },
      ],
    },
    {
      title: t('Stacks', 'Stapel'),
      steps: [
        {
          say: t(
            'Mia holds five cards now. Whoever holds more places first, until both have the same number.',
            'Mia hat jetzt fünf Karten. Wer mehr hat, legt zuerst, bis ihr gleich viele habt.',
          ),
          auto: [place('clubs-5', 'attack'), place('hearts-1', 'corruption')],
        },
        {
          say: t(
            'In a stack, each new card has to be higher. Put the 9 of Clubs on your 7, and together they count 10.',
            'In einem Stapel muss jede neue Karte höher sein. Leg die Kreuz 9 auf deine 7, und zusammen zählen sie 10.',
          ),
          ...put('clubs-9', 'attack'),
        },
        {
          say: t('Mia places a card.', 'Mia legt eine Karte.'),
          auto: [place('spades-8', 'defense')],
        },
        {
          say: t(
            'A lower card breaks all higher ones in the stack. The 3 would ruin your armour of 5. But it lies face down, so use it as a bluff in attack.',
            'Eine kleinere Karte zerbricht alle größeren im Stapel. Die 3 würde deine Rüstung von 5 ruinieren. Aber sie liegt verdeckt, also bluffe mit ihr im Angriff.',
          ),
          ...put('spades-3', 'attack'),
        },
        {
          say: t('Now all cards are turned over.', 'Jetzt wird alles aufgedeckt.'),
          auto: [place('spades-9', 'defense')],
          stack: hands('D8 C2 C6', 'H4 D1 D2 S4'),
        },
        {
          say: t(
            'A spade does nothing in attack, but Mia could not know that. Your 10 met armour of 8 and 9, also 10: blocked.',
            'Pik bewirkt im Angriff nichts, aber das konnte Mia nicht wissen. Deine 10 traf auf Rüstung mit 8 und 9, auch 10: abgewehrt.',
          ),
        },
        {
          say: t(
            'And Mia’s 5 was not stronger than your 5. Nobody was hurt.',
            'Und Mias 5 war nicht stärker als deine 5. Niemand wurde verletzt.',
          ),
        },
      ],
    },
    {
      title: t('Spells', 'Zauber'),
      steps: [
        {
          say: t('Mia has one card more and begins.', 'Mia hat eine Karte mehr und beginnt.'),
          auto: [place('hearts-4', 'attack')],
        },
        {
          say: t(
            'Any card can also be a spell. Diamonds break the lowest enemy equipment, and everything with their own number.',
            'Jede Karte kann auch ein Zauber sein. Karo zerbricht die kleinste gegnerische Ausrüstung und alles mit der eigenen Zahl.',
          ),
          ...put('diamonds-8', 'spell'),
        },
        {
          say: t('Mia places a card.', 'Mia legt eine Karte.'),
          auto: [place('diamonds-1', 'corruption')],
        },
        {
          say: t(
            'Clubs as a spell: your defence joins your attack for this round. Then nothing protects you.',
            'Kreuz als Zauber: In dieser Runde zählt deine Abwehr zum Angriff dazu. Dafür schützt dich dann nichts.',
          ),
          ...put('clubs-2', 'spell'),
        },
        {
          say: t('Let us see.', 'Mal sehen.'),
          auto: [place('diamonds-2', 'corruption')],
          stack: hands('H9 D7 H8', 'C3 S10 H2 S7', 'S6 C1'),
        },
        {
          say: t(
            'Your attack grew from 10 to 15 and got through. But Mia’s 9 met no defence at all, so both of you lost one health.',
            'Dein Angriff wuchs von 10 auf 15 und kam durch. Aber Mias 9 traf auf gar keine Abwehr, also habt ihr beide ein Leben verloren.',
          ),
        },
        {
          say: t(
            'Your diamond broke the 8 for its number, and the 5 because it was the lowest that was left. Red spells work after the fight.',
            'Dein Karo zerbrach die 8 wegen ihrer Zahl und die 5, weil sie die kleinste war, die noch lag. Rote Zauber wirken nach dem Kampf.',
          ),
        },
        {
          say: t(
            'Spades do the opposite of clubs: your attack joins your defence. But cast a club and a spade in one round, and both drop to 0.',
            'Pik ist das Gegenteil von Kreuz: Dein Angriff zählt zur Abwehr dazu. Wirkst du aber Kreuz und Pik in einer Runde, fällt beides auf 0.',
          ),
        },
        {
          say: t(
            'Two of your own spells with the same suit cancel each other.',
            'Zwei eigene Zauber derselben Farbe heben sich auf.',
          ),
        },
      ],
    },
    {
      title: t('Corruption', 'Verderbnis'),
      steps: [
        { say: t('Mia begins again.', 'Mia beginnt wieder.'), auto: [place('clubs-3', 'attack')] },
        {
          say: t(
            'The fourth place is corruption. Cards wait there, and Mia has three already. Put your 7 of Diamonds there.',
            'Der vierte Platz ist die Verderbnis. Dort warten Karten, und Mia hat schon drei. Leg deine Karo 7 dorthin.',
          ),
          ...put('diamonds-7', 'corruption'),
        },
        {
          say: t(
            'With as many cards there as your royal has health, corruption breaks out at the end of the round. A Jack needs three.',
            'Liegen dort so viele Karten, wie deine Figur Leben hat, bricht die Verderbnis am Ende der Runde aus. Ein Bube braucht drei.',
          ),
          auto: [place('spades-10', 'defense')],
        },
        {
          say: t(
            'Hearts as a spell put a card from the deck into your corruption, and one more for each enemy stack with their number. Mia has a 9, so cast yours.',
            'Herz als Zauber legt eine Karte vom Deck in deine Verderbnis, und eine mehr für jeden gegnerischen Stapel mit derselben Zahl. Mia hat eine 9, also wirk deine.',
          ),
          ...put('hearts-9', 'spell'),
        },
        {
          say: t('The round ends.', 'Die Runde endet.'),
          auto: [place('hearts-2', 'attack')],
          stack: hands('C10 H5 H3 D7 S6 C1', 'H6 D9 D5 S4'),
        },
        {
          say: t(
            'Two cards from the deck and your 7 make three. They all came to your hand, together with the new ones. Six cards against four!',
            'Zwei Karten vom Deck und deine 7 sind drei. Sie kamen alle auf deine Hand, zusammen mit den neuen. Sechs Karten gegen vier!',
          ),
        },
        {
          say: t(
            'While you are corrupt, nothing can go into corruption, and at the end you throw two cards away instead of one.',
            'Solange du verdorben bist, kann nichts in die Verderbnis, und am Ende wirfst du zwei Karten ab statt einer.',
          ),
        },
      ],
    },
    {
      title: t('A strong round', 'Eine starke Runde'),
      steps: [
        {
          say: t(
            'You hold more cards, so you place first. Make your weapons stronger: 7, 9 and 10 count 12.',
            'Du hast mehr Karten, also legst du zuerst. Mach deine Waffen stärker: 7, 9 und 10 zählen 12.',
          ),
          ...put('clubs-10', 'attack'),
        },
        {
          say: t(
            'The 7 of Diamonds is worth a lot now, because a 7 lies in your stack: two more damage.',
            'Die Karo 7 ist jetzt viel wert, weil in deinem Stapel eine 7 liegt: zwei Schaden mehr.',
          ),
          ...put('diamonds-7', 'attack'),
        },
        {
          say: t('Mia places a card.', 'Mia legt eine Karte.'),
          auto: [place('hearts-6', 'attack')],
        },
        {
          say: t(
            'Do not forget your Jack. Put the 6 on his armour.',
            'Vergiss deinen Buben nicht. Leg die 6 auf seine Rüstung.',
          ),
          ...put('spades-6', 'defense'),
        },
        { say: t('Mia attacks.', 'Mia greift an.'), auto: [place('diamonds-9', 'attack')] },
        {
          say: t(
            'A 5 lies in your armour, so the 5 of Hearts counts twice.',
            'In deiner Rüstung liegt eine 5, also zählt die Herz 5 doppelt.',
          ),
          ...put('hearts-5', 'defense'),
        },
        {
          say: t('Now all cards are turned over.', 'Jetzt wird alles aufgedeckt.'),
          auto: [place('diamonds-5', 'corruption')],
        },
        {
          say: t(
            '12 against 11: you got through for three health, and the Queen falls. Mia’s attack broke on your defence of 17.',
            '12 gegen 11: Du kommst durch, Mia verliert drei Leben, und die Dame fällt. Mias Angriff prallt an deiner Abwehr von 17 ab.',
          ),
        },
        {
          say: t(
            'Now only the King is left on Mia’s side, with 5 health and 5 cards.',
            'Jetzt hat Mia nur noch den König, mit 5 Leben und 5 Karten.',
          ),
        },
      ],
    },
    {
      title: t('The last King', 'Der letzte König'),
      scene: t(
        'Many rounds later. We clear the table and join the last round of a close duel.',
        'Viele Runden später. Wir räumen den Tisch ab und springen in die letzte Runde eines knappen Duells.',
      ),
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
          say: t(
            'King against King, and both of you have placed two cards already. Mia’s King has one health left.',
            'König gegen König, und ihr habt beide schon zwei Karten gelegt. Mias König hat noch ein Leben.',
          ),
        },
        {
          say: t(
            'Your 8 of Hearts counts twice, because an 8 lies in your stack. Attack!',
            'Deine Herz 8 zählt doppelt, weil in deinem Stapel eine 8 liegt. Angriff!',
          ),
          ...put('hearts-8', 'attack'),
        },
        {
          say: t('Mia arms the King.', 'Mia rüstet den König.'),
          auto: [place('clubs-9', 'attack')],
        },
        {
          say: t('Put the 9 of Spades on your armour.', 'Leg die Pik 9 auf deine Rüstung.'),
          ...put('spades-9', 'defense'),
        },
        {
          say: t('Now all cards are turned over.', 'Jetzt wird alles aufgedeckt.'),
          auto: [place('hearts-2', 'defense')],
        },
        {
          say: t(
            'Mia’s King falls, and you win the duel. You were hit too, but yours still stands. If both Kings fall together, nobody wins.',
            'Mias König fällt, und du gewinnst das Duell. Auch du wurdest getroffen, aber deiner steht noch. Fallen beide Könige zusammen, gewinnt keiner.',
          ),
        },
      ],
    },
  ])
