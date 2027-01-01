import { cardsOf, range } from '#/games/cards'
import { cuttle, type CuttleAction, type CuttleState } from '#/games/cuttle'
import { t } from '#/lib/language'

import { deal, without } from './cards'
import { askVariants, teach } from './lesson'

const lets = { type: 'counter', cardId: null } as const
const on = (id: string) => `[data-card="${id}"]`

const deck = cardsOf(range(1, 13))
const mine = deal('S10 D9 C1 D2 C3 H3')
const mia = deal('C9 H10 S8 C4 H5')
const next = deal('S13 D5 C12 S7 D4 D8 S4 H12 D12 H2 H8 H9 D10 D6 D11 C2 H13 C7')

export const lesson = () =>
  teach<CuttleState, CuttleAction>('cuttle', [
    {
      title: t('First points', 'Erste Punkte'),
      kit: {
        groups: [
          { name: t('Points and spells', 'Punkte und Zauber'), cards: cardsOf(range(1, 10)) },
          { name: t('Royals', 'Adlige'), cards: cardsOf([11, 12, 13]) },
        ],
        steps: [
          {
            say: t(
              'You play against your opponent Mia with 52 cards and no Jokers. Be the first to put 21 points on the table to win.',
              'Du und deine Gegnerin Mia spielt mit 52 Karten ohne Joker. Wer zuerst 21 Punkte vor sich liegen hat, gewinnt.',
            ),
          },
          {
            say: t(
              'Aces count 1 point, cards from 2 to 10 count their number. Some can also be spells, cards you use once for their effect instead of points.',
              'Asse zählen 1 Punkt, die Karten von 2 bis 10 zählen ihre Zahl. Manche kannst du stattdessen als Zauber spielen. Sie wirken einmal und bringen keine Punkte.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Jacks, Queens and Kings bring no points. They stay on the table and help you.',
              'Bube, Dame und König bringen keine Punkte. Sie bleiben auf dem Tisch und helfen dir.',
            ),
            lit: [1],
          },
          {
            say: t(
              'All 52 cards are shuffled. The starting player gets five cards and the other gets six. The remaining 41 form the draw pile.',
              'Alle 52 Karten werden gemischt. Wer anfängt, bekommt fünf Karten, die andere Seite sechs. Die übrigen 41 bilden den Nachziehstapel.',
            ),
          },
        ],
      },
      start: () => ({
        ...cuttle.create(1, 2, { jokers: false }),
        turn: 1,
        players: [mine, mia].map((hand) => ({ hand, points: [], royals: [] })),
        deck: [...next, ...without(deck, mine, mia, next)],
      }),
      steps: [
        {
          say: t(
            'Mia has the five-card starting hand in this lesson, so Mia goes first. You have six cards. You take turns, one move each.',
            'Mia hat hier die Starthand mit fünf Karten und beginnt. Du hast sechs Karten. Ihr wechselt euch nach jedem Zug ab.',
          ),
          look: ['[data-pile=""]'],
        },
        {
          say: t(
            'Mia played a 9 for points, so the score is now 9 to 0. Only cards played for points count towards the goal.',
            'Mia hat eine 9 für Punkte gespielt und steht jetzt bei 9. Nur Karten, die ihr für Punkte auslegt, zählen zum Ziel.',
          ),
          auto: [{ type: 'points', cardId: 'clubs-9' }],
        },
        {
          say: t(
            'Now it’s your turn. Play your 10 of Spades for 10 points to take the lead.',
            'Jetzt bist du dran. Spiel die Pik-10 für 10 Punkte, damit du in Führung gehst.',
          ),
          do: { type: 'points', cardId: 'spades-10' },
        },
        {
          say: t(
            'You lead 10 to 9. Mia drew a card instead of playing one. That uses the whole turn too, so the scores stay the same.',
            'Du führst mit 10 zu 9. Mia hat eine Karte gezogen, statt eine zu spielen. Auch das ist ein ganzer Zug. Die Punkte bleiben gleich.',
          ),
          auto: [{ type: 'draw' }],
        },
        {
          say: t(
            'You can use a higher card to sink an opposing point card. This is called scuttling. Both cards go to the scrap pile and score nothing.',
            'Mit einer höheren Karte kannst du eine gegnerische Punktekarte versenken. Beide Karten kommen dann auf die Ablage und zählen keine Punkte mehr.',
          ),
        },
        {
          say: t(
            'Tied numbers use suit order, strongest first. Spades beat hearts, hearts beat diamonds and diamonds beat clubs. Tap your 9, then Mia’s 9 and scuttle it.',
            'Bei Gleichstand entscheidet die Farbe. Pik schlägt Herz, Herz schlägt Karo und Karo schlägt Kreuz. Tippe auf deine Karo-9, dann auf Mias Kreuz-9 und versenke sie.',
          ),
          do: { type: 'scuttle', cardId: 'diamonds-9', targetId: 'clubs-9' },
          look: [on('clubs-9')],
        },
        {
          say: t(
            'Both Nines are in the scrap pile. Mia’s 9 points are gone, and your 10 still counts.',
            'Beide Neunen liegen jetzt auf der Ablage. Mias 9 Punkte sind weg, deine 10 zählen weiter.',
          ),
        },
        {
          say: t(
            'Mia played the 10 of Hearts for points and caught up. It’s 10 to 10.',
            'Mia hat die Herz-10 für Punkte gespielt und damit ausgeglichen. Es steht 10 zu 10.',
          ),
          auto: [{ type: 'points', cardId: 'hearts-10' }],
        },
        {
          say: t(
            'Draw a card to get more choices. If you end a turn with more than eight cards, discard down to eight.',
            'Zieh eine Karte für mehr Auswahl. Hast du am Zugende mehr als acht Karten, wirfst du so viele ab, bis du wieder acht hast.',
          ),
          do: { type: 'draw' },
        },
        {
          say: t(
            'You drew a 5. Mia added an 8 for points and now has 10 + 8 = 18.',
            'Du hast eine 5 gezogen. Mia hat noch eine 8 für Punkte gespielt und steht jetzt bei 10 + 8 = 18.',
          ),
          auto: [{ type: 'points', cardId: 'spades-8' }],
        },
        {
          say: t(
            'Mia is only 3 points short of 21. Your 10 is worth giving up to stop Mia winning next turn.',
            'Bis 21 fehlen Mia nur noch 3 Punkte. Es lohnt sich, deine 10 aufzugeben, damit Mia nicht im nächsten Zug gewinnt.',
          ),
        },
      ],
    },
    {
      title: t('Spells', 'Zauber'),
      steps: [
        {
          say: t(
            'Cast the ace as a spell. It sends every point card to the scrap pile, including your 10.',
            'Spiel das Ass als Zauber. Es schickt alle Punktekarten auf die Ablage, auch deine 10.',
          ),
          do: { type: 'oneOff', cardId: 'clubs-1' },
        },
        {
          say: t(
            'Mia didn’t stop your ace. Only a Two can do that. All point cards are gone, and you both have 0 points.',
            'Mia hat dein Ass nicht gestoppt. Das geht nur mit einer Zwei. Alle Punktekarten sind weg und ihr steht beide bei 0.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'Mia drew a card. That was Mia’s whole turn, so you’re up again.',
            'Mia hat eine Karte gezogen. Das war schon der ganze Zug, also bist du wieder dran.',
          ),
          auto: [{ type: 'draw' }],
        },
        {
          say: t(
            'Your 10 is still in the scrap pile. Cast the 3 of Clubs to recover any card there except a Three.',
            'Deine 10 liegt noch auf der Ablage. Spiel die Kreuz-3 als Zauber. Sie holt eine beliebige Karte von dort zurück, außer einer Drei.',
          ),
          do: { type: 'oneOff', cardId: 'clubs-3' },
        },
        {
          say: t(
            'Mia let this spell through too. Now you see the cards in the scrap pile that you can take back.',
            'Mia hat auch diesen Zauber durchgelassen. Jetzt siehst du die Karten auf der Ablage, die du zurückholen kannst.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'Take the 10 of Spades back into your hand. It will only score again when you play it.',
            'Hol die Pik-10 zurück auf deine Hand. Punkte bringt sie erst wieder, wenn du sie ausspielst.',
          ),
          do: { type: 'choose', cardIds: ['spades-10'] },
        },
        {
          say: t(
            'Mia cast a Four. If it gets through, you must show three cards and Mia may scrap two of them.',
            'Mia hat eine Vier als Zauber gespielt. Kommt sie durch, musst du drei Karten zeigen und Mia darf zwei davon vernichten.',
          ),
          auto: [{ type: 'oneOff', cardId: 'clubs-4', seat: 0 }],
        },
        {
          say: t(
            'You can answer a spell even during Mia’s turn. Use the button to stop the Four with your 2 of Diamonds.',
            'Du darfst auch in Mias Zug auf einen Zauber antworten. Stoppe die Vier mit der Karo-2 über den Knopf unten.',
          ),
          do: { type: 'counter', cardId: 'diamonds-2' },
          look: ['[data-spot="counter"]'],
          onlyLook: true,
        },
        {
          say: t(
            'Only another Two could have stopped yours, and Mia passed. The Four and your Two are in the scrap pile, and you keep the rest of your hand.',
            'Nur eine weitere Zwei hätte deine gestoppt, aber Mia hat gepasst. Die Vier und deine Zwei liegen auf der Ablage und du behältst den Rest deiner Hand.',
          ),
          auto: [lets],
        },
      ],
    },
    {
      title: t('More cards', 'Mehr Karten'),
      steps: [
        {
          say: t(
            'That ends Mia’s turn. Cast the 5 to trade one more card for three new ones.',
            'Damit ist Mias Zug vorbei. Spiel die 5 als Zauber. So kannst du eine weitere Karte gegen drei neue tauschen.',
          ),
          do: { type: 'oneOff', cardId: 'diamonds-5' },
        },
        {
          say: t(
            'Mia let the Five through. Now you choose which card to give up.',
            'Mia hat die Fünf durchgelassen. Jetzt suchst du aus, welche Karte du abgibst.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'Discard the 3 of Hearts to keep your 10. The Five will draw three cards for you.',
            'Wirf die Herz-3 ab, damit du die 10 behältst. Die Fünf zieht dann drei Karten für dich.',
          ),
          do: { type: 'choose', cardIds: ['hearts-3'] },
        },
        {
          say: t(
            'You drew a 7, a 4 and an 8. Mia played a King. He stays on the table, adds no points and lowers Mia’s goal from 21 to 14.',
            'Du hast eine 7, eine 4 und eine 8 gezogen. Mia hat einen König gespielt. Er bleibt liegen, bringt keine Punkte und senkt Mias Ziel von 21 auf 14.',
          ),
          auto: [{ type: 'royal', cardId: 'spades-13' }],
        },
        {
          say: t(
            'One King means you need 14 points, two mean 10, three mean 5. With all four you win even with 0 points.',
            'Mit einem König brauchst du 14 Punkte, mit zweien 10 und mit dreien 5. Mit allen vier gewinnst du sogar bei 0 Punkten.',
          ),
        },
        {
          say: t(
            'Cast the 7. It turns up the top two cards of the deck. You must play one of them right away as part of this turn.',
            'Wirke die 7 als Zauber. Sie deckt die obersten zwei Karten des Stapels auf. Eine davon musst du noch im selben Zug spielen.',
          ),
          do: { type: 'oneOff', cardId: 'spades-7' },
        },
        {
          say: t(
            'Mia let the Seven through. These are the two cards you can choose from.',
            'Mia hat die Sieben durchgelassen. Das sind die beiden Karten, zwischen denen du wählen kannst.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'Play the 4 of Spades for 4 points. The card you leave, the Queen of Hearts, goes back on top of the deck.',
            'Spiel die Pik-4 für 4 Punkte. Die übrige Karte, die Herz-Dame, kommt zurück oben auf den Stapel.',
          ),
          do: { type: 'points', cardId: 'spades-4' },
        },
        {
          say: t(
            'Mia drew a card. You know which one, because you just put the Queen of Hearts on top of the deck.',
            'Mia hat eine Karte gezogen. Du weißt, welche es ist, weil du gerade die Herz-Dame oben auf den Stapel gelegt hast.',
          ),
          auto: [{ type: 'draw' }],
        },
        {
          say: t(
            'A Queen could protect Mia’s King. Cast your 4 to get rid of her first. Select the 4 of Diamonds, then tap Mia’s name.',
            'Eine Dame könnte Mias König schützen. Komm ihr mit der Vier zuvor. Wähle die Karo-4, tippe auf Mias Namen und wirke den Zauber.',
          ),
          do: { type: 'oneOff', cardId: 'diamonds-4', seat: 1 },
          look: ['[data-pile="seat-1"]'],
        },
        {
          say: t(
            'Mia let the Four through and had to show three cards. Mia holds exactly three, so you see them all. With more, Mia could choose which to show.',
            'Mia hat die Vier durchgelassen und musste drei Karten zeigen. Mia hat genau drei, also siehst du alle. Bei mehr dürfte Mia aussuchen, welche.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'The Four lets you scrap two of the three. Pick both Queens to keep them away from the King.',
            'Die Vier lässt dich zwei der drei Karten vernichten. Wähle beide Damen, damit sie den König nicht schützen können.',
          ),
          do: { type: 'choose', cardIds: ['clubs-12', 'hearts-12'] },
        },
        {
          say: t(
            'Both Queens are gone. Mia had just one card left and drew another, so now Mia holds two.',
            'Beide Damen sind weg. Mia hatte nur noch eine Karte und hat eine neue gezogen. Jetzt sind es wieder zwei.',
          ),
          auto: [{ type: 'draw' }],
        },
      ],
    },
    {
      title: t('Cards that stay', 'Karten, die bleiben'),
      steps: [
        {
          say: t(
            'An 8 can score 8 points or stay on the table as glasses. Play it as glasses so you can see Mia’s hand. Your score will stay at 4.',
            'Eine 8 bringt 8 Punkte oder bleibt als Brille liegen. Spiel sie als Brille, damit du Mias Hand sehen kannst. Deine Punkte bleiben bei 4.',
          ),
          do: { type: 'royal', cardId: 'diamonds-8' },
        },
        {
          say: t(
            'Mia kept the 5 and drew another Queen. The glasses let you see both cards as long as they stay on the table.',
            'Mia hat die 5 behalten und noch eine Dame gezogen. Solange deine Brille liegt, siehst du Mias Hand.',
          ),
          look: [t('[aria-label="Mia holds"] li', '[aria-label="Mia: Handkarten"] li')],
        },
        {
          say: t(
            'Mia played the Queen. She protects Mia’s other cards from single-target spells and Jacks, so you can’t aim at the King now.',
            'Mia hat die Dame gespielt. Sie schützt Mias andere Karten vor gezielten Zaubern und Buben. Darum kannst du den König jetzt nicht als Ziel wählen.',
          ),
          auto: [{ type: 'royal', cardId: 'diamonds-12' }],
        },
        {
          say: t(
            'The Queen can’t stop scuttling. She can’t stop an ace or a Six either, because those spells affect the whole table.',
            'Eine Dame verhindert kein Versenken. Auch gegen ein Ass oder eine Sechs hilft sie nicht, weil diese Zauber den ganzen Tisch betreffen.',
          ),
        },
        {
          say: t(
            'But she cannot protect herself, only a second Queen could. And with a Queen on your table, no Two can stop your spells.',
            'Sich selbst schützt sie nicht, das könnte nur eine zweite Dame. Und liegt eine Dame bei dir, stoppt keine Zwei mehr deine Zauber.',
          ),
        },
        {
          say: t(
            ['You drew a Two.', 'Then Mia drew an 8. Your glasses let you see that too.'],
            [
              'Du hast eine Zwei gezogen.',
              'Danach hat Mia eine 8 gezogen. Auch das siehst du dank deiner Brille.',
            ],
          ),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
      ],
    },
    {
      title: t('Breaking a castle', 'Eine Burg knacken'),
      steps: [
        {
          say: t(
            'As a spell, your Two scraps a card that stays in play, like a royal or glasses. Aim at the Queen herself.',
            'Als Zauber vernichtet deine Zwei eine bleibende Karte, etwa eine Brille oder eine Dame. Ziel direkt auf die Dame.',
          ),
          do: { type: 'oneOff', cardId: 'hearts-2', targetId: 'diamonds-12' },
          look: [on('diamonds-12')],
        },
        {
          say: t(
            'Mia let the Two through. The Queen is in the scrap pile and no longer protects the King.',
            'Mia hat die Zwei durchgelassen. Die Dame liegt auf der Ablage und schützt den König nicht mehr.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'Mia played the 8 as glasses and can now see your hand too.',
            'Mia hat die 8 als Brille gespielt und sieht jetzt auch deine Hand.',
          ),
          auto: [{ type: 'royal', cardId: 'hearts-8' }],
        },
        {
          say: t(
            ['You drew a 9.', 'Then Mia drew a 10. How could you raise Mia’s goal again now?'],
            [
              'Du hast eine 9 gezogen.',
              'Danach hat Mia eine 10 gezogen. Wie könntest du Mias Ziel jetzt wieder erhöhen?',
            ],
          ),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
        {
          say: t(
            'A Nine returns one opposing card to the top of the deck. The Queen is gone, so use your 9 on the King. Mia will need 21 again.',
            'Eine Neun legt eine gegnerische Karte oben auf den Stapel zurück. Die Dame ist weg, also nimm den König als Ziel. Dann braucht Mia wieder 21 Punkte.',
          ),
          do: { type: 'oneOff', cardId: 'hearts-9', targetId: 'spades-13' },
          look: [on('spades-13')],
        },
        {
          say: t(
            'Mia let the Nine through. The King is back on top of the deck, and Mia needs 21 points again.',
            'Mia hat die Neun durchgelassen. Der König liegt oben auf dem Stapel und Mia braucht wieder 21 Punkte.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'Mia drew the King again. In hand he doesn’t lower the goal, and playing him will take another turn.',
            'Mia hat den König wieder gezogen. Auf der Hand wirkt er nicht und das Ausspielen kostet noch einen Zug.',
          ),
          auto: [{ type: 'draw' }],
        },
        {
          say: t(
            ['You drew a 6.', 'Then Mia played the King again. The goal is back down to 14.'],
            [
              'Du hast eine 6 gezogen.',
              'Danach hat Mia den König wieder ausgespielt. Das Ziel liegt erneut bei 14.',
            ],
          ),
          auto: [{ type: 'draw' }, { type: 'royal', cardId: 'spades-13' }],
        },
        {
          say: t(
            'Cast the 6. It scraps all royals and glasses on both sides. A Queen can’t stop it because the spell has no single target.',
            'Wirke die 6 als Zauber. Sie vernichtet alle Adligen und Brillen auf beiden Seiten. Eine Dame kann das nicht verhindern, weil es kein einzelnes Ziel gibt.',
          ),
          do: { type: 'oneOff', cardId: 'diamonds-6' },
        },
        {
          say: t(
            'Mia let the Six through. Both glasses and the King are gone. Your 4 points stay, and Mia’s hand is hidden again.',
            'Mia hat die Sechs durchgelassen. Beide Brillen und der König sind weg. Deine 4 Punkte bleiben und Mias Hand ist wieder verdeckt.',
          ),
          auto: [lets],
        },
        {
          say: t(
            'Mia played a 10 for points and leads 10 to 4. Without a King, Mia needs 21 again.',
            'Mia hat eine 10 für Punkte gespielt und führt mit 10 zu 4. Ohne König braucht Mia wieder 21.',
          ),
          auto: [{ type: 'points', cardId: 'diamonds-10' }],
        },
      ],
    },
    {
      title: t('The last point', 'Der letzte Punkt'),
      steps: [
        {
          say: t(
            [
              'You drew a Jack.',
              'Then Mia drew a card too. Without your glasses you can’t see which one.',
            ],
            [
              'Du hast einen Buben gezogen.',
              'Danach hat auch Mia eine Karte gezogen. Ohne Brille siehst du nicht, welche.',
            ],
          ),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
        {
          say: t(
            'Put your Jack on Mia’s 10 to steal it. Those 10 points count for you while the Jack stays on top.',
            'Leg deinen Buben auf Mias 10, um sie zu stehlen. Die 10 Punkte zählen für dich, solange dein Bube darauf liegt.',
          ),
          do: { type: 'steal', cardId: 'diamonds-11', targetId: 'diamonds-10', seat: 0 },
          look: [on('diamonds-10')],
        },
        {
          say: t(
            'You have 4 + 10 = 14, but you need 21. Mia answered with a Two against your Jack. If it gets through, Mia gets the 10 back.',
            'Du hast 4 + 10 = 14 Punkte, brauchst aber 21. Mia hat eine Zwei gegen deinen Buben gespielt. Kommt sie durch, bekommt Mia die 10 zurück.',
          ),
          auto: [{ type: 'oneOff', cardId: 'clubs-2', targetId: 'diamonds-11' }],
        },
        {
          say: t(
            'Your only card is a 10. Without a Two you can’t stop the spell. Tap the button to let it through.',
            'Du hast nur die 10. Ohne Zwei kannst du den Zauber nicht stoppen. Tippe auf „Du kannst es nicht stoppen“.',
          ),
          do: lets,
        },
        {
          say: t(
            'The Jack is gone, so Mia got the 10 back. That leaves you with 4 points.',
            'Der Bube ist weg, also hat Mia die 10 zurück. Dir bleiben 4 Punkte.',
          ),
        },
        {
          say: t(
            ['You drew a King.', 'Then Mia drew a card too.'],
            ['Du hast einen König gezogen.', 'Danach hat auch Mia eine Karte gezogen.'],
          ),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
        {
          say: t(
            'Play your King to lower your goal from 21 to 14. Your 4 points will then be just 10 short.',
            'Spiel deinen König, damit dein Ziel von 21 auf 14 sinkt. Mit deinen 4 Punkten fehlen dir dann genau 10.',
          ),
          do: { type: 'royal', cardId: 'hearts-13' },
        },
        {
          say: t(
            'Mia added a 7 to the 10. That makes 17, but without a King Mia needs 21.',
            'Mia hat eine 7 zur 10 gelegt. Das ergibt 17, aber ohne König braucht Mia 21.',
          ),
          auto: [{ type: 'points', cardId: 'clubs-7' }],
        },
        {
          say: t(
            'Your goal is 14. Play the 10 of Spades you recovered with the Three. It adds 10 to your 4.',
            'Dein Ziel ist 14. Spiel die Pik-10, die du mit der Drei zurückgeholt hast. Sie bringt dir 10 zu deinen 4 Punkten.',
          ),
          do: { type: 'points', cardId: 'spades-10' },
        },
        {
          say: t(
            '4 + 10 = 14. You reached your goal first, so you win even though Mia had 17 points.',
            '4 + 10 = 14. Du hast dein Ziel zuerst erreicht und gewinnst, obwohl Mia 17 Punkte hatte.',
          ),
        },
        {
          say: t(
            'In a longer duel the deck might run out. With two players both hands then lie open and drawing becomes passing.',
            'In einem längeren Duell kann der Stapel leer werden. Dann liegen zu zweit beide Hände offen und statt zu ziehen passt du.',
          ),
        },
        {
          say: t(
            'Three passes in a row end the game in a draw, however many players there are.',
            'Nach dreimal Passen in Folge endet die Partie unentschieden, egal wie viele mitspielen.',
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
            'With three or four players, or if two agree, two Jokers join. A Joker steals a card that stays. From three players on you keep up to seven cards.',
            'Zu dritt und viert, auf Wunsch auch zu zweit, kommen zwei Joker dazu. Ein Joker stiehlt eine bleibende Karte. Ab drei Personen behältst du höchstens sieben Karten.',
          ),
        },
        {
          say: t(
            'Three players fight for themselves. Their goal is 14, and with Kings 9, 5 and 0.',
            'Zu dritt spielt ihr alle gegeneinander. Das Ziel ist 14, und mit Königen 9, 5 und 0.',
          ),
        },
        {
          say: t(
            'With four players, partners sit opposite and win together. One partner must reach their own goal. You can give a stolen card to a partner.',
            'Zu viert sitzt ihr als Team gegenüber und gewinnt zusammen. Dafür muss eine Person ihr eigenes Ziel erreichen. Gestohlene Karten könnt ihr einander geben.',
          ),
        },
        {
          say: t(
            'At a table of four, a Nine can also answer a card that stays and send it straight back to its owner’s hand.',
            'Zu viert kann eine Neun auch auf eine Karte antworten, die liegen bleibt, und sie sofort auf die Hand zurückschicken.',
          ),
        },
        {
          say: t(
            'There are tournaments too. Two can play on until one of them has won twice, and four can play a cup of duels for two.',
            'Turniere gibt es auch. Zu zweit könnt ihr spielen, bis jemand zweimal gewonnen hat, und zu viert einen Pokal aus Duellen zu zweit.',
          ),
        },
      ],
    },
  ])
