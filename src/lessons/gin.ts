import { cardsOf, range } from '#/games/cards'
import { dealHand, gin, PLAIN_GIN, type GinAction, type GinState } from '#/games/gin'
import { ginForAll, type GinTeamsState } from '#/games/gin-teams'
import { spoken, t } from '#/lib/language'

import { deal, without } from './cards'
import { FOUR, tableFor, teach, THREE, type Lesson } from './lesson'

/** A new hand: the cards of each seat, the open card and the cards that come next. */
function table(hands: string[], open: string, next: string) {
  const [cards, pile, first] = [hands.map(deal), deal(open), deal(next)]
  return {
    cards,
    pile,
    stock: [...first, ...without(cardsOf(range(1, 13)), ...cards, pile, first)],
  }
}
/** A hand for two: yours first, then Mia's. */
const hand = (mine: string, theirs: string, open: string, next: string) =>
  table([mine, theirs], open, next)
/** One of the two hands that teams play at the same time. */
const beside = (
  at: [number, number],
  dealer: number,
  hands: [string, string],
  open: string,
): GinTeamsState['tables'][number] => ({
  at,
  hand: { ...dealHand(1, dealer), ...table(hands, open, '') },
})
const OPEN = spoken(() => t('[aria-label^="Open card"]', '[aria-label^="Offene Karte"]'))
/** The words about the other hand of the teams. */
const BESIDE = '[data-across] > span:last-child'
const HIDDEN = spoken(() => t('[aria-label^="Hidden cards"]', '[aria-label^="Verdeckte Karten"]'))
export const lesson = (): Lesson => {
  const base = forUpToThree()
  return { ...base, chapters: [...base.chapters, ...forTeams().chapters] }
}

const forUpToThree = () =>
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
      title: 'Oklahoma',
      topic: 'oklahoma',
      scene: tableFor(2),
      start: () => ({
        ...gin.create(1, 2, { ...PLAIN_GIN, mode: 'oklahoma' }),
        dealer: 1,
        turn: 0,
        limit: 6,
        double: true,
        ...hand(
          'H4 H5 H6 C9 D9 S9 C2 S3 D4 S12',
          'D10 D11 D12 C8 D8 S8 H7 D5 S4 C3',
          'S6',
          'D1 D2',
        ),
      }),
      steps: [
        {
          say: t(
            'In Oklahoma the first open card decides how much deadwood you may knock with. Here it’s the 6 of Spades, so the limit is 6 instead of the usual 10.',
            'Bei Oklahoma bestimmt die erste offene Karte, mit wie vielen Restpunkten ihr klopfen dürft. Hier ist es die Pik-6, also höchstens 6 statt wie sonst 10.',
          ),
          look: [OPEN()],
        },
        {
          say: t(
            'That card is a spade, so this hand counts double. Your opponent Mia dealt, so you choose first. The 6 fits none of your cards. Tap Leave it.',
            'Weil sie Pik ist, zählt die Runde doppelt. Deine Gegnerin Mia hat gegeben, also wählst du zuerst. Die 6 passt nicht zu dir. Tippe auf „Liegen lassen“.',
          ),
          do: { type: 'refuse' },
        },
        {
          say: t(
            'Mia didn’t want the 6 of Spades either. Its limit and the double points still hold until this hand is over.',
            'Auch Mia wollte die Pik-6 nicht. Ihre Grenze und die doppelten Punkte gelten trotzdem bis zum Ende der Runde.',
          ),
          auto: [{ type: 'refuse' }],
        },
        {
          say: t(
            'You both passed, so draw from the hidden pile. Your loose cards still count 2 + 3 + 4 + 10 = 19, far too much for a limit of 6.',
            'Ihr habt beide abgelehnt, also zieh vom verdeckten Stapel. Deine losen Karten zählen noch 2 + 3 + 4 + 10 = 19, viel zu viel für die Grenze 6.',
          ),
          do: { type: 'draw' },
          look: [HIDDEN()],
        },
        {
          say: t(
            'The Ace of Diamonds only counts 1. Discard the Queen of Spades to get down to 10. Normally that’s enough to knock, but here it’s 4 too many.',
            'Das Karo-Ass zählt nur 1. Wirf die Pik-Dame ab, dann bleiben 10 Restpunkte. Sonst würde das zum Klopfen reichen, hier sind es 4 zu viel.',
          ),
          do: { type: 'discard', cardId: 'spades-12' },
        },
        {
          say: t(
            ['Mia drew a hidden card.', 'Then Mia discarded the 7 of Hearts.'],
            ['Mia hat verdeckt gezogen.', 'Danach hat Mia die Herz-7 abgeworfen.'],
          ),
          auto: [{ type: 'draw' }, { type: 'discard', cardId: 'hearts-7' }],
        },
        {
          say: t(
            'Take the 7 of Hearts. It makes your heart run longer, so you can throw away one more loose card.',
            'Nimm die Herz-7. Sie verlängert deine Herz-Folge, und dafür kannst du noch eine lose Karte abwerfen.',
          ),
          do: { type: 'take' },
          look: [OPEN()],
        },
        {
          say: t(
            'Without the 4 of Diamonds you keep 1 + 2 + 3 = 6, exactly the limit. Select the 4 of Diamonds and knock with 6.',
            'Ohne die Karo-4 bleiben 1 + 2 + 3 = 6 Restpunkte, genau die Grenze. Wähle die Karo-4 und klopfe mit 6.',
          ),
          do: { type: 'knock', cardId: 'diamonds-4' },
        },
        {
          say: t(
            'Mia’s loose cards count 2 + 3 + 4 + 5 = 14. The difference is 14 − 6 = 8, and the spade doubles it. You score 16 points.',
            'Mias lose Karten zählen 2 + 3 + 4 + 5 = 14. Der Unterschied ist 14 − 6 = 8, und das Pik verdoppelt ihn. Du bekommst 16 Punkte.',
          ),
        },
        {
          say: t(
            'Each hand gets a new limit. An Ace only allows 1, a Jack, Queen or King allows 10. With double points in play, you go to 150 instead of 100.',
            'Jede Runde bekommt eine neue Grenze. Ein Ass erlaubt nur 1, Bildkarten erlauben 10. Weil manche Runden doppelt zählen, spielt ihr bis 150 statt bis 100.',
          ),
        },
      ],
    },
    {
      title: t('Three players', 'Zu dritt'),
      topic: 'group',
      names: THREE,
      scene: tableFor(3),
      start: () => ({
        ...gin.create(1, 3, PLAIN_GIN),
        dealer: 0,
        pair: [1, 2],
        turn: 1,
        ...table(
          ['', 'H4 H5 H6 C13 D13 S13 S9 C7 D4 C1', 'D7 D8 S2 S3 S4 C11 H11 S11 C3 H13'],
          'D9',
          '',
        ),
      }),
      steps: [
        {
          say: t(
            'With three, two play and the dealer sits out. The draw made you the first dealer, so you watch the other two players, Mia and Ben.',
            'Zu dritt spielen immer zwei, und wer gibt, setzt aus. Das Los fiel auf dich. Darum schaust du erst deiner Mitspielerin Mia und deinem Mitspieler Ben zu.',
          ),
        },
        {
          say: t(
            [
              'Mia left the open 9 of Diamonds.',
              'Ben took it to go with the 7 and 8.',
              'Then Ben knocked right away.',
            ],
            [
              'Mia hat die offene Karo-9 liegen lassen.',
              'Ben hat sie genommen.',
              'Danach hat Ben sofort geklopft. Die Karo-9 passt zu Bens 7 und 8.',
            ],
          ),
          auto: [{ type: 'refuse' }, { type: 'take' }, { type: 'knock', cardId: 'hearts-13' }],
        },
        {
          say: t(
            'Ben scores 21 − 3 = 18 points. Everyone collects their own. Mia lost this hand and therefore deals the next one. Tap Next hand.',
            'Ben bekommt 21 − 3 = 18 Punkte. Alle sammeln für sich. Mia hat verloren und gibt deshalb als Nächstes. Tippe auf „Nächste Runde“.',
          ),
          do: { type: 'next' },
        },
        {
          say: t(
            [
              'Mia was ready too.',
              'So was Ben. Mia has dealt and sits out now. The winner stays in, so you play against Ben.',
            ],
            [
              'Auch Mia war bereit.',
              'Ben ebenso. Mia hat gegeben und setzt jetzt aus. Wer gewinnt, bleibt dabei, also spielst du gegen Ben.',
            ],
          ),
          auto: [{ type: 'next' }, { type: 'next' }],
          stack: (state) => ({
            ...state,
            ...table(
              ['H6 H7 C3 D3 S3 C10 C11 S1 D4 D13', '', 'D9 D10 D11 D7 C7 S9 C5 D2 H1 S13'],
              'H8',
              'H2 C12',
            ),
          }),
        },
        {
          say: t(
            'Ben had first choice and left the 8 of Hearts. Now you may have it.',
            'Ben durfte zuerst wählen und hat die Herz-8 liegen lassen. Jetzt kannst du sie haben.',
          ),
          auto: [{ type: 'refuse' }],
        },
        {
          say: t(
            'Take the 8 of Hearts. It turns your 6 and 7 into a run, and those two stop counting as 13 deadwood.',
            'Nimm die Herz-8. Sie macht aus deiner 6 und 7 eine Folge. Damit zählen die beiden nicht mehr als 13 Restpunkte.',
          ),
          do: { type: 'take' },
          look: [OPEN()],
        },
        {
          say: t(
            'Discard the King of Diamonds, which fits nothing and counts 10. Keep the 10 and Jack of Clubs, because a 9 or Queen would complete them.',
            'Wirf den Karo-König ab, denn er passt zu nichts und zählt 10. Kreuz-10 und -Bube behältst du. Eine Kreuz-9 oder -Dame macht daraus eine Folge.',
          ),
          do: { type: 'discard', cardId: 'diamonds-13' },
        },
        {
          say: t(
            ['Ben drew a hidden card.', 'Then Ben discarded the King of Spades.'],
            ['Ben hat verdeckt gezogen.', 'Danach hat Ben den Pik-König abgeworfen.'],
          ),
          auto: [{ type: 'draw' }, { type: 'discard', cardId: 'spades-13' }],
        },
        {
          say: t(
            'The King of Spades doesn’t help you. Draw from the hidden pile and hope for the 9 or Queen of Clubs.',
            'Der Pik-König hilft dir nicht. Zieh vom verdeckten Stapel und hoffe auf die Kreuz-9 oder die Kreuz-Dame.',
          ),
          do: { type: 'draw' },
          look: [HIDDEN()],
        },
        {
          say: t(
            'The Queen of Clubs! That’s your third meld. Select the 4 of Diamonds and knock. Only your ace is left, and it counts 1.',
            'Die Kreuz-Dame! Das ist deine dritte Kombination. Wähle die Karo-4 und klopfe. Dann bleibt nur dein Ass übrig, und das zählt 1.',
          ),
          do: { type: 'knock', cardId: 'diamonds-4' },
        },
        {
          say: t(
            'Ben’s loose cards count 33, so you score 33 − 1 = 32 points. That puts you ahead of Ben with 18 and Mia with 0.',
            'Bens lose Karten zählen 33. Du bekommst also 33 − 1 = 32 Punkte und liegst damit vor Ben mit 18 und Mia mit 0.',
          ),
        },
        {
          say: t(
            'Ben lost, so Ben deals next and sits out. You stay in and play against Mia. The first of you three to reach 100 points wins.',
            'Ben hat verloren, gibt also als Nächstes und setzt aus. Du bleibst dabei und spielst gegen Mia. Wer von euch dreien zuerst 100 Punkte hat, gewinnt.',
          ),
        },
      ],
    },
  ])

const forTeams = () =>
  teach<GinState | GinTeamsState, GinAction>('gin', [
    {
      title: t('Four players', 'Zu viert'),
      topic: 'group',
      names: FOUR,
      scene: tableFor(4),
      start: () => ({
        ...ginForAll.create(1, 4, PLAIN_GIN),
        // Mia and Kim deal first.
        first: 1,
        tables: [
          beside(
            [0, 1],
            1,
            ['D5 D6 D7 C11 H11 S11 H1 C3 S4 S13', 'H7 H8 H9 S9 C10 C12 D12 C6 S2 D1'],
            'D8',
          ),
          beside(
            [2, 3],
            1,
            ['D2 D3 D4 C4 C5 C6 S10 D9 H3 C2', 'S3 S4 C8 D8 H8 H10 H11 H12 H2 C12'],
            'S5',
          ),
        ],
      }),
      steps: [
        {
          say: t(
            'With four you play in teams. Your partner Ben sits opposite you. You play against Mia while Ben plays against Kim. This line shows how their hand is going.',
            'Zu viert spielt ihr in Teams. Dein Partner Ben sitzt dir gegenüber. Du spielst gegen Mia, Ben gleichzeitig gegen Kim. Diese Zeile zeigt, wie es dort steht.',
          ),
          look: [BESIDE],
        },
        {
          say: t(
            'The other team dealt, so you begin. Take the open 8 of Diamonds. It fits right after your 7.',
            'Das andere Team hat gegeben, also beginnst du. Nimm die offene Karo-8. Sie passt direkt hinter deine 7.',
          ),
          do: { type: 'take' },
          look: [OPEN()],
        },
        {
          say: t(
            'Without the King of Spades you keep 1 + 3 + 4 = 8 deadwood. Select it and knock. This early, Mia probably still has a lot left.',
            'Ohne den Pik-König bleiben dir 1 + 3 + 4 = 8 Restpunkte. Wähle ihn und klopfe. So früh hat Mia wahrscheinlich noch viel übrig.',
          ),
          do: { type: 'knock', cardId: 'spades-13' },
        },
        {
          say: t(
            [
              'You get 48 − 8 = 40 points. Ben was still playing and left the 5 of Spades.',
              'Kim took it.',
              'Then Kim knocked and got 22 points against Ben.',
            ],
            [
              'Du bekommst 48 − 8 = 40 Punkte. Ben spielte noch und hat die Pik-5 liegen lassen.',
              'Kim hat sie genommen.',
              'Dann hat Kim geklopft und 22 Punkte gegen Ben geholt.',
            ],
          ),
          auto: [{ type: 'refuse' }, { type: 'take' }, { type: 'knock', cardId: 'clubs-12' }],
          look: [BESIDE],
        },
        {
          say: t(
            'Each team won one hand, so only the better team scores, and only the difference. That’s 40 − 22 = 18 for you and Ben. Tap Next hand against Kim.',
            'Jedes Team hat einmal gewonnen. Dann bekommt nur das bessere die Differenz, also ihr 40 − 22 = 18 Punkte. Tippe auf „Nächste Runde gegen Kim“.',
          ),
          do: { type: 'next' },
        },
        {
          say: t(
            [
              'Mia was ready.',
              'Ben too.',
              'And Kim, so you all have new cards. Opponents switch every round, so now you play Kim and Ben plays Mia.',
            ],
            [
              'Mia war bereit.',
              'Ben auch.',
              'Kim ebenso, also habt ihr neue Karten. Die Paarungen wechseln jede Runde. Jetzt spielst du gegen Kim und Ben gegen Mia.',
            ],
          ),
          auto: [{ type: 'next' }, { type: 'next' }, { type: 'next' }],
          stack: (state) => ({
            ...state,
            tables: [
              beside(
                [0, 3],
                0,
                ['S11 S12 H3 H4 H5 H6 C9 D9 H9 D6', 'D8 H8 C11 C12 D10 D11 S13 C6 D4 C2'],
                'S8',
              ),
              beside(
                [2, 1],
                0,
                ['H7 H8 C1 C2 C3 D12 H12 S12 D4 S13', 'S5 S6 S7 C10 D10 D8 C6 D5 D3 S2'],
                'H9',
              ),
            ],
          }),
        },
        {
          say: t(
            [
              'The teams take turns dealing. This time it was yours, so Kim began and took the 8 of Spades.',
              'Then Kim discarded the King of Spades.',
            ],
            [
              'Die Teams geben abwechselnd. Diesmal war es eures, also hat Kim begonnen und die Pik-8 genommen.',
              'Danach hat Kim den Pik-König abgeworfen.',
            ],
          ),
          auto: [{ type: 'take' }, { type: 'discard', cardId: 'spades-13' }],
        },
        {
          say: t(
            'Take the King of Spades. With your Jack and Queen of Spades it makes your third meld.',
            'Nimm den Pik-König. Mit deinem Pik-Buben und deiner Pik-Dame ergibt er deine dritte Kombination.',
          ),
          do: { type: 'take' },
          look: [OPEN()],
          // Now it is the turn of the other hand, which ends before yours.
          stack: (state) =>
            'teams' in state ? { ...state, tables: state.tables.toReversed() } : state,
        },
        {
          say: t(
            [
              'Meanwhile, Mia left the 9 of Hearts at the other hand.',
              'Ben took it.',
              'Then Ben knocked and got 40 points. Your own hand still goes on.',
            ],
            [
              'Nebenan hat Mia inzwischen die Herz-9 liegen lassen.',
              'Ben hat sie genommen.',
              'Dann hat Ben geklopft und 40 Punkte geholt. Deine eigene Runde läuft noch.',
            ],
          ),
          auto: [{ type: 'refuse' }, { type: 'take' }, { type: 'knock', cardId: 'spades-13' }],
          look: [BESIDE],
        },
        {
          say: t(
            'Only the 6 of Diamonds is left over. Select it and tap Gin! Ben has already won, so your points will be added on top.',
            'Nur die Karo-6 ist noch übrig. Wähle sie und tippe auf „Gin!“ Ben hat schon gewonnen, also kommen deine Punkte noch dazu.',
          ),
          do: { type: 'knock', cardId: 'diamonds-6' },
        },
        {
          say: t(
            'Kim’s loose cards count 52, and gin adds 20. That’s 72 for you. Both of you won, so your points add up to 40 + 72 = 112.',
            'Kims lose Karten zählen 52, und für Gin gibt es 20 dazu. Das sind 72 für dich. Ihr habt beide gewonnen, also zählt alles zusammen: 40 + 72 = 112.',
          ),
        },
        {
          say: t(
            'With the 18 from before, your team has 130. The first team to reach 125 points wins, so you and Ben have won the match!',
            'Mit den 18 von vorhin hat euer Team 130 Punkte. Im Team spielt ihr bis 125, also habt ihr die Partie gewonnen, du und Ben!',
          ),
        },
      ],
    },
  ])
