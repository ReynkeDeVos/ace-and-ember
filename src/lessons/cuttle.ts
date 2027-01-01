import { cardsOf, range } from '#/games/cards'
import { cuttle, type CuttleAction, type CuttleState } from '#/games/cuttle'
import { t } from '#/lib/language'

import { deal, without } from './cards'
import { teach } from './lesson'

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
        ...cuttle.create(1, 2, {}),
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
            'Watch Mia play a 9 for points. Only cards played for points count towards the goal, so look for the score to change from 0 to 9.',
            'Mia spielt gleich eine 9 für Punkte. Nur Karten, die ihr für Punkte auslegt, zählen zum Ziel. Achte darauf, wie Mias Punktestand von 0 auf 9 steigt.',
          ),
          auto: [{ type: 'points', cardId: 'clubs-9' }],
        },
        {
          say: t(
            'Mia has 9. Play your 10 of Spades for 10 points to take the lead.',
            'Mia hat 9 Punkte. Spiel die Pik-10 für 10 Punkte, damit du in Führung gehst.',
          ),
          do: { type: 'points', cardId: 'spades-10' },
        },
        {
          say: t(
            'Watch Mia draw one card instead of playing. Drawing uses the whole turn, so both scores stay the same.',
            'Mia zieht gleich eine Karte. Das ist ein ganzer Zug. Achte auf die Zahl der Handkarten. Die Punkte bleiben gleich.',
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
            'Mia lost all 9 points. Your 10 stayed put. Watch Mia play a 10 to tie the scores.',
            'Mias 9 Punkte sind weg. Deine 10 liegt noch da. Achte darauf, wie Mia mit einer 10 ausgleicht.',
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
            'You drew a 5. Watch what happens to Mia’s 10 points when Mia plays an 8 for points too.',
            'Du hast eine 5 gezogen. Achte auf Mias 10 Punkte, wenn Mia gleich noch eine 8 für Punkte spielt.',
          ),
          auto: [{ type: 'points', cardId: 'spades-8' }],
        },
        {
          say: t(
            'Mia has 10 + 8 = 18, only 3 short of 21. Your 10 is worth giving up to stop Mia winning next turn.',
            'Mia hat 10 + 8 = 18 Punkte. Bis 21 fehlen nur 3. Es lohnt sich, deine 10 aufzugeben, damit Mia nicht im nächsten Zug gewinnt.',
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
            'The other player can stop a spell with a Two. Watch Mia let the ace through. Both scores will drop to zero, then Mia will draw for the next turn.',
            'Mit einer Zwei kann die andere Seite einen Zauber stoppen. Mia lässt das Ass gleich durch. Achte auf beide Punktestände. Danach zieht Mia im eigenen Zug.',
          ),
          auto: [lets, { type: 'draw' }],
        },
        {
          say: t(
            'Both scores are zero, but your 10 is in the scrap pile. Cast the 3 of Clubs to recover any card there except a Three.',
            'Beide stehen bei null, aber deine 10 liegt auf der Ablage. Spiel die Kreuz-3 als Zauber. Sie holt eine beliebige Karte von dort zurück, außer einer Drei.',
          ),
          do: { type: 'oneOff', cardId: 'clubs-3' },
        },
        {
          say: t(
            'Watch the scrap pile when Mia lets the spell through. The cards you can take will appear.',
            'Mia lässt den Zauber gleich durch. Achte auf die Ablage. Du siehst dann die Karten, die du zurückholen kannst.',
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
            'Watch Mia cast a Four. It would make you show three cards so Mia could scrap two of them.',
            'Mia wirkt gleich eine Vier. Dann müsstest du drei Karten zeigen und Mia dürfte zwei davon vernichten.',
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
            'Another Two could stop yours. Watch Mia pass instead. Both the Four and your Two will go to the scrap pile without costing you any more cards.',
            'Eine weitere Zwei könnte deine stoppen. Mia lässt sie gleich durch. Dann wandern die Vier und deine Zwei auf die Ablage und du behältst den Rest deiner Hand.',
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
            'Watch Mia let the Five through. Then you get to choose which card to give up.',
            'Mia lässt die Fünf gleich durch. Danach darfst du aussuchen, welche Karte du abgibst.',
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
            'You drew a 7, a 4 and an 8. Watch Mia play a King. He stays on the table and lowers Mia’s goal from 21 to 14 without adding any points.',
            'Du hast eine 7, eine 4 und eine 8 gezogen. Achte auf Mias Ziel, wenn Mia gleich einen König spielt. Er bleibt liegen und senkt das Ziel von 21 auf 14, ohne Punkte zu bringen.',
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
            'Mia will let the Seven through. Watch for the two cards you can choose from.',
            'Mia lässt die Sieben gleich durch. Achte auf die beiden Karten, zwischen denen du wählen kannst.',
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
            'Watch Mia draw. You know which card it is because you just put the Queen back on top.',
            'Mia zieht gleich eine Karte. Du weißt, welche es ist, weil du gerade die Dame oben auf den Stapel gelegt hast.',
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
            'Watch Mia let the Four through and show three cards. Mia holds exactly three, so you get to see all of them. With more, Mia could choose which to show.',
            'Mia lässt die Vier gleich durch und muss drei Karten zeigen. Mia hat genau drei, also siehst du alle. Bei mehr Karten dürfte Mia aussuchen, welche du siehst.',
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
            'Mia has just one card left. Watch the hand count go back up to two when Mia draws.',
            'Mia hat nur noch eine Karte. Achte darauf, wie die Zahl der Handkarten beim Ziehen auf zwei steigt.',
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
            'Watch Mia play the Queen. She protects Mia’s other cards from single-target spells and Jacks, so you can’t aim at the King.',
            'Mia spielt gleich die Dame. Sie schützt Mias andere Karten vor gezielten Zaubern und Buben. Darum kannst du den König dann nicht als Ziel wählen.',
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
            'Watch both hands. You’ll each spend one turn drawing, you first. Your glasses let you see what Mia draws too.',
            'Achte auf beide Hände. Ihr zieht gleich je eine Karte, du zuerst. Dank der Brille siehst du auch, was Mia zieht.',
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
            'You drew a Two. As a spell it scraps a card that stays in play, like a royal or glasses. Aim at the Queen herself.',
            'Du hast eine Zwei gezogen. Als Zauber vernichtet sie eine bleibende Karte, etwa eine Brille oder eine Dame. Ziel direkt auf die Dame.',
          ),
          do: { type: 'oneOff', cardId: 'hearts-2', targetId: 'diamonds-12' },
          look: [on('diamonds-12')],
        },
        {
          say: t(
            'Watch the Queen go to the scrap pile when Mia lets the Two through. Then Mia will play the 8 as glasses to see your hand too.',
            'Mia lässt die Zwei gleich durch. Achte darauf, wie die Dame verschwindet. Danach spielt Mia die 8 als Brille und sieht auch deine Hand.',
          ),
          auto: [lets, { type: 'royal', cardId: 'hearts-8' }],
        },
        {
          say: t(
            'Your glasses are both in play now. Watch the two draws, yours first. Look for a way to raise Mia’s goal again.',
            'Jetzt habt ihr beide eine Brille. Achte auf die beiden neuen Karten, wenn erst du und dann Mia zieht. Wie könntest du Mias Ziel wieder erhöhen?',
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
            'Watch Mia let the Nine through and then draw the King again. A King in hand doesn’t lower the goal. Playing it will take another turn.',
            'Mia lässt die Neun gleich durch und zieht den König wieder. Achte auf Mias Ziel. Auf der Hand wirkt der König nicht und das Ausspielen kostet noch einen Zug.',
          ),
          auto: [lets, { type: 'draw' }],
        },
        {
          say: t(
            'You’ll draw first. Then watch Mia play the King again to bring the goal back down to 14.',
            'Du ziehst gleich eine Karte. Achte dann darauf, wie Mia den König wieder ausspielt und das Ziel auf 14 senkt.',
          ),
          auto: [{ type: 'draw' }, { type: 'royal', cardId: 'spades-13' }],
        },
        {
          say: t(
            'Cast the 6 you drew. It scraps all royals and glasses on both sides. A Queen can’t stop it because the spell has no single target.',
            'Wirke die gezogene 6 als Zauber. Sie vernichtet alle Adligen und Brillen auf beiden Seiten. Eine Dame kann das nicht verhindern, weil es kein einzelnes Ziel gibt.',
          ),
          do: { type: 'oneOff', cardId: 'diamonds-6' },
        },
        {
          say: t(
            'Watch both glasses and the King disappear. Your 4 points stay. Mia’s hand will be hidden again, then Mia will play a 10 for points.',
            'Achte darauf, wie beide Brillen und der König verschwinden. Deine 4 Punkte bleiben. Mias Hand ist dann wieder verdeckt und Mia spielt eine 10 für Punkte.',
          ),
          auto: [lets, { type: 'points', cardId: 'diamonds-10' }],
        },
      ],
    },
    {
      title: t('The last point', 'Der letzte Punkt'),
      steps: [
        {
          say: t(
            'Mia needs 21 again. Watch the hand counts as you each draw one card, you first. Neither score changes.',
            'Mia braucht wieder 21. Ihr zieht gleich je eine Karte, du zuerst. Achte auf die Handkarten. Die Punkte bleiben gleich.',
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
            'You have 4 + 10 = 14, but your goal is still 21. Watch Mia target your Jack with a Two.',
            'Du hast 4 + 10 = 14 Punkte, brauchst aber noch 21 zum Sieg. Achte darauf, wie Mia eine Zwei gegen deinen Buben spielt.',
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
            'The Jack is gone, so Mia got the 10 back and you’re down to 4. Watch what you draw as you both take a card, you first.',
            'Der Bube ist weg, also hat Mia die 10 zurück und dir bleiben 4. Ihr zieht gleich beide, du zuerst. Achte auf deine neue Karte.',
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
            'Watch Mia add a 7 to the 10. That makes 17, but without a King Mia needs 21.',
            'Mia legt gleich eine 7 zur 10. Das ergibt 17, aber ohne König braucht Mia 21.',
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
            'Three passes in a row end the game in a draw. With four players it takes four passes.',
            'Nach dreimal Passen in Folge endet die Partie unentschieden. Zu viert müsst ihr dafür viermal hintereinander passen.',
          ),
        },
        {
          say: t(
            'With three or four players two Jokers join. A Joker steals a card that stays, as a Jack steals points. You keep up to seven cards.',
            'Zu dritt oder viert kommen zwei Joker dazu. Ein Joker stiehlt eine Karte, die liegen bleibt, so wie ein Bube Punkte. Behalten darfst du bis zu sieben Karten.',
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
