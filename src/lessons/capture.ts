import { type CaptureAction, type CaptureState } from '#/games/capture'
import { cardsOf, joker, range } from '#/games/cards'
import { t } from '#/lib/language'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const row = deal('S9 H6 D8 C7')
const enemies = deal('S13 H10 C11 D12 S1 S11 D1 C1 H13 H12 S12 D11 C12 H1 C13 D13 H11 H5')
const onTop =
  (line: string) =>
  (state: CaptureState): CaptureState => {
    const top = deal(line)
    return { ...state, deck: [...top, ...without(state.deck, top)] }
  }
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
              'You play alone with 52 cards and two Jokers. The cards form two piles, yours and the wild.',
              'Du spielst allein mit 52 Karten und zwei Jokern. Es gibt zwei Stapel, deinen eigenen und die Wildnis.',
            ),
          },
          {
            say: t(
              'You start with every 2, 3 and 4 and both Jokers. That’s 14 cards in your pile.',
              'Dir gehören alle Zweien, Dreien und Vieren und beide Joker. Das sind 14 Karten in deinem Stapel.',
            ),
            lit: [0],
          },
          {
            say: t(
              'The wild normally has 24 beasts from 5 to 10 and 16 nobles. Capture all four aces and every Jack, Queen and King, then clear any remaining beasts.',
              'Normalerweise gibt es 24 Wesen von 5 bis 10 und 16 Adlige. Fange alle Asse, Buben, Damen und Könige und räume auch die übrigen Wesen aus dem Weg.',
            ),
            lit: [1, 2],
          },
          {
            say: t(
              'For practice we’ll use just six beasts and all 16 nobles. Each pile is shuffled separately. Turn up four from the wild and draw four of your own.',
              'Zum Üben nehmen wir nur sechs Wesen und alle 16 Adligen. Beide Stapel werden getrennt gemischt. Vier Karten der Wildnis liegen offen, vier eigene ziehst du auf die Hand.',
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
        v: 1,
        // The first shuffle brings back the 6 of Hearts.
        rng: 18,
        discard: [],
        lost: [],
        step: 'act',
        round: 1,
        phase: 'playing',
        row,
        hand: deal('H4 H3 C2 S4'),
        enemies,
        deck: deal('S3 S2 J D4 D2 C3 H2 D3 C4 K'),
      }),
      steps: [
        {
          say: t(
            'Four of the 22 wild cards are in the row, leaving 18 in the pile. Your first hand is already full, so you start by choosing what to catch.',
            'Vier der 22 Karten der Wildnis liegen in der Reihe, also bleiben 18 im Stapel. Deine Hand ist schon voll. Du suchst dir zuerst ein Ziel aus.',
          ),
          look: [
            `[aria-label="${t('Enemies', 'Gegner')}"]`,
            '[data-pile=""]',
            ...ids('H4 H3 C2 S4').map((id) => `[data-card="${id}"]`),
          ],
        },
        {
          say: t(
            'You can catch any card in the row. Match its suit and reach at least its value. Hearts and diamonds are different suits even though both are red.',
            'Du kannst jede Karte der Reihe fangen. Du brauchst dieselbe Farbe und mindestens denselben Wert. Herz und Karo sind verschiedene Farben, obwohl beide rot sind.',
          ),
        },
        {
          say: t(
            'Tap the 6 of Hearts, then your 4 and 3 of Hearts. That’s 7, enough to catch the 6. Tap Capture.',
            'Tippe auf die Herz-6 und dann auf deine Herz-4 und Herz-3. Das ergibt 7 und reicht für die 6. Tippe auf „Fangen“.',
          ),
          do: capture('H6', 'H4 H3'),
        },
        {
          say: t(
            'The 6 and both cards you spent went to your discard pile. When you need a new deck, those cards come back together, so the 6 will help you.',
            'Die 6 und deine beiden Karten liegen jetzt auf deiner Ablage. Wenn du einen neuen Stapel brauchst, kommen alle drei zurück. Dann hilft dir die 6.',
          ),
        },
        {
          say: t(
            'Each action ends a round. The row closes up and a new card joins at the back if any are left. That’s how the King got here.',
            'Nach jeder Aktion endet die Runde. Die Reihe rückt auf und hinten kommt eine Karte nach, solange noch welche da sind. So kam der König ins Spiel.',
          ),
        },
        {
          say: t(
            'From now on you may discard any cards before drawing back to four. Discard the 2 of Clubs. Keeping only the 4 of Spades leaves room for three.',
            'Ab jetzt darfst du vor dem Nachziehen beliebig viele Karten abwerfen. Wirf die Kreuz-2 ab. Nur die Pik-4 bleibt, also ziehst du drei Karten bis auf vier nach.',
          ),
          do: draw('C2'),
        },
        {
          say: t(
            'The new 3 and 2 of Spades go with your 4. Capture the 9 of Spades with 4 + 3 + 2 = 9.',
            'Pik-3 und Pik-2 passen zu deiner 4. Fange die Pik-9 mit 4 + 3 + 2 = 9.',
          ),
          do: capture('S9', 'S4 S3 S2'),
        },
        {
          say: t(
            'The counter still shows zero because neither the 6 nor the 9 was a noble. Jacks count 11, Queens 12, Kings 13 and aces 14.',
            'Der Zähler steht noch auf null, denn weder die 6 noch die 9 war adlig. Buben zählen 11, Damen 12, Könige 13 und Asse 14.',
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
            'The Joker copies your highest diamond, the 4. Use the 4 and Joker together to catch the 8 of Diamonds with 4 + 4 = 8.',
            'Der Joker kopiert dein höchstes Karo, die 4. Fange die Karo-8 mit deiner 4 und dem Joker, also 4 + 4 = 8.',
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
        {
          say: t(
            'Keep the 2 and 3 and draw two to get back to four.',
            'Behalte die 2 und die 3 und zieh zwei Karten. Dann hast du wieder vier.',
          ),
          do: draw(),
        },
        {
          say: t(
            'You have only 3 in clubs against 7, no spades and just 2 in hearts. You must still act. You can yield to the front card, on the left.',
            'Du hast nur 3 in Kreuz gegen 7, kein Pik und nur 2 in Herz. Du musst trotzdem handeln. Du kannst die vorderste Karte ganz links ziehen lassen.',
          ),
        },
        {
          say: t(
            'Give the 2 of Diamonds to the 7 of Clubs. When you yield, suits don’t matter. Both cards leave the game for good.',
            'Gib der Kreuz-7 die Karo-2. Beim Ziehenlassen ist die Farbe egal. Beide Karten sind für immer aus dem Spiel.',
          ),
          do: { type: 'yield', cardId: 'diamonds-2' },
        },
        {
          say: t(
            'The King moved to the front. Keep your three cards and draw one.',
            'Der König ist nach vorn gerückt. Behalte deine drei Karten und zieh eine.',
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
            'You can spend two cards to drive any enemy away. Neither can be a noble. Choose the King, the 2 of Hearts and the 3 of Diamonds, then tap Lose both.',
            'Mit zwei Karten kannst du jeden Gegner vertreiben. Adlige darfst du nie opfern. Wähle den König, die Herz-2 und die Karo-3 und tippe auf „Beide opfern“.',
          ),
          do: { type: 'sacrifice', enemyId: 'spades-13', cardIds: ids('H2 D3') },
        },
        {
          say: t(
            'The King went under the wild pile, so he will return. Your two cards are lost. You kept both clubs for the Jack.',
            'Der König liegt jetzt unter dem Stapel der Wildnis und kommt wieder. Deine zwei Karten sind verloren. Beide Kreuzkarten hast du für den Buben behalten.',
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
          stack: onTop('H4 S9 D8 D4 S3 S2 H3 J S4 C2'),
        },
        {
          say: t(
            'The 6 you caught is back! Your Joker copies the 4 of Clubs. Catch the Jack of Clubs with 3 + 4 + 4 = 11.',
            'Die gefangene Herz-6 ist zurück! Dein Joker kopiert die Kreuz-4. Fange den Kreuz-Buben mit 3 + 4 + 4 = 11.',
          ),
          do: capture('C11', 'C3 C4 K'),
        },
        {
          say: t(
            'The Jack is your first noble, so the counter went up to 1. Keep the 6 and draw three cards.',
            'Der Bube ist dein erster Adliger, also steigt der Zähler auf 1. Behalte die 6 und zieh drei Karten.',
          ),
          do: draw(),
        },
        {
          say: t(
            'Use the 6 you caught earlier with your 4 of Hearts. Together they catch the 10 of Hearts at the front.',
            'Nimm die gefangene 6 und deine Herz-4. Zusammen fangen sie die Herz-10 ganz vorn.',
          ),
          do: capture('H10', 'H6 H4'),
        },
      ],
    },
    {
      title: t('Hunting nobles', 'Adlige fangen'),
      steps: [
        {
          say: t(
            'Watch how your earlier catches help. I’ll refill to four before each catch. First the 8 and 4 of Diamonds take the Queen for 12.',
            'Achte auf deine früheren Fänge. Ich fülle die Hand vor jedem Fang auf vier auf. Zuerst fangen Karo-8 und Karo-4 die Dame mit 12.',
          ),
          auto: [draw(), capture('D12', 'D8 D4')],
        },
        {
          say: t(
            'Watch the spades. The 9, 3 and 2 make 14, enough for the ace. That will bring your noble count to three.',
            'Achte auf Pik. Die 9, die 3 und die 2 ergeben 14, genug für das Ass. Damit steigt der Zähler auf drei Adlige.',
          ),
          auto: [draw(), capture('S1', 'S9 S3 S2')],
        },
        {
          say: t(
            'Discard the 3 of Hearts. You need four cards and only three are left to draw, so the discards will be shuffled again.',
            'Wirf die Herz-3 ab. Du brauchst vier Karten und im Stapel liegen nur drei. Darum wird die Ablage wieder gemischt.',
          ),
          do: draw('H3'),
          stack: onTop('C4 C11 D12 H10 H3 H6 K S9 S3 D8 D4 S2 H4'),
        },
        {
          say: t(
            'The ace is back already! Spend it on the Jack of Spades. Its 14 beats 11, and the ace still counts as yours in the discard pile.',
            'Schon ist das Ass zurück! Fang damit den Pik-Buben. Die 14 des Asses reichen gegen 11. Auch auf der Ablage zählt das Ass weiter für dich.',
          ),
          do: capture('S11', 'S1'),
        },
        {
          say: t(
            'Watch the Joker. I’ll trade the 4 and 2 for fresh cards and keep the Joker. It will copy a Queen, so two lots of 12 can catch an ace.',
            'Achte auf den Joker. Ich werfe die 4 und die 2 ab und behalte den Joker. Er kopiert gleich eine Dame. Zweimal 12 reicht für ein Ass.',
          ),
          auto: [draw('S4 C2'), capture('D1', 'D12 J')],
        },
        {
          say: t(
            'I’ll take the ace of Clubs with 11 + 4, then the King of Hearts with 10 + 3. Watch the counter rise once for each catch.',
            'Ich fange das Kreuz-Ass mit 11 + 4, dann den Herz-König mit 10 + 3. Achte darauf, wie der Zähler bei jedem Fang um eins steigt.',
          ),
          auto: [draw(), capture('C1', 'C4 C11'), draw(), capture('H13', 'H10 H3')],
        },
        {
          say: t(
            'Watch the two Queens. The Joker copies the 6 of Hearts for 6 + 6 = 12. Then the 9 and 3 of Spades also make 12.',
            'Achte auf die beiden Damen. Der Joker kopiert die Herz-6 für 6 + 6 = 12. Dann ergeben Pik-9 und Pik-3 ebenfalls 12.',
          ),
          auto: [draw(), capture('H12', 'H6 K'), draw(), capture('S12', 'S9 S3')],
        },
        {
          say: t(
            'Watch the 8 and 4 of Diamonds catch the Jack. They add up to 12, one more than you need. That makes ten nobles.',
            'Achte darauf, wie Karo-8 und Karo-4 den Buben fangen. Das ergibt 12, einen Punkt mehr als nötig. Damit hast du zehn Adlige.',
          ),
          auto: [draw(), capture('D11', 'D8 D4')],
        },
        {
          say: t(
            'The last card in your pile isn’t enough to refill your hand. Discard both cards and draw four, including three from the shuffled discards.',
            'Im Stapel liegt nur noch eine Karte. Wirf beide Handkarten ab und zieh vier. Drei davon kommen aus der frisch gemischten Ablage.',
          ),
          do: draw('S2 H4'),
          stack: onTop('H13 H3 C1 D1 H10 H6 S1 H12'),
        },
        {
          say: t(
            'The Jack you caught is worth 11. Add the 3 of Clubs to beat the Queen’s 12.',
            'Der gefangene Bube zählt 11. Nimm die Kreuz-3 dazu, dann übertriffst du die 12 der Dame.',
          ),
          do: capture('C12', 'C3 C11'),
        },
        {
          say: t(
            'Watch the King of Hearts catch the ace with help from the 3. Then the ace of Clubs can beat the King of Clubs on its own, 14 against 13.',
            'Achte auf den Herz-König. Mit der 3 fängt er das Ass. Dann schafft das Kreuz-Ass den Kreuz-König allein, mit 14 gegen 13.',
          ),
          auto: [draw(), capture('H1', 'H13 H3'), draw(), capture('C13', 'C1')],
        },
        {
          say: t(
            'The wild pile is empty, so gaps will stay open. Watch the ace take the King of Diamonds, then the 10 and 6 of Hearts take the Jack.',
            'Der Stapel der Wildnis ist leer. Jetzt bleiben Lücken in der Reihe. Gleich fängt das Ass den Karo-König, dann fangen Herz-10 und Herz-6 den Buben.',
          ),
          auto: [draw(), capture('D13', 'D1'), draw(), capture('H11', 'H10 H6')],
        },
      ],
    },
    {
      title: t('The last noble', 'Der letzte Adlige'),
      steps: [
        {
          say: t(
            'The King of Spades you drove away is back. You need 13 and your Jack is only worth 11. Keep both cards and draw two.',
            'Der vertriebene Pik-König ist zurück. Du brauchst 13 und dein Bube zählt nur 11. Behalte beide Karten und zieh zwei.',
          ),
          do: draw(),
        },
        {
          say: t(
            'The ace of Spades alone is worth 14. Use it to catch the last noble.',
            'Das Pik-Ass zählt allein schon 14. Fange damit den letzten Adligen.',
          ),
          do: capture('S13', 'S1'),
        },
        {
          say: t(
            'All 16 nobles are yours. To win you still need to clear the row. Draw one before your last action.',
            'Alle 16 Adligen gehören dir. Zum Sieg musst du noch die Reihe leeren. Zieh vor deiner letzten Aktion eine Karte.',
          ),
          do: draw(),
        },
        {
          say: t(
            'Use your Queen of Hearts to catch the 5. Even when you spend a noble, it stays on your side.',
            'Fange die 5 mit deiner Herz-Dame. Auch wenn du mit einem Adligen etwas fängst, bleibt er auf deiner Seite.',
          ),
          do: capture('H5', 'H12'),
        },
        {
          say: t(
            'The wild is empty and you kept all 16 nobles. You win! Losing even one noble for good or running out of cards in hand, deck and discard would end the hunt in defeat.',
            'Die Wildnis ist leer und alle 16 Adligen gehören dir. Du gewinnst! Verlierst du einen Adligen endgültig oder sind Hand, Stapel und Ablage alle leer, ist die Jagd verloren.',
          ),
        },
      ],
    },
  ])
