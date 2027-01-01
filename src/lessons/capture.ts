import { type CaptureAction, type CaptureState } from '#/games/capture'
import { cardsOf, joker, range } from '#/games/cards'
import { t } from '#/lib/language'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const base: Omit<CaptureState, 'enemies' | 'row' | 'deck' | 'hand'> = {
  v: 1,
  // The first shuffle brings back the 6 of Hearts.
  rng: 18,
  discard: [],
  lost: [],
  step: 'act',
  round: 1,
  phase: 'playing',
}
const row = deal('S9 H6 D8 C7')
/** Who joins the row next. Nobles come late, so the row stays easy to read. */
const next = deal('S13 H10 C11 S5 H5')
const hand = deal('H4 H3 C2 S4')
const draw = (cards = ''): CaptureAction => ({ type: 'draw', cardIds: ids(cards) })
const capture = (enemy: string, cards: string): CaptureAction => ({
  type: 'capture',
  enemyId: ids(enemy)[0]!,
  cardIds: ids(cards),
})

export const lesson = () =>
  teach<CaptureState, CaptureAction>('capture', [
    {
      title: t('Catching beasts', 'Wesen fangen'),
      kit: {
        groups: [
          { name: t('Yours', 'Deine'), cards: [...cardsOf([2, 3, 4]), joker(1), joker(2)] },
          { name: t('Beasts', 'Wesen'), cards: cardsOf(range(5, 10)) },
          { name: t('Nobles', 'Adlige'), cards: cardsOf([1, 11, 12, 13]) },
        ],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards and two Jokers. It is split into two piles.',
              'Wir spielen mit einem normalen Deck aus 52 Karten und zwei Jokern. Es wird in zwei Stapel geteilt.',
            ),
          },
          {
            say: t(
              'The weak cards are yours: every 2, 3 and 4, and both Jokers. These 14 cards are your first pile.',
              'Die schwachen Karten gehören dir: alle 2, 3 und 4 und beide Joker. Diese 14 Karten sind dein erster Stapel.',
            ),
            lit: [0],
          },
          {
            say: t(
              'The other 40 cards are the wild. Everything from 5 to 10 is a beast. Aces, Jacks, Queens and Kings are nobles.',
              'Die anderen 40 Karten sind die Wildnis. Alles von 5 bis 10 ist ein Wesen. Asse, Buben, Damen und Könige sind Adlige.',
            ),
            lit: [1, 2],
          },
          {
            say: t(
              'Each pile is shuffled by itself. Four cards of the wild lie open in a row, and you draw four cards of your own.',
              'Jeder Stapel wird für sich gemischt. Vier Karten der Wildnis liegen offen in einer Reihe, und von deinem Stapel ziehst du vier auf die Hand.',
            ),
            lit: [0, 1, 2],
          },
          {
            say: t(
              'If one of the first four is a noble, it goes to the very bottom of the wild. Other nobles can come at any time.',
              'Ist unter den ersten vier schon ein Adliger, kommt er ganz nach unten in den Stapel. Die anderen Adligen können jederzeit auftauchen.',
            ),
            lit: [2],
          },
        ],
      },
      start: () => ({
        ...base,
        row,
        hand,
        enemies: [
          ...next,
          ...without(cardsOf([1, ...range(5, 13)]), row, next).toSorted(
            (a, b) => (a.rank % 11) - (b.rank % 11),
          ),
        ],
        deck: deal('S3 S2 J D4 D2 C3 H2 D3 C4 K'),
      }),
      steps: [
        {
          say: t(
            'The wild comes to you in a row of four. Below lie your own pile and your hand of four cards.',
            'Die Wildnis kommt in einer Viererreihe zu dir. Darunter liegen dein eigener Stapel und deine Hand mit vier Karten.',
          ),
          look: [
            `[aria-label="${t('Enemies', 'Gegner')}"]`,
            '[data-pile=""]',
            ...ids('H4 H3 C2 S4').map((id) => `[data-card="${id}"]`),
          ],
        },
        {
          say: t(
            'The wild hides sixteen nobles: the four aces, and every Jack, Queen and King. Bring all of them to your side.',
            'In der Wildnis verstecken sich sechzehn Adlige: die vier Asse und alle Buben, Damen und Könige. Bring sie alle auf deine Seite.',
          ),
        },
        {
          say: t(
            'Spend cards of the beast’s own suit. Together they have to reach its number, and more is fine. Catch the 6 with your 4 and your 3.',
            'Gib Karten in der Farbe des Wesens aus. Zusammen müssen sie mindestens seine Zahl erreichen. Fange die 6 mit deiner 4 und deiner 3.',
          ),
          do: capture('H6', 'H4 H3'),
        },
        {
          say: t(
            'All three went to your discard pile. When your deck runs out, that pile becomes your new deck. Then the 6 fights for you.',
            'Alle drei liegen jetzt auf deinem Ablagestapel. Ist dein Deck leer, wird er zum neuen Deck. Dann kämpft die 6 für dich.',
          ),
        },
        {
          say: t(
            'A new round. First throw away what you do not need, then your hand fills up to four. The 2 of Clubs can go.',
            'Eine neue Runde. Wirf zuerst ab, was du nicht brauchst, dann füllt sich deine Hand auf vier. Die Kreuz 2 kann weg.',
          ),
          do: draw('C2'),
        },
        {
          say: t(
            'Three spades! 4, 3 and 2 make exactly 9.',
            'Dreimal Pik! 4, 3 und 2 ergeben genau 9.',
          ),
          do: capture('S9', 'S4 S3 S2'),
        },
        {
          say: t(
            'A King! Jacks count 11, Queens 12, Kings 13 and aces 14. For them you need strong beasts.',
            'Ein König! Buben zählen 11, Damen 12, Könige 13 und Asse 14. Für sie brauchst du starke Wesen.',
          ),
          look: ['[data-card="spades-13"]'],
        },
      ],
    },
    {
      title: t('The Joker', 'Der Joker'),
      steps: [
        {
          say: t(
            'You hold a Joker. Keep it, and draw three cards.',
            'Du hältst einen Joker. Behalte ihn und zieh drei Karten.',
          ),
          do: draw(),
        },
        {
          say: t(
            'A Joker counts as much as your best card of that suit in hand. Beside your 4 it is another 4, and that makes 8.',
            'Ein Joker zählt so viel wie deine beste Handkarte in der Farbe des Wesens. Neben deiner 4 ist er noch eine 4, und das macht 8.',
          ),
          do: capture('D8', 'D4 J'),
        },
        {
          say: t(
            'Without a diamond in your hand, the Joker would have been worth nothing here.',
            'Ohne ein Karo auf der Hand wäre der Joker hier nichts wert gewesen.',
          ),
        },
      ],
    },
    {
      title: t('When nothing fits', 'Wenn nichts passt'),
      steps: [
        { say: t('Fill your hand again.', 'Fülle deine Hand wieder auf.'), do: draw() },
        {
          say: t(
            'No suit is strong enough here. But you have to act, so you can yield: the beast in front leaves and takes one of your cards.',
            'Keine Farbe ist hier stark genug. Etwas musst du aber tun, also lass das vorderste Wesen ziehen. Es nimmt eine deiner Karten mit.',
          ),
        },
        {
          say: t(
            'Both are lost for good. Give it the 2 of Diamonds.',
            'Beide sind endgültig verloren. Gib ihm die Karo 2.',
          ),
          do: { type: 'yield', cardId: 'diamonds-2' },
        },
        {
          say: t(
            'The row moves up. Keep your cards and draw.',
            'Die Reihe rückt auf. Behalte deine Karten und zieh.',
          ),
          do: draw(),
        },
        {
          say: t(
            'Now the King stands in front. If you yield to him he is lost, and so is the game. A noble of your own must never go either.',
            'Jetzt steht der König vorn. Lässt du ihn ziehen, ist er verloren und das Spiel auch. Auch einen eigenen Adligen darfst du nie hergeben.',
          ),
        },
        {
          say: t(
            'Drive him away instead. Two of your cards are lost for good, and any beast you choose goes back under its pile.',
            'Vertreibe ihn stattdessen. Zwei deiner Karten sind endgültig verloren, und ein Wesen deiner Wahl kommt wieder unter den Stapel.',
          ),
          do: { type: 'sacrifice', enemyId: 'spades-13', cardIds: ids('H2 D3') },
        },
        {
          say: t(
            'He comes back later, and by then you want better spades. Losing weak cards also makes your deck stronger.',
            'Er kommt später wieder, und bis dahin brauchst du bessere Pikkarten. Übrigens: Mit jeder schwachen Karte weniger wird dein Deck stärker.',
          ),
        },
      ],
    },
    {
      title: t('Your own beasts', 'Eigene Wesen'),
      steps: [
        {
          say: t(
            'Draw two. Your deck only has one card left, so your discard pile is shuffled and becomes the new deck.',
            'Zieh zwei. Dein Deck hat nur noch eine Karte, also wird dein Ablagestapel gemischt und zum neuen Deck.',
          ),
          do: draw(),
          // What comes next is what the beasts of the first rounds are good for.
          stack: (state) => ({
            ...state,
            deck: [
              ...deal('H4 S9 D8').filter(({ id }) => state.deck.some((card) => card.id === id)),
              ...without(state.deck, deal('H4 S9 D8')),
            ],
          }),
        },
        {
          say: t(
            'Look, the 6 of Hearts is on your side now. And you can catch the Jack: 3 and 4, and the Joker is another 4. That makes 11.',
            'Schau, die Herz 6 ist jetzt auf deiner Seite. Und du kannst den Buben fangen: 3 und 4, und der Joker ist noch eine 4. Das macht 11.',
          ),
          do: capture('C11', 'C3 C4 K'),
        },
        { say: t('Your first noble. Draw three.', 'Dein erster Adliger. Zieh drei.'), do: draw() },
        {
          say: t(
            'Strong cards at last! 6 and 4 make 10, so catch the big one in front.',
            'Endlich starke Karten! 6 und 4 machen 10, also fange das große Wesen ganz vorn.',
          ),
          do: capture('H10', 'H6 H4'),
        },
        {
          say: t(
            'That is how it grows: every beast you catch helps you to catch a stronger one.',
            'So wächst es: Jedes Wesen, das du fängst, hilft dir, ein stärkeres zu fangen.',
          ),
        },
      ],
    },
    {
      title: t('The last noble', 'Der letzte Adlige'),
      scene: t(
        'Many rounds later. We clear the table and go to the end of a good hunt.',
        'Viele Runden später. Wir räumen den Tisch ab und springen ans Ende einer guten Jagd.',
      ),
      start: () => ({
        ...base,
        round: 24,
        row: deal('H12 S8'),
        hand: deal('H9 H5 D10 S11'),
        enemies: [],
        deck: [],
        discard: deal('D1 S1 C1 H1 D11 D12 D13 C11 C12 C13 S12 S13 H11 H13 D9 C10'),
        lost: deal('C2 C3 H2 D4 S2 S3 D2'),
      }),
      steps: [
        {
          say: t(
            'Fifteen nobles are yours, and the Queen of Hearts is the last one. 9 and 5 make 14.',
            'Fünfzehn Adlige gehören dir, und die Herz-Dame ist die letzte. 9 und 5 machen 14.',
          ),
          do: capture('H12', 'H9 H5'),
        },
        {
          say: t(
            'All sixteen! But you only win when no beast is left at all. So the 8 has to go as well: catch it or let it leave.',
            'Alle sechzehn! Aber du gewinnst erst, wenn gar kein Wesen mehr da ist. Also muss auch die 8 weg: Du fängst sie oder lässt sie ziehen.',
          ),
        },
        { say: t('Draw first.', 'Zieh zuerst.'), do: draw() },
        {
          say: t(
            'Your Jack of Spades is strong enough alone.',
            'Dein Pik-Bube ist allein stark genug.',
          ),
          do: capture('S8', 'S11'),
        },
        {
          say: t(
            'The wild is empty, and you have won. You lose when a noble is lost for good, or when you have no card left.',
            'Die Wildnis ist leer, und du hast gewonnen. Du verlierst, wenn ein Adliger endgültig verloren ist oder du keine Karte mehr hast.',
          ),
        },
        {
          say: t(
            'Keep your deck small and strong, and catch high beasts of all four suits.',
            'Halte dein Deck klein und stark, und fange hohe Wesen aller vier Farben.',
          ),
        },
      ],
    },
  ])
