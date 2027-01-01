import { cardsOf, joker, range } from '#/games/cards'
import { COLS, SPADES, SURFACE, type TreasureAction, type TreasureState } from '#/games/treasure'
import { t } from '#/lib/language'

import { one } from './cards'
import { teach } from './lesson'

/** The ground from the top. A small letter lies face down. */
const GROUND = [
  'C4 H6 C9 H2 C12',
  'c7 h3 c5 h9 h11',
  'd10 d3 j c2 h7',
  'd4 d7 d11 c8 h10',
  'h8 c6 d5 c3 h4',
  'h5 k d8 d9 c13',
  'c10 d2 d13 d6 h12',
  'h1 c1 d12 d1 h13',
]
const at = (row: number, column: number) => (row - 1) * COLS + column - 1
const place = (row: number, column: number) =>
  `[aria-label$="${t(`row ${row}, column ${column}`, `Reihe ${row}, Spalte ${column}`)}"]`
const dig = (row: number, column: number): TreasureAction => ({
  type: 'dig',
  cell: at(row, column),
})
const clear = (row: number, column: number): TreasureAction => ({
  type: 'clear',
  cell: at(row, column),
})
const both = (row: number, column: number) => [dig(row, column), clear(row, column)]

/** One dig, from the first shovel to the way back up. */
export const lesson = () =>
  teach<TreasureState, TreasureAction>('treasure', [
    {
      title: t('Digging', 'Graben'),
      kit: {
        groups: [
          { name: t('Your spades', 'Deine Spaten'), cards: cardsOf(range(1, 13), ['spades']) },
          { name: t('Soil', 'Erde'), cards: cardsOf([...range(1, 10), 12, 13], ['clubs']) },
          { name: t('Rock', 'Fels'), cards: cardsOf(range(1, 13), ['hearts']) },
          { name: t('Treasure', 'Schätze'), cards: cardsOf(range(1, 13), ['diamonds']) },
          { name: t('Traps', 'Fallen'), cards: [joker(1), joker(2)] },
          { name: t('In the box', 'In der Schachtel'), cards: cardsOf([11], ['clubs']), out: true },
        ],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards and two Jokers. The suit decides what a card is.',
              'Wir spielen mit einem normalen Deck aus 52 Karten und zwei Jokern. Die Farbe bestimmt, was eine Karte ist.',
            ),
          },
          {
            say: t(
              'All thirteen spades are yours. You pay with them while you dig.',
              'Alle dreizehn Pikkarten sind deine Spaten. Mit ihnen bezahlst du beim Graben.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Everything else is buried. Clubs are soil, hearts are rock, and diamonds are the treasure.',
              'Alles andere liegt vergraben. Kreuz ist Erde, Herz ist Fels, und Karo ist der Schatz.',
            ),
            lit: [1, 2, 3],
          },
          {
            say: t(
              'The two Jokers are traps. One random club, here the Jack, stays in the box. So 40 cards fill the ground.',
              'Die beiden Joker sind Fallen. Eine zufällige Kreuzkarte, hier der Bube, bleibt in der Schachtel. So füllen 40 Karten den Boden.',
            ),
            lit: [4, 5],
          },
          {
            say: t(
              'First we shuffle only clubs and hearts. Ten of them form the two rows at the top, so no treasure and no trap ever lies there.',
              'Zuerst mischen wir nur Kreuz und Herz. Zehn davon bilden die zwei obersten Reihen. Dort liegt also nie ein Schatz und nie eine Falle.',
            ),
            lit: [1, 2],
          },
          {
            say: t(
              'Then we shuffle the other clubs and hearts with all diamonds. They fill the six rows below.',
              'Dann mischen wir die übrigen Kreuz und Herz mit allen Karokarten. Sie füllen die sechs Reihen darunter.',
            ),
            lit: [1, 2, 3],
          },
          {
            say: t(
              'The two traps hide somewhere among them, from the third row down. Only the two lowest corners are always safe.',
              'Die zwei Fallen stecken irgendwo dazwischen, ab der dritten Reihe. Nur die beiden untersten Ecken sind immer sicher.',
            ),
            lit: [4],
          },
        ],
      },
      start: () => ({
        v: 1,
        grid: GROUND.join(' ')
          .split(' ')
          .map((name) => ({ card: one(name.toUpperCase()), open: name === name.toUpperCase() })),
        at: SURFACE,
        spades: SPADES,
        clubs: [],
        hearts: [],
        diamonds: [],
        skull: 'none',
        traded: [],
        phase: 'playing',
        end: null,
        trap: null,
      }),
      steps: [
        {
          say: t(
            'This is the ground, and only its first row is open. Dig out all thirteen diamonds and come back up. Your spades have to be enough.',
            'Das ist der Boden, und nur die erste Reihe liegt offen. Grabe alle dreizehn Karokarten aus und komm wieder hoch. Dafür müssen deine Spaten reichen.',
          ),
        },
        {
          say: t(
            'Clearing soil is free. Clear the 4.',
            'Erde wegzuräumen kostet nichts. Räume die 4 weg.',
          ),
          do: clear(1, 1),
          look: [place(1, 1)],
        },
        {
          say: t(
            'Now you reach the closed card below. Turn it over.',
            'Jetzt erreichst du die verdeckte Karte darunter. Decke sie auf.',
          ),
          do: dig(2, 1),
          look: [place(2, 1)],
        },
        {
          say: t('Soil again. Clear it.', 'Wieder Erde. Räume sie weg.'),
          do: clear(2, 1),
          look: [place(2, 1)],
        },
        {
          say: t(
            'You reach every card beside your tunnel, also to the side. Turn over this one.',
            'Du erreichst jede Karte neben deinem Gang, auch zur Seite. Decke diese auf.',
          ),
          do: dig(2, 2),
          look: [place(2, 2)],
        },
        {
          say: t(
            'Hearts are rock. It lay face down, so turning it over has already cost you a spade. Clearing it costs another one, two in all.',
            'Herz ist Fels. Er lag verdeckt, darum hat schon das Aufdecken einen Spaten gekostet. Das Wegräumen kostet noch einen, zusammen also zwei.',
          ),
          look: [place(2, 2)],
        },
        {
          say: t(
            'The 6 above lay open from the start. There you only pay for clearing it, so one spade.',
            'Die 6 darüber lag von Anfang an offen. Bei ihr zahlst du nur das Wegräumen, also einen Spaten.',
          ),
          look: [place(1, 2)],
        },
        {
          say: t(
            'Leave both, and dig down instead.',
            'Lass beide liegen und grab stattdessen nach unten.',
          ),
          do: dig(3, 1),
          look: [place(3, 1)],
        },
        {
          say: t(
            'A diamond! Treasure costs nothing. Take it.',
            'Ein Karo! Schätze kosten nichts. Nimm es.',
          ),
          do: clear(3, 1),
          look: [place(3, 1)],
        },
      ],
    },
    {
      title: t('Traps', 'Fallen'),
      steps: [
        {
          say: t(
            'From the third row down it gets dangerous. Two traps hide there, but never in the two lowest corners. Turn one over, and the dig is over.',
            'Ab der dritten Reihe wird es gefährlich. Dort lauern zwei Fallen, aber nie in den untersten Ecken. Deckst du eine auf, ist die Grabung vorbei.',
          ),
        },
        {
          say: t(
            'A probe is safe. For one spade it opens the next two cards in a straight line, and rock costs nothing extra. Probe to the right.',
            'Sondieren ist sicher: Für einen Spaten siehst du die nächsten zwei Karten in gerader Linie, und Fels kostet dabei nichts extra. Sondiere nach rechts.',
          ),
          do: { type: 'probe', from: at(3, 1), direction: 'right' },
          look: [place(3, 2)],
        },
        {
          say: t(
            'There it is! An open trap only waits. It goes off once two places right beside it are cleared: above, below, left or right.',
            'Da ist sie! Eine offene Falle wartet nur. Sie löst erst aus, wenn zwei Stellen direkt neben ihr frei sind: oben, unten, links oder rechts.',
          ),
          look: [place(3, 3)],
        },
        {
          say: t(
            'One place is allowed, so take the diamond beside it.',
            'Eine Stelle ist erlaubt, also nimm das Karo daneben.',
          ),
          do: clear(3, 2),
          look: [place(3, 2)],
        },
        {
          say: t(
            'You dig on below, and find even more.',
            'Du gräbst darunter weiter und findest noch mehr.',
          ),
          auto: [...both(4, 1), ...both(4, 2), dig(4, 3)],
        },
        {
          say: t(
            'Stop! This diamond lies right under the trap. Taking it would clear a second place, and the trap would go off.',
            'Halt! Dieses Karo liegt direkt unter der Falle. Nimmst du es, ist eine zweite Stelle frei, und die Falle löst aus.',
          ),
          look: [place(4, 3), place(3, 3)],
        },
      ],
    },
    {
      title: t('Filling', 'Zuschütten'),
      steps: [
        {
          say: t(
            'So put a card back on its left, for a spade. It is always the soil you cleared last, here the 7 of clubs at the top right. Only without soil you use rock.',
            'Lege also links von ihr eine Karte zurück, für einen Spaten. Es ist immer deine zuletzt weggeräumte Erde, hier die Kreuz 7 oben rechts. Nur ohne Erde nimmst du Fels.',
          ),
          do: { type: 'fill', cell: at(3, 2), stay: at(4, 2) },
          look: [place(3, 2), '[data-spot="fill"]'],
        },
        {
          say: t('Now it is safe. Take the diamond.', 'Jetzt ist es sicher. Nimm das Karo.'),
          do: clear(4, 3),
          look: [place(4, 3)],
        },
        {
          say: t(
            'A trap itself can never be cleared. You probe down and find a good way.',
            'Die Falle selbst lässt sich nie wegräumen. Du sondierst nach unten und findest einen guten Weg.',
          ),
          auto: [
            { type: 'probe', from: at(4, 3), direction: 'down' },
            clear(5, 3),
            clear(6, 3),
            ...both(7, 3),
          ],
        },
        {
          say: t(
            'The other trap still hides somewhere. Probe to the left.',
            'Die andere Falle steckt noch irgendwo. Sondiere nach links.',
          ),
          do: { type: 'probe', from: at(6, 3), direction: 'left' },
          look: [place(6, 2)],
        },
        {
          say: t(
            'There it is, and you have cleared the place on its right. Turn over the card below it.',
            'Da ist sie, und die Stelle rechts von ihr hast du schon freigeräumt. Decke die Karte darunter auf.',
          ),
          do: dig(7, 2),
          look: [place(7, 2)],
        },
        {
          say: t(
            'You want this one too. So fill the tunnel beside the trap. That cuts it in two, and you choose your side: touch it twice to stay below.',
            'Die willst du auch. Schütte also den Gang neben der Falle zu. Das teilt ihn, und du wählst, wo du bleibst: Tippe zweimal, um unten zu bleiben.',
          ),
          do: { type: 'fill', cell: at(6, 3), stay: at(7, 3) },
          look: [place(6, 3)],
        },
        { say: t('And take it.', 'Und nimm sie.'), do: clear(7, 2), look: [place(7, 2)] },
        {
          say: t(
            'You move freely through your tunnel, but the upper part is out of reach now. You have to dig a new way up.',
            'In deinem Gang bewegst du dich frei, aber der obere Teil ist jetzt abgeschnitten. Du musst einen neuen Weg nach oben graben.',
          ),
        },
      ],
    },
    {
      title: t('Coming home', 'Heimkommen'),
      steps: [
        {
          say: t(
            'If you run low, diamonds buy spades: the 10 and court cards are worth 10 points, the others 5. Try it once: 15 points buy one spade.',
            'Werden die Spaten knapp, kannst du mit Karo neue kaufen. Die 10 und die Bildkarten sind 10 Punkte wert, die anderen 5. Probier es: 15 Punkte für einen Spaten.',
          ),
          do: { type: 'trade', cardIds: ['diamonds-10', 'diamonds-3'] },
          look: [
            '[data-spot="trade"]',
            `[aria-label="${t('10 of Diamonds, 10 points', 'Karo 10, 10 Punkte')}"]`,
            `[aria-label="${t('3 of Diamonds, 5 points', 'Karo 3, 5 Punkte')}"]`,
          ],
        },
        {
          say: t(
            'Traded diamonds still count as found. You only lose their points.',
            'Getauschte Karokarten gelten weiter als gefunden. Du verlierst nur ihre Punkte.',
          ),
        },
        {
          say: t('You dig on and find the last ones.', 'Du gräbst weiter und findest die letzten.'),
          auto: [...both(8, 3), ...both(7, 4), ...both(8, 4), ...both(6, 4)],
          fast: true,
        },
        {
          say: t(
            'All thirteen! But you are not home yet. Your tunnel has to reach the surface. Turn over the card above you.',
            'Alle dreizehn! Aber du bist noch nicht zu Hause. Dein Gang muss bis an die Oberfläche reichen. Decke die Karte über dir auf.',
          ),
          do: dig(5, 4),
          look: [place(5, 4)],
        },
        {
          say: t(
            'Only soil. Clear it, and you are back in your old tunnel.',
            'Nur Erde. Räume sie weg, und du bist wieder in deinem alten Gang.',
          ),
          do: clear(5, 4),
          look: [place(5, 4)],
        },
        {
          say: t(
            'You are up, and you have won: 100 points, plus the diamonds you still hold, plus 2 for every spade left.',
            'Du bist oben und hast gewonnen! Das gibt 100 Punkte, dazu den Wert deiner Karokarten und 2 für jeden übrigen Spaten.',
          ),
        },
        {
          say: t(
            'You lose if you turn over a trap, set one off, turn over a rock without a spade, or have no move left.',
            'Du verlierst, wenn du eine Falle aufdeckst oder auslöst, ohne Spaten einen Fels aufdeckst oder keinen Zug mehr hast.',
          ),
        },
        {
          say: t(
            'For a harder dig add the Captain’s Skull before you start. It hides below the second row, and you have to clear it like a rock before you leave.',
            'Schwerer wird es mit dem Schädel des Kapitäns. Er liegt unter der zweiten Reihe, und du musst ihn wie einen Fels wegräumen, bevor du gehst.',
          ),
        },
      ],
    },
  ])
