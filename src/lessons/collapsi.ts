import { SUITS } from '#/games/cards'
import { collapsi, SIMPLE, type CollapsiAction, type CollapsiState } from '#/games/collapsi'
import { t } from '#/lib/language'

import { deal } from './cards'
import { teach } from './lesson'

/** Four rows of four stones, and two players who stand on their Jacks. */
function board(stones: string, pawns: number[], options: Partial<CollapsiState['options']>) {
  return (): CollapsiState => ({
    ...collapsi.create(1, 2, SIMPLE),
    options: { ...SIMPLE, ...options },
    pawns,
    turn: 0,
    step: 'move',
    tiles: deal(stones).map((card, i) => ({
      card,
      row: Math.floor(i / 4),
      col: i % 4,
      down: false,
    })),
  })
}
const crowd = () => ({
  ...collapsi.create(5, 4, { ...SIMPLE, board: 'big', choice: true }),
  first: 0,
  turn: 0,
})
const stone = (row: number, column: number) =>
  `[aria-label$="${t(`row ${row}, column ${column}`, `Reihe ${row}, Spalte ${column}`)}"]`
const move = (tile: number, shift: (CollapsiAction & { type: 'move' })['shift'] = null) =>
  ({ type: 'move', tile, shift }) as const

export const lesson = () =>
  teach<CollapsiState, CollapsiAction>('collapsi', [
    {
      title: t('Walking', 'Gehen'),
      kit: {
        groups: [
          {
            name: t('The board', 'Das Brett'),
            cards: deal('D11 H11 C1 D1 H1 S1 C2 D2 H2 S2 C3 D3 H3 S3 D4 H4'),
          },
        ],
        steps: [
          {
            say: t(
              'We only need 16 cards of an ordinary deck: all aces, Twos and Threes, two Fours and two Jacks. The other 36 stay in the box.',
              'Wir brauchen nur 16 Karten eines normalen Decks: alle Asse, Zweien und Dreien, zwei Vieren und zwei Buben. Die anderen 36 bleiben in der Schachtel.',
            ),
          },
          {
            say: t(
              'They are shuffled and laid out open as a board, four by four. So every board is different. The two Jacks can lie anywhere, and the players begin on them.',
              'Sie werden gemischt und offen als Brett ausgelegt, vier mal vier. So ist jedes Brett anders. Die zwei Buben können überall liegen, und auf ihnen beginnen die Spieler.',
            ),
          },
        ],
      },
      start: board('H11 D2 D4 C3 D11 C2 H3 D1 S2 H1 H4 H2 S3 C1 S1 D3', [0, 4], { match: true }),
      steps: [
        {
          say: t(
            'You are the Fox and Mia is the Owl. Whoever can no longer move loses.',
            'Du bist der Fuchs, und Mia ist die Eule. Wer nicht mehr ziehen kann, verliert.',
          ),
        },
        {
          say: t(
            'The stone you stand on tells you how many steps to walk, exactly that many. You begin on a Jack, which counts as 1.',
            'Der Stein, auf dem du stehst, sagt dir, wie viele Schritte du gehst, genau so viele. Du beginnst auf einem Buben, der als 1 zählt.',
          ),
          look: [stone(1, 1)],
        },
        {
          say: t(
            'The board has no end: walk out over the top edge, and you come back at the bottom. Go to the lit 3.',
            'Das Brett hat kein Ende: Gehst du oben über den Rand hinaus, kommst du unten wieder herein. Geh zur leuchtenden 3.',
          ),
          do: move(12),
          look: [stone(4, 1)],
        },
        {
          say: t(
            'The stone you left has fallen, and nobody can walk there any more. Now Mia moves.',
            'Der Stein, den du verlassen hast, ist gefallen. Dort kann niemand mehr gehen. Jetzt zieht Mia.',
          ),
          auto: [move(5)],
        },
        {
          say: t(
            'You are on a 3, so take three steps. You may turn corners. The stone right above you is only one step away, but you can also reach it in three.',
            'Du stehst auf einer 3, also geh drei Schritte. Du darfst abbiegen. Der Stein direkt über dir ist nur einen Schritt entfernt, aber du erreichst ihn auch mit drei.',
          ),
          do: move(8),
          look: [stone(3, 1)],
        },
        {
          say: t(
            'Mia walks two steps, over the edge too.',
            'Mia geht zwei Schritte, auch über den Rand.',
          ),
          auto: [move(13)],
        },
        {
          say: t(
            'You may walk past other players, but not end on them. And you cannot step on the same stone twice in one move.',
            'Du darfst an anderen vorbeigehen, aber nicht auf ihnen enden. Und in einem Zug betrittst du keinen Stein zweimal.',
          ),
        },
        {
          say: t(
            'Two steps: out over the left edge, then down.',
            'Zwei Schritte: über den linken Rand hinaus, dann nach unten.',
          ),
          do: move(15),
          look: [stone(4, 4)],
        },
        { say: t('Mia takes one step.', 'Mia geht einen Schritt.'), auto: [move(14)] },
      ],
    },
    {
      title: t('The last stone', 'Der letzte Stein'),
      steps: [
        {
          say: t(
            'Six stones have fallen already. From now on, watch where Mia can go, not only your own way.',
            'Sechs Steine sind schon gefallen. Achte ab jetzt nicht nur auf deinen Weg, sondern auch darauf, wohin Mia gehen kann.',
          ),
        },
        {
          say: t(
            'Three steps: up, up and to the left.',
            'Drei Schritte: nach oben, nach oben und nach links.',
          ),
          do: move(6),
          look: [stone(2, 3)],
        },
        {
          say: t(
            'Mia stands on an ace and takes one step up.',
            'Mia steht auf einem Ass und geht einen Schritt nach oben.',
          ),
          auto: [move(10)],
        },
        {
          say: t(
            'Now look at the Owl. It stands on a 4, so it needs a way of exactly four steps.',
            'Schau jetzt auf die Eule. Sie steht auf einer 4, also braucht sie einen Weg mit genau vier Schritten.',
          ),
          look: [stone(3, 3)],
        },
        {
          say: t(
            'Your stone falls when you leave it. Then the Owl has only one way of four steps, and it ends on the 4 in the top row. Three steps take you there. Go!',
            'Dein Stein fällt, wenn du gehst. Dann hat die Eule nur noch einen Weg mit vier Schritten, und der endet auf der 4 oben. Mit drei Schritten bist du vor ihr dort. Los!',
          ),
          do: move(2),
          look: [stone(1, 3)],
        },
        {
          say: t(
            'Mia cannot move and loses the round. Often it is not about your own way, but about closing theirs.',
            'Mia kann nicht ziehen und verliert die Runde. Oft geht es nicht um deinen eigenen Weg, sondern darum, Mias Weg zu versperren.',
          ),
        },
        {
          say: t(
            'One round can be the whole game. In a match you get a point for each stone that still stands, here 7, and the first with 16 wins.',
            'Eine Runde kann das ganze Spiel sein. In einer Partie gibt dir jeder Stein, der noch steht, einen Punkt, hier 7. Wer zuerst 16 hat, gewinnt.',
          ),
        },
      ],
    },
    {
      title: t('Sliding stones', 'Rutschende Steine'),
      scene: t(
        'There is another way to play this. We lay out new stones for it.',
        'Man kann das auch anders spielen. Dafür legen wir neue Steine aus.',
      ),
      start: board('D11 C3 H2 S1 C1 D2 D4 H3 S3 H1 H11 S2 C2 H4 D1 D3', [0, 10], { shift: true }),
      steps: [
        {
          say: t(
            'In this variant, after each move you slide the row or column you stand in. Go to the 3, then choose the arrow down.',
            'In dieser Variante schiebst du nach jedem Zug die Reihe oder Spalte, in der du stehst. Geh auf die 3, dann wähle den Pfeil nach unten.',
          ),
          do: move(1, 'down'),
          look: [
            stone(1, 2),
            `[aria-label="${t('Walk, then slide down', 'Gehen, dann nach unten schieben')}"]`,
          ],
        },
        {
          say: t(
            'The whole column moved. Mia does the same with a row.',
            'Die ganze Spalte hat sich bewegt. Mia macht dasselbe mit einer Reihe.',
          ),
          auto: [move(14, 'left')],
        },
        {
          say: t(
            'The board gets ragged. Over an edge you still come back at the other end of that line, but nobody can jump a gap.',
            'Das Brett wird zackig. Über den Rand kommst du weiter am anderen Ende derselben Linie herein, aber über Lücken kann niemand springen.',
          ),
        },
      ],
    },
    {
      title: t('More players', 'Mehr Spieler'),
      names: ['You', 'Mia', 'Ben', 'Kim'],
      kit: {
        groups: [
          {
            name: t('The board', 'Das Brett'),
            cards: SUITS.flatMap((suit) =>
              [1, 1, 2, 2, 3, 3, 4, 4, 11].map((rank, i) => ({
                id: `${suit}-${rank}-${i}`,
                rank,
                suit,
              })),
            ),
          },
        ],
        steps: [
          {
            say: t(
              'Two more friends join, and they need a bigger board. So we take a second deck: every ace, 2, 3 and 4 of both, and four Jacks.',
              'Zwei Freunde kommen dazu und brauchen ein größeres Brett. Also nehmen wir ein zweites Deck: alle Asse, 2, 3 und 4 aus beiden und vier Buben.',
            ),
          },
          {
            say: t(
              'That makes 36 cards, laid out six by six.',
              'Das sind 36 Karten, ausgelegt sechs mal sechs.',
            ),
          },
        ],
      },
      start: crowd,
      steps: [
        {
          say: t(
            'Three or four players take the big board, six by six. Two can choose it as well.',
            'Drei oder vier Spieler nehmen das große Brett, sechs mal sechs. Zu zweit könnt ihr es auch wählen.',
          ),
        },
        {
          say: t(
            'And this is a free start: the Jacks are gone, and everyone chooses a stone to begin on. Take the lit one.',
            'Und das ist ein freier Start: Die Buben fehlen, und jeder sucht sich seinen ersten Stein aus. Nimm den leuchtenden.',
          ),
          do: { type: 'start', tile: 14 },
          look: [stone(3, 3)],
        },
        {
          say: t('The others choose too.', 'Die anderen wählen auch.'),
          auto: [
            { type: 'start', tile: 9 },
            { type: 'start', tile: 27 },
            { type: 'start', tile: 32 },
          ],
        },
        {
          say: t(
            'Whoever cannot move is out, and the last one standing wins. In a match everyone begins one round.',
            'Wer nicht mehr ziehen kann, ist raus, und wer als Letzter übrig bleibt, gewinnt. In einer Partie beginnt jeder eine Runde.',
          ),
        },
        {
          say: t(
            'Then the first one out gets nothing, the next one a point, and so on. The points of all rounds decide.',
            'Wer zuerst ausscheidet, bekommt nichts, der Nächste einen Punkt, und so weiter. Die Punkte aller Runden entscheiden.',
          ),
        },
      ],
    },
  ])
