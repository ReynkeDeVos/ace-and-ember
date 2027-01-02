import { collapsi, SIMPLE, type CollapsiAction, type CollapsiState } from '#/games/collapsi'
import { t } from '#/lib/language'

import { deal } from './cards'
import { FOUR, teach } from './lesson'

const stone = (row: number, column: number) =>
  `[aria-label$="${t(`row ${row}, column ${column}`, `Reihe ${row}, Spalte ${column}`)}"]`
const move = (tile: number): CollapsiAction => ({ type: 'move', tile, shift: null })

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
              'The 16 cards are shuffled and laid face up in four rows of four. Each card is a stone. Trap your opponent Mia so that she has no legal move.',
              'Die 16 Karten werden gemischt und offen in vier Reihen zu je vier ausgelegt. Jede Karte ist ein Stein. Versperre deiner Gegnerin Mia alle Wege, um zu gewinnen.',
            ),
          },
        ],
      },
      start: () => ({
        ...collapsi.create(1, 2, SIMPLE),
        pawns: [0, 4],
        tiles: deal('H11 D2 D4 C3 D11 C2 H3 D1 S2 H1 H4 H2 S3 C1 S1 D3').map((card, i) => ({
          card,
          row: Math.floor(i / 4),
          col: i % 4,
          down: false,
        })),
      }),
      steps: [
        {
          say: t(
            'You go first today. Against the computer, chance decides who begins. With friends you take turns, so everybody gets to go first.',
            'Heute fängst du an. Gegen den Computer entscheidet der Zufall, wer beginnt. Mit Freunden wechselt ihr euch ab, so ist jeder mal zuerst dran.',
          ),
        },
        {
          say: t(
            'Both pawns start on a Jack. Reading from the top left, whoever begins gets the first one, so your Fox stands there. Mia’s Owl stands on the other.',
            'Beide Figuren starten auf einem Buben. Von oben links aus gelesen gehört der erste dem, der anfängt. Dort steht dein Fuchs, auf dem anderen Mias Eule.',
          ),
          look: [stone(1, 1), stone(2, 1)],
        },
        {
          say: t(
            'The stone under you sets the exact number of steps. A Jack counts as 1. You can go up, down, left or right.',
            'Der Stein unter dir gibt die genaue Schrittzahl vor. Ein Bube zählt 1. Du darfst nach oben, unten, links oder rechts gehen.',
          ),
          look: [stone(1, 1)],
        },
        {
          say: t(
            'One step up takes you over the edge and back in at the bottom of the same column. Tap the 3 at the bottom left.',
            'Ein Schritt nach oben führt über den Rand und unten in derselben Spalte wieder aufs Brett. Tippe auf die 3 unten links.',
          ),
          do: move(12),
          look: [stone(4, 1)],
        },
        {
          say: t(
            'You take turns. Mia moved one step right from her Jack. Only the stone you start each move on collapses, and nobody can cross that gap.',
            'Ihr zieht abwechselnd. Mia ist vom Buben einen Schritt nach rechts gegangen. Es fällt nur der Stein, von dem ihr losgeht. Über die Lücke kommt niemand mehr.',
          ),
          auto: [move(5)],
        },
        {
          say: t(
            'Your 3 means exactly three steps. To reach the 2 above you, turn corners. Tap the 2 and watch the Fox go right, up and left.',
            'Deine 3 verlangt genau drei Schritte. Zur 2 direkt über dir kommst du, wenn du abbiegst. Tippe auf die 2 und folge dem Fuchs nach rechts, oben und links.',
          ),
          do: move(8),
          look: [stone(3, 1)],
        },
        {
          say: t(
            'Mia’s 2 gave her two steps. She went up twice, over the top edge to the 1 at the bottom.',
            'Mia stand auf einer 2. Sie ist zwei Schritte nach oben gegangen, über den Rand zur 1 in der untersten Reihe.',
          ),
          auto: [move(13)],
        },
        {
          say: t(
            'You may step on each stone only once in a move. The stone you start from already counts, so you can’t come back to it.',
            'Jeden Stein darfst du pro Zug nur einmal betreten. Auch dein Startstein zählt schon mit, du kommst also nicht auf ihn zurück.',
          ),
        },
        {
          say: t(
            'You may walk over a stone with another player on it. You just can’t stop there.',
            'Über den Stein einer anderen Figur darfst du laufen. Nur stehen bleiben darfst du dort nicht.',
          ),
        },
        {
          say: t(
            'Your 2 gives you two steps. Tap the 3 at the bottom right. The Fox crosses the left edge, then goes down.',
            'Du stehst auf einer 2. Tippe auf die 3 unten rechts. Der Fuchs geht einen Schritt über den linken Rand und einen nach unten.',
          ),
          do: move(15),
          look: [stone(4, 4)],
        },
        {
          say: t(
            'An ace is shown as 1. Mia took one step to the right, onto another 1.',
            'Ein Ass siehst du als 1. Mia ist einen Schritt nach rechts auf die nächste 1 gegangen.',
          ),
          auto: [move(14)],
        },
      ],
    },
    {
      title: t('The last stone', 'Der letzte Stein'),
      steps: [
        {
          say: t(
            'Each of you has moved three times. That leaves six gaps. Tap Mia’s Owl any time to see where she could go, and cut off her path.',
            'Ihr seid je dreimal gezogen. Das macht sechs Lücken. Tippe auf Mias Eule, dann siehst du, wohin sie gehen könnte. Schneide ihr den Weg ab!',
          ),
        },
        {
          say: t(
            'Your 3 takes you up, up and left to the 3 in the second row. Tap that 3.',
            'Von deiner 3 kommst du mit zwei Schritten nach oben und einem nach links auf die 3 in der zweiten Reihe. Tippe auf diese 3.',
          ),
          do: move(6),
          look: [stone(2, 3)],
        },
        {
          say: t(
            'Mia stood on an ace and took one step up.',
            'Mia stand auf einem Ass und ist einen Schritt nach oben gegangen.',
          ),
          auto: [move(10)],
        },
        {
          say: t(
            'Mia’s Owl needs exactly four steps from her 4. Once your 3 falls, her only way goes right, up, up and left to the 4 in the top row.',
            'Mias Eule braucht von ihrer 4 genau vier Schritte. Fällt deine 3 weg, bleibt ihr nur ein Weg. Er führt nach rechts, hoch, hoch und links zur 4 in der ersten Reihe.',
          ),
          look: [stone(3, 3), stone(1, 3)],
        },
        {
          say: t(
            'Get there first! Three steps from your 3, right, up and left, lead to that 4. Tap it to stand in Mia’s only way.',
            'Sei schneller! Von deiner 3 kommst du mit drei Schritten nach rechts, oben und links auch zu dieser 4. Tippe sie an und besetze Mias einziges Ziel.',
          ),
          do: move(2),
          look: [stone(1, 3)],
        },
        {
          say: t(
            'Look at Mia’s only way, the glowing one. It ends on your Fox, and nobody may stop on a taken stone. She can’t move any more, so you win!',
            'Schau auf Mias einzigen Weg, er leuchtet. Er endet auf deinem Fuchs, und dort darf Mia nicht stehen bleiben. Mia kann nicht mehr ziehen, also gewinnst du!',
          ),
          look: [stone(3, 3), stone(3, 4), stone(2, 4), stone(1, 4), stone(1, 3)],
        },
        {
          say: t(
            'Nine moves took away nine of the 16 stones. So a round is always over soon: the fewer stones, the fewer ways are left.',
            'Nach neun Zügen sind neun der 16 Steine weg. Eine Runde ist also immer schnell vorbei: je weniger Steine, desto weniger Wege.',
          ),
        },
      ],
    },
    {
      title: t('Variants', 'Varianten'),
      topic: 'variants',
      scene: t(
        'I’ll lay out a new board. It has two variants at once: a free start and sliding stones.',
        'Ich lege ein neues Brett aus. Darauf gelten gleich zwei Varianten: freier Start und rutschende Steine.',
      ),
      start: () => ({
        ...collapsi.create(1, 2, { ...SIMPLE, choice: true, shift: true }),
        tiles: deal('H2 C1 D3 H11 S3 D2 H1 D4 S1 D11 C2 H3 H4 C3 S2 D1').map((card, i) => ({
          card,
          row: Math.floor(i / 4),
          col: i % 4,
          down: card.rank === 11,
        })),
      }),
      steps: [
        {
          say: t(
            'With a free start, all Jacks fall away before play. You take turns choosing a stone to start on. Tap the 2 in the second row.',
            'Beim freien Start fallen alle Buben schon vorher weg. Ihr sucht euch reihum einen Startstein aus. Tippe auf die 2 in der zweiten Reihe.',
          ),
          do: { type: 'start', tile: 5 },
          look: [stone(2, 2)],
        },
        {
          say: t(
            'Mia chose the 3 at the end of the third row.',
            'Mia hat sich die 3 am Ende der dritten Reihe ausgesucht.',
          ),
          auto: [{ type: 'start', tile: 11 }],
        },
        {
          say: t(
            'With sliding stones, you also slide the row or column you land in by one space. Tap the 2 in the third row, then the arrow to the right.',
            'Mit rutschenden Steinen schiebst du nach dem Gehen die Reihe oder Spalte deines Zielsteins um ein Feld. Tippe auf die 2 in der dritten Reihe, dann auf den Pfeil nach rechts.',
          ),
          do: { type: 'move', tile: 10, shift: 'right' },
          look: [
            stone(3, 3),
            `[aria-label="${t('Walk, then slide right', 'Gehen, dann nach rechts schieben')}"]`,
          ],
        },
        {
          say: t(
            'The whole third row has moved, and both of you with it. That can open new ways or close them.',
            'Die ganze dritte Reihe ist gerutscht, und ihr beide mit. So können Wege aufgehen oder verschwinden.',
          ),
        },
        {
          say: t(
            'Mia walked three steps, over your stone, to the 1 in the second row. Then she slid that column down.',
            'Mia ist drei Schritte gegangen, über deinen Stein hinweg, zur 1 in der zweiten Reihe. Dann hat sie deren Spalte nach unten geschoben.',
          ),
          auto: [{ type: 'move', tile: 6, shift: 'down' }],
        },
        {
          say: t(
            'You can also play a match to 16 points. After each round the winner gets 1 point for every stone still standing, and the other player begins the next one.',
            'Ihr könnt auch eine Partie bis 16 Punkte spielen. Wer eine Runde gewinnt, bekommt 1 Punkt für jeden Stein, der noch steht. Danach fängt die andere Person an.',
          ),
        },
      ],
    },
    {
      title: t('With three or four', 'Zu dritt oder viert'),
      topic: 'group',
      names: FOUR,
      scene: t(
        'I’ll lay out the big board for you, Mia, Ben and Kim. You have all made five moves already, so we join in where it gets exciting.',
        'Ich lege das große Brett für dich, Mia, Ben und Kim aus. Ihr seid alle schon fünfmal gezogen, so steigen wir ein, wo es spannend wird.',
      ),
      start: () => {
        const board = collapsi.create(1, 4, { ...SIMPLE, match: true })
        const fallen = new Set([
          0, 1, 2, 7, 10, 11, 12, 13, 16, 19, 20, 21, 22, 24, 26, 28, 29, 30, 31, 35,
        ])
        const seen = new Set<string>()
        return {
          ...board,
          pawns: [5, 8, 15, 17],
          tiles: deal(
            'D2 D3 D4 C2 C1 H4 H1 H11 S2 D1 S4 C1 H3 S3 C4 D2 S1 H1 S4 C2 C11 C3 D11 C3 S3 C4 H2 H3 D4 S2 D1 H2 S1 D3 H4 S11',
          ).map((card, i) => {
            // Two decks, so most cards are there twice.
            const twin = seen.has(card.id)
            seen.add(card.id)
            return {
              card: twin ? { ...card, id: `${card.id}-b` } : card,
              row: Math.floor(i / 6),
              col: i % 6,
              down: fallen.has(i),
            }
          }),
        }
      },
      steps: [
        {
          say: t(
            'This board has six rows of six: aces through 4s from two decks and four Jacks. You are the Fox, Mia is the Owl, Ben the Frog and Kim the Hedgehog.',
            'Hier liegen sechs mal sechs Steine: Asse bis Vieren aus zwei Decks und vier Buben. Du bist der Fuchs, Mia ist die Eule, Ben der Frosch und Kim der Igel.',
          ),
          look: [stone(1, 6), stone(2, 3), stone(3, 4), stone(3, 6)],
        },
        {
          say: t(
            'Whoever gets stuck drops out, and the last one wins. Mia’s only way ends on the 2 in the top row. Four steps take you there too, so tap that 2.',
            'Wer feststeckt, scheidet aus. Wer übrig bleibt, gewinnt. Mias einziger Weg endet auf der 2 in der ersten Reihe. Mit vier Schritten bist du auch dort: Tippe sie an.',
          ),
          do: move(3),
          look: [stone(1, 4)],
        },
        {
          say: t(
            'Mia has nowhere to go and is the first to drop out. In a match that scores 0. Her Owl leaves the board, but her stone stays.',
            'Mia kommt nicht mehr weiter und scheidet als Erste aus. In einer Partie gibt das 0 Punkte. Ihre Eule verlässt das Brett, aber ihr Stein bleibt liegen.',
          ),
          look: [stone(2, 3)],
        },
        {
          say: [
            t(
              'Ben walked two steps, to the 2 that Mia had stood on.',
              'Ben ist zwei Schritte gegangen, auf die 2, auf der Mia stand.',
            ),
            t(
              'Kim could only take one step down, to the 3.',
              'Kim konnte nur einen Schritt nach unten gehen, auf die 3.',
            ),
          ],
          auto: [move(8), move(23)],
        },
        {
          say: t(
            'Ben’s only way leads to your stone, and that falls as soon as you leave it. Go up twice, over the edge, to the 3 in the fifth row.',
            'Bens einziger Weg führt zu deinem Stein, und der fällt weg, sobald du gehst. Geh zweimal nach oben, über den Rand, zur 3 in der fünften Reihe.',
          ),
          do: move(27),
          look: [stone(5, 4)],
        },
        {
          say: t(
            'Now Ben is stuck and scores 1. There are only gaps within three steps of Kim, so Kim is out next and scores 2. You are the last one left and score 3.',
            'Jetzt steckt Ben fest und bekommt 1 Punkt. Auch Kim kommt keine drei Schritte weit, scheidet als Nächstes aus und bekommt 2. Du bleibst übrig und bekommst 3.',
          ),
        },
        {
          say: t(
            'To be fair, everybody begins one round of a match. The highest total wins, and a tie means one more round. Two players may choose the big board as well.',
            'Damit es gerecht ist, fängt in einer Partie jede Person einmal an. Die höchste Summe gewinnt, bei Gleichstand folgt noch eine Runde. Das große Brett geht auch zu zweit.',
          ),
        },
      ],
    },
  ])
