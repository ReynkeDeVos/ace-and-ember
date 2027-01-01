import { collapsi, SIMPLE, type CollapsiAction, type CollapsiState } from '#/games/collapsi'
import { t } from '#/lib/language'

import { deal } from './cards'
import { teach } from './lesson'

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
            'You have the first seat, so you start this round. Your Fox gets the first Jack reading from the top left. Mia’s Owl gets the other one.',
            'Du hast den ersten Platz am Tisch und beginnst deshalb die erste Runde. Dein Fuchs bekommt von oben links aus den ersten Buben. Mias Eule steht auf dem anderen.',
          ),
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
            'Only the stone you start each move on collapses. Nobody can cross that gap. You take turns, so watch Mia move one step right from her Jack.',
            'Bei jedem Zug fällt nur der Stein weg, von dem du losgehst. Über die Lücke kommt niemand mehr. Ihr zieht abwechselnd, also geht Mia jetzt vom Buben einen Schritt nach rechts.',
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
            'Mia’s 2 gives her two steps. Watch her go up twice, over the top edge to the 1 at the bottom.',
            'Mia steht auf einer 2. Achte auf ihre zwei Schritte nach oben, über den Rand zur 1 in der untersten Reihe.',
          ),
          auto: [move(13)],
        },
        {
          say: t(
            'You may pass through a stone with another player on it, but you can’t stop there. Never visit a stone twice in the same move.',
            'Du darfst über einen besetzten Stein laufen, aber nicht darauf stehen bleiben. In einem Zug darfst du keinen Stein zweimal betreten.',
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
            'An ace is shown as 1. Watch Mia take one step to the right, onto another 1.',
            'Ein Ass siehst du als 1. Achte darauf, wie Mia einen Schritt nach rechts auf die nächste 1 geht.',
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
            'Each of you has moved three times. That leaves six gaps, one for each move. Look for ways to cut off Mia’s path.',
            'Ihr seid je dreimal gezogen. Das macht sechs Lücken, eine pro Zug. Schau jetzt, wo du Mia den Weg abschneiden kannst.',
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
            'Mia stands on an ace and takes one step up.',
            'Mia steht auf einem Ass und geht einen Schritt nach oben.',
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
            'Mia’s only way ends on your Fox, and nobody may stop on a taken stone. She can’t move any more, so you win!',
            'Mias einziger Weg endet auf deinem Fuchs, und auf einem besetzten Stein darf niemand stehen bleiben. Mia kann nicht mehr ziehen, also gewinnst du!',
          ),
        },
        {
          say: t(
            'Nine moves took away nine of the 16 stones, leaving 7 standing. In a two-player match that gives 1 point per standing stone, so 7 for you and 0 for Mia.',
            'Nach neun Zügen fehlen neun der 16 Steine, 7 stehen noch. In einer Partie zu zweit bringt jeder übrige Stein 1 Punkt, hier also 7 für dich und 0 für Mia.',
          ),
        },
        {
          say: t(
            'You can play just one round or a match to 16 points. In a match you take turns starting each round. Mia would go first next time.',
            'Ihr könnt eine einzelne Runde oder eine Partie bis 16 Punkte spielen. In einer Partie wechselt ihr euch beim Start ab. Nächstes Mal wäre Mia zuerst dran.',
          ),
        },
        {
          say: t(
            'With sliding stones, you also slide the row or column you land in by one space. Anyone standing on it moves too.',
            'Mit rutschenden Steinen verschiebst du nach jedem Zug die Reihe oder Spalte deines Zielsteins um ein Feld. Alle Figuren darauf rutschen mit.',
          ),
        },
        {
          say: t(
            'With a free start, all Jacks fall away before play. Take turns choosing a free starting stone instead.',
            'Beim freien Start fallen alle Buben schon vor dem ersten Zug weg. Ihr sucht euch reihum einen freien Startstein aus.',
          ),
        },
        {
          say: t(
            'Three or four players need six rows of six stones. Two can choose that board too. It uses aces through 4s from two decks and four Jacks.',
            'Zu dritt oder viert spielt ihr auf sechs mal sechs Steinen, zu zweit auf Wunsch auch. Dafür braucht ihr alle Asse bis Vieren aus zwei Decks und vier Buben.',
          ),
        },
        {
          say: t(
            'With three or four, whoever gets stuck drops out. In a match the first out scores 0, the next 1, then 2 and so on. Everyone starts one round and the highest total wins.',
            'Zu dritt oder viert scheidest du aus, wenn du feststeckst. Wer zuerst ausscheidet, bekommt 0 Punkte, danach gibt es 1, 2 und so weiter. Alle beginnen einmal, die Summe zählt.',
          ),
        },
      ],
    },
  ])
