import { cardsOf, range } from '#/games/cards'
import { cuttle, type CuttleAction, type CuttlePlace, type CuttleState } from '#/games/cuttle'
import { t } from '#/lib/language'

import { deal, without } from './cards'
import { teach } from './lesson'

interface Side {
  hand: string
  points?: string
  royals?: string
}
const lay = (line: string | undefined, owner: number): CuttlePlace[] =>
  deal(line ?? '').map((card) => ({ card, owner, thieves: [] }))
function table(mine: Side, theirs: Side, next: string, empty = false) {
  return (): CuttleState => {
    const first = deal(next)
    const players = [mine, theirs].map((side, seat) => ({
      hand: deal(side.hand),
      points: lay(side.points, seat),
      royals: lay(side.royals, seat),
    }))
    const used = players.flatMap(({ hand, points, royals }) => [
      ...hand,
      ...[...points, ...royals].map(({ card }) => card),
    ])
    const rest = without(cardsOf(range(1, 13)), used, first)
    return {
      ...cuttle.create(1, 2, {}),
      players,
      deck: empty ? [] : [...first, ...rest],
      scrap: empty ? rest : [],
    }
  }
}
const lets = { type: 'counter', cardId: null } as const
const on = (id: string) => `[data-card="${id}"]`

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
              'We play with one ordinary deck of 52 cards, without Jokers.',
              'Wir spielen mit einem normalen Deck aus 52 Karten, ohne Joker.',
            ),
          },
          {
            say: t(
              'The cards from ace to 10 bring you points. You can also use nearly all of them as a spell instead.',
              'Die Karten von Ass bis 10 bringen dir Punkte. Fast alle kannst du stattdessen auch als Zauber einsetzen.',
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
              'All 52 are shuffled. Whoever begins gets five cards, the other one six. The rest is the closed draw pile, and the table is still empty.',
              'Alle 52 werden gemischt. Wer beginnt, bekommt fünf Karten, der andere sechs. Der Rest ist der verdeckte Nachziehstapel, und der Tisch ist noch leer.',
            ),
          },
        ],
      },
      start: () => ({
        ...table(
          { hand: 'S10 D9 C1 D2 C3 H3' },
          { hand: 'C9 H10 S8 C4 H5' },
          'S13 D5 C12 S7 D4 D8 S4 H12 D12 H2 H8 H9 D10 D6 D11 C2 H13 C7',
        )(),
        turn: 1,
      }),
      steps: [
        {
          say: t(
            'The other 41 cards are the draw pile. Whoever first has cards worth 21 points on the table wins at once.',
            'Die anderen 41 Karten sind der Nachziehstapel. Wer zuerst Karten für 21 Punkte auf dem Tisch hat, gewinnt sofort.',
          ),
          look: ['[data-pile=""]'],
        },
        {
          say: t(
            'In each turn you do exactly one thing. Mia begins and plays a 9 for points.',
            'In jedem Zug tust du genau eine Sache. Mia beginnt und spielt eine 9 für Punkte.',
          ),
          auto: [{ type: 'points', cardId: 'clubs-9' }],
        },
        {
          say: t(
            'Every card from Ace to 10 can be points. Play your 10.',
            'Jede Karte von Ass bis 10 kann Punkte bringen. Spiel deine 10.',
          ),
          do: { type: 'points', cardId: 'spades-10' },
        },
        {
          say: t(
            'Mia draws a card. That is a whole turn as well.',
            'Mia zieht eine Karte. Auch das ist ein ganzer Zug.',
          ),
          auto: [{ type: 'draw' }],
        },
        {
          say: t(
            'Any number card can attack a point card with a lower number. Then both are scrapped. That is called scuttling.',
            'Jede Zahlenkarte kann eine Punktekarte mit kleinerer Zahl angreifen. Dann sind beide weg. Das nennt man Versenken.',
          ),
        },
        {
          say: t(
            'With equal numbers the suit decides: spades, hearts, diamonds, clubs. Tap your 9 of Diamonds, then this one, and scuttle it.',
            'Bei gleicher Zahl entscheidet die Farbe: Pik, Herz, Karo, Kreuz. Tippe auf deine Karo 9, dann auf diese hier, und versenke sie.',
          ),
          do: { type: 'scuttle', cardId: 'diamonds-9', targetId: 'clubs-9' },
          look: [on('clubs-9')],
        },
        {
          say: t('Mia lays down a 10.', 'Mia legt eine 10.'),
          auto: [{ type: 'points', cardId: 'hearts-10' }],
        },
        {
          say: t(
            'Draw a card. More than eight at the end of your turn, and you throw one away.',
            'Zieh eine Karte. Hast du am Ende deines Zugs mehr als acht, wirfst du eine ab.',
          ),
          do: { type: 'draw' },
        },
        {
          say: t('And now an 8.', 'Und jetzt eine 8.'),
          auto: [{ type: 'points', cardId: 'spades-8' }],
        },
        {
          say: t(
            'Mia has 18 points and needs only three more. Time to get nasty.',
            'Mia hat 18 Punkte, es fehlen nur noch drei. Zeit, gemein zu werden.',
          ),
        },
      ],
    },
    {
      title: t('Spells', 'Zauber'),
      steps: [
        {
          say: t(
            'A number card can also be a spell that works once. Your Ace scraps all points on the table, yours too.',
            'Eine Zahlenkarte kann auch ein Zauber sein, der einmal wirkt. Dein Ass vernichtet alle Punkte auf dem Tisch, auch deine.',
          ),
          do: { type: 'oneOff', cardId: 'clubs-1' },
        },
        {
          say: t(
            'Before a spell works, the other side may stop it with a Two. Mia has none and has to let it happen.',
            'Bevor ein Zauber wirkt, darf ihn die andere Seite mit einer Zwei stoppen. Mia hat keine und muss ihn zulassen.',
          ),
          auto: [lets, { type: 'draw' }],
        },
        {
          say: t(
            'A Three brings back any card from the scrap pile, except another Three.',
            'Eine Drei holt eine beliebige Karte vom Ablagestapel zurück, nur keine andere Drei.',
          ),
          do: { type: 'oneOff', cardId: 'clubs-3' },
        },
        { say: t('Mia lets it happen again.', 'Mia lässt es wieder zu.'), auto: [lets] },
        {
          say: t(
            'Take your 10 back, and keep it in your hand for later.',
            'Hol dir deine 10 zurück und behalte sie für später auf der Hand.',
          ),
          do: { type: 'choose', cardIds: ['spades-10'] },
        },
        {
          say: t(
            'Now Mia casts a Four. It would cost you two cards.',
            'Jetzt wirkt Mia eine Vier. Die würde dich zwei Karten kosten.',
          ),
          auto: [{ type: 'oneOff', cardId: 'clubs-4', seat: 0 }],
        },
        {
          say: t(
            'But you hold a Two. Use the button below to stop it.',
            'Aber du hast eine Zwei. Stoppe sie mit dem Knopf unten.',
          ),
          do: { type: 'counter', cardId: 'diamonds-2' },
          look: ['[data-spot="counter"]'],
          onlyLook: true,
        },
        {
          say: t(
            'Another Two could have stopped yours. Mia has none, so the Four is lost without any effect.',
            'Eine weitere Zwei hätte deine stoppen können. Mia hat keine, also ist die Vier weg und hat nichts bewirkt.',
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
            'You are running out of cards. With a Five you throw one away and draw three.',
            'Dir gehen die Karten aus. Mit einer Fünf wirfst du eine ab und ziehst drei.',
          ),
          do: { type: 'oneOff', cardId: 'diamonds-5' },
        },
        { say: t('Nobody stops it.', 'Niemand stoppt sie.'), auto: [lets] },
        {
          say: t('Throw the 3 of Hearts away.', 'Wirf die Herz 3 ab.'),
          do: { type: 'choose', cardIds: ['hearts-3'] },
        },
        {
          say: t(
            'Three new cards. Mia plays a King: he stays on the table and lowers Mia’s goal from 21 to 14. More Kings make it 10, 5 and 0.',
            'Drei neue Karten. Mia spielt einen König: Er bleibt auf dem Tisch und senkt Mias Ziel von 21 auf 14. Mit mehr Königen sind es 10, 5 und 0.',
          ),
          auto: [{ type: 'royal', cardId: 'spades-13' }],
        },
        {
          say: t(
            'A Seven turns up the top two cards of the deck. You have to play one of them at once.',
            'Eine Sieben deckt die obersten zwei Karten des Decks auf. Eine davon musst du sofort spielen.',
          ),
          do: { type: 'oneOff', cardId: 'spades-7' },
        },
        { say: t('Mia lets it happen.', 'Mia lässt es zu.'), auto: [lets] },
        {
          say: t(
            'Play the 4 for points. The Queen goes back on top of the deck.',
            'Spiel die 4 für Punkte. Die Dame kommt wieder oben auf das Deck.',
          ),
          do: { type: 'points', cardId: 'spades-4' },
        },
        {
          say: t('And Mia draws that Queen.', 'Und Mia zieht genau diese Dame.'),
          auto: [{ type: 'draw' }],
        },
        {
          say: t(
            'You do not want to see her on the table. So cast a Four of your own. Choose the card, then tap Mia’s name.',
            'Die willst du nicht auf dem Tisch sehen. Wirke also selbst eine Vier. Wähle die Karte und tippe dann auf Mias Namen.',
          ),
          do: { type: 'oneOff', cardId: 'diamonds-4', seat: 1 },
          look: ['[data-pile="seat-1"]'],
        },
        {
          say: t(
            'Mia has to show you three cards. With more in hand, Mia would choose which three. You decide which two of them go.',
            'Mia muss dir drei Karten zeigen. Hätte Mia mehr, dürfte Mia die drei aussuchen. Du entscheidest, welche zwei davon wegkommen.',
          ),
          auto: [lets],
        },
        {
          say: t('Two Queens! Scrap them both.', 'Zwei Damen! Vernichte beide.'),
          do: { type: 'choose', cardIds: ['clubs-12', 'hearts-12'] },
        },
        {
          say: t(
            'Spells win no points, but they decide who gets to keep theirs.',
            'Zauber bringen keine Punkte, aber sie entscheiden, wer seine behält.',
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
            'An 8 can be points, or glasses. With glasses on the table you see the other side’s hand. Put them on.',
            'Eine 8 bringt Punkte oder wird zur Brille. Mit der Brille siehst du die Handkarten der anderen Seite. Setz sie auf.',
          ),
          do: { type: 'royal', cardId: 'diamonds-8' },
        },
        {
          say: t(
            'There lies Mia’s hand, open for you. Another Queen!',
            'Da liegt Mias Hand, offen für dich. Noch eine Dame!',
          ),
          look: [t('[aria-label="Mia holds"] li', '[aria-label="Mia: Handkarten"] li')],
        },
        {
          say: t(
            'Mia plays her at once. The Queen protects all other cards of her side, so you can no longer aim at the King.',
            'Mia spielt sie sofort. Die Dame schützt alle anderen Karten ihrer Seite, also kannst du nicht mehr auf den König zielen.',
          ),
          auto: [{ type: 'royal', cardId: 'diamonds-12' }],
        },
        {
          say: t(
            'But she cannot protect herself, only a second Queen could. And with a Queen on your table, no Two can stop your spells.',
            'Sich selbst schützt sie nicht, das könnte nur eine zweite Dame. Und liegt eine Dame bei dir, stoppt keine Zwei mehr deine Zauber.',
          ),
        },
        {
          say: t('You both draw.', 'Ihr zieht beide.'),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
      ],
    },
    {
      title: t('Breaking a castle', 'Eine Burg knacken'),
      steps: [
        {
          say: t(
            'You found a Two. As a spell, it scraps one card that stays on the table. Aim it at the Queen.',
            'Du hast eine Zwei gezogen. Als Zauber vernichtet sie eine der Karten, die liegen bleiben. Ziel damit auf die Dame.',
          ),
          do: { type: 'oneOff', cardId: 'hearts-2', targetId: 'diamonds-12' },
          look: [on('diamonds-12')],
        },
        {
          say: t(
            'It works. Mia puts on glasses and can see your cards as well.',
            'Es klappt. Mia setzt eine Brille auf und sieht nun auch deine Karten.',
          ),
          auto: [lets, { type: 'royal', cardId: 'hearts-8' }],
        },
        {
          say: t('You both draw.', 'Ihr zieht beide.'),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
        {
          say: t(
            'A Nine puts one enemy card back on top of the deck. The Queen is gone, so you can reach the King.',
            'Eine Neun legt eine gegnerische Karte wieder oben auf das Deck. Die Dame ist weg, also kommst du an den König heran.',
          ),
          do: { type: 'oneOff', cardId: 'hearts-9', targetId: 'spades-13' },
          look: [on('spades-13')],
        },
        {
          say: t(
            'Mia draws the King again. That costs a whole turn.',
            'Mia zieht den König wieder. Das kostet einen ganzen Zug.',
          ),
          auto: [lets, { type: 'draw' }],
        },
        {
          say: t(
            'You draw, and Mia plays him once more.',
            'Du ziehst, und Mia spielt ihn noch einmal.',
          ),
          auto: [{ type: 'draw' }, { type: 'royal', cardId: 'spades-13' }],
        },
        {
          say: t(
            'Now a Six. It scraps all cards that stay on the table, on both sides. No Queen helps against it.',
            'Jetzt eine Sechs. Sie vernichtet alle Karten, die liegen bleiben, auf beiden Seiten. Dagegen hilft keine Dame.',
          ),
          do: { type: 'oneOff', cardId: 'diamonds-6' },
        },
        {
          say: t(
            'King and glasses are gone. No Queen helps against an Ace, a Six or scuttling. Mia plays a 10.',
            'König und Brille sind weg. Auch gegen das Ass und das Versenken hilft keine Dame. Mia spielt eine 10.',
          ),
          auto: [lets, { type: 'points', cardId: 'diamonds-10' }],
        },
      ],
    },
    {
      title: t('The last point', 'Der letzte Punkt'),
      steps: [
        {
          say: t('You both draw.', 'Ihr zieht beide.'),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
        {
          say: t(
            'A Jack steals points and keeps them for as long as it lies on them. Take that 10.',
            'Ein Bube stiehlt Punkte und behält sie, solange er auf ihnen liegt. Hol dir diese 10.',
          ),
          do: { type: 'steal', cardId: 'diamonds-11', targetId: 'diamonds-10', seat: 0 },
          look: [on('diamonds-10')],
        },
        {
          say: t(
            '14 points for you! But Mia casts a Two at your Jack.',
            '14 Punkte für dich! Aber Mia wirkt eine Zwei auf deinen Buben.',
          ),
          auto: [{ type: 'oneOff', cardId: 'clubs-2', targetId: 'diamonds-11' }],
        },
        {
          say: t(
            'You have no Two left to stop it. Let it happen.',
            'Du hast keine Zwei mehr, um sie zu stoppen. Lass es zu.',
          ),
          do: lets,
        },
        {
          say: t(
            'The Jack is scrapped, and the 10 goes back to Mia. You both draw.',
            'Der Bube ist vernichtet, und die 10 geht zurück an Mia. Ihr zieht beide.',
          ),
          auto: [{ type: 'draw' }, { type: 'draw' }],
        },
        {
          say: t(
            'Now a King of your own. With him you only need 14.',
            'Jetzt ein eigener König. Mit ihm brauchst du nur noch 14.',
          ),
          do: { type: 'royal', cardId: 'hearts-13' },
        },
        {
          say: t(
            'Mia has 17 points, but no King any more, and needs 21 again.',
            'Mia hat 17 Punkte, aber keinen König mehr, und braucht darum wieder 21.',
          ),
          auto: [{ type: 'points', cardId: 'clubs-7' }],
        },
        {
          say: t(
            'You have 4 points, and you kept a 10. Play it!',
            'Du hast 4 Punkte und auf der Hand noch deine 10. Spiel sie!',
          ),
          do: { type: 'points', cardId: 'spades-10' },
        },
        { say: t('Exactly 14. You have won the duel.', 'Genau 14. Du hast das Duell gewonnen.') },
      ],
    },
    {
      title: t('Other tables', 'Andere Tische'),
      scene: t(
        'Not every duel ends so quickly. This is what happens when the deck runs out.',
        'Nicht jedes Duell endet so schnell. So geht es weiter, wenn das Deck leer ist.',
      ),
      start: table(
        { hand: 'H2 D7', points: 'S7 C6' },
        { hand: 'C12 H11', points: 'D10' },
        '',
        true,
      ),
      steps: [
        {
          say: t(
            'The deck is empty. Between two players both hands are open from now on, and instead of drawing you pass.',
            'Das Deck ist leer. Zu zweit liegen ab jetzt beide Hände offen, und statt zu ziehen, passt du.',
          ),
          do: { type: 'draw' },
        },
        {
          say: t(
            'Three passes in a row, and the game is a draw.',
            'Wird dreimal hintereinander gepasst, endet das Spiel unentschieden.',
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
            'Zu dritt spielt jeder für sich. Das Ziel ist 14, und mit Königen 9, 5 und 0.',
          ),
        },
        {
          say: t(
            'Four play in two teams. Partners win together, but one of them has to reach 21 alone. Stolen cards may go to any player.',
            'Zu viert spielt ihr in zwei Teams. Partner gewinnen zusammen, aber einer muss die 21 allein schaffen. Gestohlene Karten darfst du jedem geben.',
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
