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
              'You start with all 13 spades. Each pays for one use of your shovel.',
              'Du startest mit allen 13 Pik-Karten. Jede steht für einen Spaten, den du einmal ausgeben kannst.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Clubs are soil, hearts are rock and diamonds are treasure. Dig out all 13 diamonds and get back to the surface.',
              'Kreuz ist Erde, Herz ist Fels und Karo ist der Schatz. Grabe alle 13 Karokarten aus und komm zurück an die Oberfläche.',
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
            'You start above the ground, so you can reach any card in the open top row. A cleared space becomes part of your tunnel.',
            'Du startest an der Oberfläche. Deshalb erreichst du jede Karte in der offenen obersten Reihe. Jede Stelle, die du freiräumst, wird Teil deines Gangs.',
          ),
        },
        {
          say: t(
            'Clubs are soil, so they cost no spades to clear. Tap the 4 of Clubs and clear it.',
            'Kreuz ist Erde. Du kannst sie kostenlos wegräumen. Tippe auf die Kreuz-4 und räum sie weg.',
          ),
          do: clear(1, 1),
          look: [place(1, 1)],
        },
        {
          say: t(
            'The 4 is set aside to fill holes later. The gap lets you reach the face-down card below. Turn it over.',
            'Die 4 liegt zum Füllen bereit. Durch die Lücke erreichst du die verdeckte Karte darunter. Decke sie auf.',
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
            'The 7 now covers the 4 in your supply. From anywhere in the tunnel you can reach up, down, left or right. Turn over the card on the right.',
            'Zum Füllen liegt jetzt die 7 auf der 4. Von jeder Stelle im Gang aus erreichst du die Karten oben, unten, links und rechts. Decke die Karte rechts auf.',
          ),
          do: dig(2, 2),
          look: [place(2, 2)],
        },
        {
          say: t(
            'Hearts are rock. Turning over the 3 cost 1 spade, leaving 12. Clearing it would cost 1 more.',
            'Herz ist Fels. Das Aufdecken der 3 hat dich 1 Spaten gekostet, also bleiben 12. Das Wegräumen würde noch 1 kosten.',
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
            'The 10 of Diamonds is treasure. Take it for free. It will count as the first of 13 diamonds.',
            'Die Karo-10 ist ein Schatz. Nimm sie kostenlos. Damit hast du die erste von 13 Karokarten.',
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
            'A probe costs 1 spade. It opens up to two cards in a straight line, with no extra cost for rock. Tap the card to the right of your tunnel and probe right.',
            'Sondieren kostet 1 Spaten und deckt bis zu zwei Karten in gerader Linie auf. Fels kostet dabei nichts extra. Tippe rechts neben den Gang und sondiere nach rechts.',
          ),
          do: { type: 'probe', from: at(3, 1), direction: 'right' },
          look: [place(3, 2)],
        },
        {
          say: t(
            'The probe left you 11 spades and revealed a trap safely. An open trap goes off if two neighbours are clear. Only up, down, left and right count.',
            'Nach der Sonde bleiben 11 Spaten. Die Falle liegt offen und löst erst aus, wenn zwei Nachbarfelder frei sind. Nur oben, unten, links und rechts zählen.',
          ),
          look: [place(3, 3)],
        },
        {
          say: t(
            'The trap has no gaps beside it yet. Take the 3 of Diamonds to make the first gap.',
            'Direkt neben der Falle ist noch keine Stelle frei. Nimm die Karo-3, dann entsteht die erste Lücke.',
          ),
          do: clear(3, 2),
          look: [place(3, 2)],
        },
        {
          say: t(
            'Watch the tunnel grow along the row below. Turning over diamonds and taking them costs nothing. Keep an eye on the space just under the trap.',
            'Achte auf den Gang in der Reihe darunter. Karokarten aufzudecken und zu nehmen kostet nichts. Behalte das Feld direkt unter der Falle im Blick.',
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
            'Fill the gap left of the trap for 1 spade. You use the last soil you cleared, the 7 of Clubs. Only when you have no soil left do you use rock.',
            'Schütte die Lücke links der Falle für 1 Spaten zu. Du nimmst die zuletzt entfernte Erde, also die Kreuz-7. Nur wenn du keine Erde mehr hast, nimmst du Fels.',
          ),
          do: { type: 'fill', cell: at(3, 2), stay: at(4, 2) },
          look: [place(3, 2), '[data-spot="fill"]'],
        },
        {
          say: t(
            'The 7 closed the gap, leaving 10 spades. Take the Jack below the trap. That will be the only gap next to it.',
            'Die 7 schließt die Lücke. Dir bleiben 10 Spaten. Nimm den Buben unter der Falle, dann ist nur dort eine Stelle neben ihr frei.',
          ),
          do: clear(4, 3),
          look: [place(4, 3)],
        },
        {
          say: t(
            'You can never clear a trap. Watch the probe go down for 1 spade, then follow the tunnel down the middle.',
            'Die Falle selbst kannst du nie wegräumen. Achte auf die Sonde nach unten für 1 Spaten und folge dann dem Gang in der Mitte.',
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
            'Three more diamonds bring you to 8. You have 9 spades left. Probe to the left from the middle of row 6 to check for the other trap.',
            'Drei weitere Karokarten ergeben 8. Du hast noch 9 Spaten. Sondiere von der Mitte der sechsten Reihe nach links, um nach der zweiten Falle zu suchen.',
          ),
          do: { type: 'probe', from: at(6, 3), direction: 'left' },
          look: [place(6, 2)],
        },
        {
          say: t(
            'The second trap already has a gap on its right. Both traps are visible now, so you can turn over the card below it without risking another one.',
            'Rechts neben der zweiten Falle ist schon eine Lücke. Jetzt siehst du beide Fallen. Decke die Karte unter der zweiten auf, dort kann keine weitere Falle sein.',
          ),
          do: dig(7, 2),
          look: [place(7, 2)],
        },
        {
          say: t(
            'Taking the 2 now would set off the trap. Fill the gap right of the trap with the 4 for 1 spade. Tap the gap twice to stay below the cut, then confirm.',
            'Die 2 zu nehmen würde die Falle auslösen. Schütte die Lücke rechts der Falle mit der 4 für 1 Spaten zu. Tippe die Lücke zweimal an, um unten zu bleiben, und bestätige.',
          ),
          do: { type: 'fill', cell: at(6, 3), stay: at(7, 3) },
          look: [place(6, 3)],
        },
        {
          say: t(
            'The 4 protects you from the blast. Take the 2 below the trap for your ninth diamond.',
            'Die 4 verhindert, dass die Falle auslöst. Nimm die 2 darunter als neunte Karokarte.',
          ),
          do: clear(7, 2),
          look: [place(7, 2)],
        },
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
            'Tap Trade. One spade costs at least 15 points. Trade the 10 for 10 points and the 3 for 5.',
            'Tippe auf „Tausch“. Ein Spaten kostet mindestens 15 Punkte. Wähle die 10 für 10 Punkte und die 3 für 5 und kauf einen Spaten.',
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
            'You’re back up to 8 spades. Both diamonds still count as found, but you gave up their 15 points. Tens and face cards are worth 10 each, all other diamonds 5.',
            'Jetzt hast du wieder 8 Spaten. Beide Karokarten zählen als gefunden, aber ihre 15 Punkte sind weg. Die 10 und die Bildkarten zählen je 10 Punkte, alle anderen je 5.',
          ),
        },
        {
          say: t(
            'Watch the bottom three rows. With both traps in sight, the tunnel can grow to the right without a probe.',
            'Achte auf die untersten drei Reihen. Weil du beide Fallen siehst, kannst du den Gang ohne Sonde nach rechts verlängern.',
          ),
          auto: [...both(8, 3), ...both(7, 4), ...both(8, 4), ...both(6, 4)],
        },
        {
          say: t(
            'All thirteen! To get home, your tunnel has to reach the surface again. Turn over the card above you.',
            'Alle dreizehn! Für die Heimkehr muss dein Gang wieder bis zur Oberfläche reichen. Decke die Karte über dir auf.',
          ),
          do: dig(5, 4),
          look: [place(5, 4)],
        },
        {
          say: t(
            'The 3 of Clubs is soil. Clear it for free to join the two tunnels. An unbroken path to the top is enough to get home.',
            'Die Kreuz-3 ist Erde. Räume sie kostenlos weg und verbinde die beiden Gänge. Ein durchgehender Weg nach oben reicht für die Heimkehr.',
          ),
          do: clear(5, 4),
          look: [place(5, 4)],
        },
        {
          say: t(
            'Home with all 13 diamonds found! Of the 11 you kept, three face cards give 30 points and eight smaller cards give 40. That’s 70 for treasure.',
            'Zurück mit allen 13 gefundenen Karokarten! Von den 11 behaltenen Karten bringen drei Bildkarten 30 Punkte und acht kleine Karten 40. Das sind 70 Punkte für Schätze.',
          ),
        },
        {
          say: t(
            'You get 100 points for coming home and 2 for each of your 8 unused spades. That makes 100 + 70 + 16 = 186 points.',
            'Für die Heimkehr bekommst du 100 Punkte und für jeden deiner 8 übrigen Spaten 2. Zusammen sind das 100 + 70 + 16 = 186 Punkte.',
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
