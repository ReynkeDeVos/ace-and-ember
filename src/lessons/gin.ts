import { cardsOf, range } from '#/games/cards'
import { gin, PLAIN_GIN, type GinAction, type GinState } from '#/games/gin'
import { spoken, t } from '#/lib/language'

import { deal, without } from './cards'
import { askVariants, teach } from './lesson'

/** A new hand: yours, Mia's, the open card and the cards that come next. */
function hand(mine: string, theirs: string, open: string, next: string) {
  const [a, b, pile, first] = [deal(mine), deal(theirs), deal(open), deal(next)]
  return {
    cards: [a, b],
    pile,
    stock: [...first, ...without(cardsOf(range(1, 13)), a, b, pile, first)],
  }
}
const OPEN = spoken(() => t('[aria-label^="Open card"]', '[aria-label^="Offene Karte"]'))
const HIDDEN = spoken(() => t('[aria-label^="Hidden cards"]', '[aria-label^="Verdeckte Karten"]'))
export const lesson = () =>
  teach<GinState, GinAction>('gin', [
    {
      title: t('Sets and runs', 'Sätze und Folgen'),
      kit: {
        groups: [{ name: t('The deck', 'Das Deck'), cards: cardsOf(range(1, 13)) }],
        steps: [
          {
            say: t(
              'Play with 52 cards, without Jokers. Group your cards to have fewer leftover points than your opponent Mia. Win hands to reach 100 points first.',
              'Ihr spielt mit 52 Karten ohne Joker. Bilde Gruppen, damit dir weniger Restpunkte bleiben als deiner Gegnerin Mia. Erreiche zuerst 100 Punkte.',
            ),
          },
          {
            say: t(
              'All cards are shuffled, and each of you gets ten. In the middle lies one open card, and beside it the other 31 as a closed pile.',
              'Alle Karten werden gemischt, und ihr bekommt je zehn. In der Mitte liegt eine Karte offen und daneben die anderen 31 als verdeckter Stapel.',
            ),
          },
        ],
      },
      start: () => ({
        ...gin.create(1, 2, PLAIN_GIN),
        dealer: 1,
        turn: 0,
        ...hand(
          'H4 H5 H6 C9 D9 S9 C2 S3 D7 S12',
          'D10 D11 D12 C4 D4 S4 S13 C6 H8 C13',
          'H7',
          'D5 D1',
        ),
      }),
      steps: [
        {
          say: t(
            'The first dealer is picked at random. Mia deals, so you get first choice of the open card. Look at your ten cards before deciding.',
            'Das Los entscheidet, wer zuerst gibt. Mia gibt, also hast du die erste Wahl bei der offenen Karte. Schau dir vorher deine zehn Karten an.',
          ),
          look: [HIDDEN(), OPEN()],
        },
        {
          say: t(
            'Cards that fit together form a meld, marked by a coloured bar. Your 4, 5 and 6 of Hearts form a run, at least three cards in order in one suit.',
            'Passende Karten bilden eine Kombination. Der farbige Balken markiert sie. Herz-4, -5 und -6 bilden eine Folge, also mindestens drei Karten einer Farbe hintereinander.',
          ),
          look: ['[data-card="hearts-4"]', '[data-card="hearts-5"]', '[data-card="hearts-6"]'],
        },
        {
          say: t(
            'A set is three or four cards of the same number, like your Nines. A card can only be in one meld.',
            'Ein Satz sind drei oder vier Karten mit derselben Zahl, wie deine Neunen. Jede Karte gehört nur zu einer Kombination.',
          ),
          look: ['[data-card="clubs-9"]', '[data-card="diamonds-9"]', '[data-card="spades-9"]'],
        },
        {
          say: t(
            'Cards outside melds are deadwood. Aces are low and count 1, Jacks, Queens and Kings count 10. Your 2, 3, 7 and Queen add up to 22.',
            'Karten außerhalb deiner Kombinationen zählen Restpunkte. Asse zählen 1 und stehen vor der 2, Bildkarten zählen 10. Deine 2, 3, 7 und Dame ergeben 22.',
          ),
        },
        {
          say: t(
            'Take the open 7 of Hearts. It fits right after the 6, so your run grows without adding any deadwood.',
            'Nimm die offene Herz-7. Sie passt direkt hinter die 6 und verlängert deine Folge, ohne dir Restpunkte zu bringen.',
          ),
          do: { type: 'take' },
          look: [OPEN()],
        },
        {
          say: t(
            'You have eleven cards. Discard one to get back to ten. You can’t return the open card you just took, so discard the Queen to lose 10 deadwood.',
            'Du hast elf Karten und musst wieder auf zehn kommen. Die gerade genommene offene Karte darfst du nicht zurücklegen. Wirf die Dame ab, um 10 Restpunkte loszuwerden.',
          ),
          do: { type: 'discard', cardId: 'spades-12' },
        },
        {
          say: t(
            'You’re down to 22 − 10 = 12 deadwood. A discard ends your turn.',
            'Du hast noch 22 − 10 = 12 Restpunkte. Mit dem Abwurf endet dein Zug.',
          ),
        },
        {
          say: t(
            ['Mia drew from the hidden pile.', 'Then Mia put a King on your Queen.'],
            ['Mia hat verdeckt gezogen.', 'Danach hat Mia einen König auf deine Dame gelegt.'],
          ),
          auto: [{ type: 'draw' }, { type: 'discard', cardId: 'clubs-13' }],
        },
        {
          say: t(
            'Now you can take Mia’s King or draw a hidden card. The King fits no meld and would cost 10, so draw from the pile.',
            'Du hast die Wahl zwischen Mias König und einer verdeckten Karte. Der König passt nirgends und würde 10 zählen. Zieh verdeckt.',
          ),
          do: { type: 'draw' },
          look: [HIDDEN()],
        },
      ],
    },
    {
      title: t('Knocking', 'Klopfen'),
      steps: [
        {
          say: t(
            'The ace adds 1 to your 12. Discarding the 7 of Diamonds would leave 1 + 2 + 3 = 6. They’re different suits, so they don’t form a run.',
            'Das Ass erhöht deine 12 auf 13. Ohne die Karo-7 bleiben 1 + 2 + 3 = 6. Die drei Karten haben verschiedene Farben, bilden also keine Folge.',
          ),
        },
        {
          say: t(
            'With at most 10 deadwood after discarding, you may end the hand. That’s called knocking. Select the 7 of Diamonds and knock with 6.',
            'Bleiben nach dem Abwurf höchstens 10 Restpunkte, darfst du die Runde beenden. Das heißt Klopfen. Wähle die Karo-7 und klopfe mit 6.',
          ),
          do: { type: 'knock', cardId: 'diamonds-7' },
        },
        {
          say: t(
            'After a knock the game adds Mia’s spare cards to your melds if they fit. The 8 of Hearts fits after your 7 and stops counting.',
            'Nach dem Klopfen legt das Spiel passende Karten an deine Kombinationen an. Mias Herz-8 passt hinter deine 7 und zählt nicht mehr.',
          ),
        },
        {
          say: t(
            'Mia’s King, 6 and 5 leave 10 + 6 + 5 = 21 deadwood. You have less, so you score the difference, 21 − 6 = 15 points.',
            'Mias König, 6 und 5 ergeben 10 + 6 + 5 = 21 Restpunkte. Du hast weniger und bekommst den Unterschied, also 21 − 6 = 15 Punkte.',
          ),
        },
        {
          say: t(
            'Your 15 points carry over. Tap Next hand to show you’re ready. The next deal waits for you both.',
            'Deine 15 Punkte bleiben dir. Tippe auf „Nächste Runde“, wenn du bereit bist. Erst wenn ihr beide so weit seid, gibt es neue Karten.',
          ),
          do: { type: 'next' },
        },
        {
          say: t(
            'Mia was ready too, so you both have new cards. The winner deals next. That’s you, so Mia gets first choice of the open card.',
            'Auch Mia war bereit, also habt ihr neue Karten. Wer gewinnt, gibt als Nächstes. Das bist du, darum hat Mia die erste Wahl bei der offenen Karte.',
          ),
          auto: [{ type: 'next' }],
          stack: (state) => ({
            ...state,
            ...hand(
              'S5 S6 S7 H11 D11 C11 C9 D2 C2 H1',
              'C6 C7 C8 D3 H3 S3 S1 D1 H4 D13',
              'S13',
              'C5',
            ),
          }),
        },
      ],
    },
    {
      title: t('Undercut', 'Unterboten'),
      steps: [
        {
          say: t(
            'Mia left the King, so now you may take it. Your new hand has 1 + 2 + 2 + 9 = 14 deadwood.',
            'Mia hat den König liegen lassen. Damit hast du die Wahl. Deine neue Hand hat 1 + 2 + 2 + 9 = 14 Restpunkte.',
          ),
          auto: [{ type: 'refuse' }],
        },
        {
          say: t(
            'The King doesn’t fit your run or your Jacks and would add 10 deadwood. Leave it.',
            'Der König passt weder zu deiner Folge noch zu deinen Buben und würde 10 Restpunkte bringen. Lass ihn liegen.',
          ),
          do: { type: 'refuse' },
        },
        {
          say: t(
            [
              'You both passed, so Mia had to draw a hidden card.',
              'Then Mia knocked right away. Compare what you both have left over.',
            ],
            [
              'Ihr habt beide abgelehnt, also musste Mia verdeckt ziehen.',
              'Danach hat Mia sofort geklopft. Vergleiche jetzt eure Restpunkte.',
            ],
          ),
          auto: [{ type: 'draw' }, { type: 'knock', cardId: 'diamonds-13' }],
        },
        {
          say: t(
            'Mia’s two aces and 4 make 1 + 1 + 4 = 6 deadwood. Look at your cards below. Your 9 of Clubs extends Mia’s run from 5 to 8.',
            'Mias zwei Asse und die 4 ergeben 1 + 1 + 4 = 6 Restpunkte. Schau unten auf deine Karten. Deine Kreuz-9 passt an Mias Kreuz-Folge von 5 bis 8.',
          ),
        },
        {
          say: t(
            'Only your ace and two Twos still count. That’s 1 + 2 + 2 = 5. Mia knocked, but you have less deadwood.',
            'Nur dein Ass und die beiden Zweien zählen noch. Das ergibt 1 + 2 + 2 = 5. Mia hat geklopft, aber du hast weniger Restpunkte.',
          ),
        },
        {
          say: t(
            'Matching or beating the player who knocked is an undercut. You score the difference plus 10, so 6 − 5 + 10 = 11 points.',
            'Hast du nach Mias Klopfen gleich viele oder weniger Restpunkte, hast du Mia unterboten. Du bekommst den Unterschied plus 10, also 6 − 5 + 10 = 11 Punkte.',
          ),
        },
        {
          say: t(
            'You now lead 15 + 11 = 26 to 0. Start the next hand.',
            'Du führst jetzt mit 15 + 11 = 26 zu 0. Starte die nächste Runde.',
          ),
          do: { type: 'next' },
        },
        {
          say: t(
            'Mia was ready too. You won again, so you dealt, and Mia gets first choice of the new open card.',
            'Auch Mia war bereit. Du hast wieder gewonnen und gegeben, also hat Mia die erste Wahl bei der neuen offenen Karte.',
          ),
          auto: [{ type: 'next' }],
          stack: (state) => ({
            ...state,
            ...hand(
              'H4 H5 H6 H7 C9 D9 S9 C1 C2 S12',
              'S10 S11 S3 C4 D4 S4 D13 C6 H8 D7',
              'D8',
              'C12 C3',
            ),
          }),
        },
      ],
    },
    {
      title: t('Gin', 'Gin'),
      steps: [
        {
          say: t(
            'Mia left the open 8, so now you decide. Your ace, 2 and Queen are worth 1 + 2 + 10 = 13 deadwood.',
            'Mia hat die offene 8 liegen lassen. Jetzt entscheidest du. Dein Ass, deine 2 und deine Dame zählen 1 + 2 + 10 = 13 Restpunkte.',
          ),
          auto: [{ type: 'refuse' }],
        },
        {
          say: t(
            'The 8 of Diamonds fits neither your hearts nor your Nines. Leave it too.',
            'Die Karo-8 passt weder zu deiner Herz-Folge noch zu deinen Neunen. Lass sie auch liegen.',
          ),
          do: { type: 'refuse' },
        },
        {
          say: t(
            [
              'Both of you passed, so Mia had to draw from the hidden pile.',
              'Then Mia discarded a Queen.',
            ],
            [
              'Ihr habt beide abgelehnt, also musste Mia vom verdeckten Stapel ziehen.',
              'Danach hat Mia eine Dame abgeworfen.',
            ],
          ),
          auto: [{ type: 'draw' }, { type: 'discard', cardId: 'clubs-12' }],
        },
        {
          say: t(
            'You already have a Queen, but two don’t make a set. Draw from the hidden pile and hope for the 3 of Clubs to go with your ace and 2.',
            'Du hast schon eine Dame, aber zwei sind noch kein Satz. Zieh verdeckt. Die Kreuz-3 würde zu deinem Ass und deiner 2 passen.',
          ),
          do: { type: 'draw' },
          look: [HIDDEN()],
        },
        {
          say: t(
            'The 3 completes your club run and cuts your deadwood to 10. If every card fits into a meld after your discard, that’s gin. You earn an extra 20 points.',
            'Die 3 macht deine Kreuz-Folge komplett. Es bleiben 10 Restpunkte. Passt nach dem Abwurf jede Karte in eine Kombination, hast du Gin und bekommst 20 Punkte extra.',
          ),
        },
        {
          say: t(
            'Your Queen is the only card left outside a meld. Select the Queen and tap Gin!',
            'Nur die Dame gehört noch zu keiner Kombination. Wähle die Dame und tippe auf „Gin!“',
          ),
          do: { type: 'knock', cardId: 'spades-12' },
        },
        {
          say: t(
            'With gin, Mia can’t add anything to your melds. Only Mia’s three Fours form a meld. The other seven cards count 10 + 10 + 3 + 10 + 6 + 8 + 7 = 54.',
            'Bei Gin darf Mia nichts anlegen. Nur Mias drei Vieren bilden einen Satz. Die übrigen sieben Karten zählen 10 + 10 + 3 + 10 + 6 + 8 + 7 = 54 Restpunkte.',
          ),
        },
        {
          say: t(
            'Gin scores all 54 plus a bonus of 20. That’s 74 for the hand. With your earlier 26 you reach 100 and win the match.',
            'Für Gin bekommst du alle 54 Punkte und 20 extra, also 74 für die Runde. Mit deinen bisherigen 26 erreichst du 100 und gewinnst die Partie.',
          ),
        },
        {
          say: t(
            'Winning adds 100, doubled to 200 because Mia scored zero. Each hand won adds 20. Your final score is 100 + 200 + 3 × 20 = 360.',
            'Für den Sieg gibt es 100 extra, bei Mias null Punkten sogar 200. Jede gewonnene Runde bringt noch 20. Dein Endstand ist 100 + 200 + 3 × 20 = 360.',
          ),
        },
        {
          say: t(
            'If only two hidden cards remain after a discard and nobody knocked, neither player scores. The same dealer deals again.',
            'Bleiben nach dem Abwurf nur zwei verdeckte Karten und niemand hat geklopft, gibt es keine Punkte. Dieselbe Person gibt noch einmal.',
          ),
        },
      ],
    },
    {
      title: t('Variants', 'Varianten'),
      ask: askVariants(),
      steps: [
        {
          say: t(
            'In Oklahoma the first open card sets the knock limit. A 6 of Spades would mean at most 6 deadwood and double points because it’s a spade. The goal is 150.',
            'Bei Oklahoma bestimmt die erste offene Karte die Grenze fürs Klopfen. Bei Pik-6 wären das 6 Restpunkte und wegen Pik doppelte Rundenpunkte. Ziel sind 150.',
          ),
        },
        {
          say: t(
            'With three players the dealer sits out. Whoever loses a hand deals next. With four, partners sit opposite and play two hands at once against the other team.',
            'Zu dritt setzt aus, wer gibt. Wer die Runde verliert, gibt als Nächstes. Zu viert sitzt ihr als Team gegenüber und spielt gleichzeitig gegen je eine Person des anderen Teams.',
          ),
        },
        {
          say: t(
            'If both partners win, add their scores. If each team wins once, the higher score earns the difference. Switch opponents each round and play to 125.',
            'Gewinnt ihr beide, zählt ihr eure Punkte zusammen. Gewinnt jedes Team einmal, bekommt das bessere die Differenz. Ihr wechselt jede Runde das Gegenüber und spielt bis 125.',
          ),
        },
      ],
    },
  ])
