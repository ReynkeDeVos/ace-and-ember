import { cardsOf, joker, range } from '#/games/cards'
import type { LoopAction, LoopState } from '#/games/loop'
import { t } from '#/lib/language'

import { deal } from './cards'
import { teach } from './lesson'

const LOOK: LoopAction = { type: 'look' }
const WALK_HERE: LoopAction = { type: 'explore', from: 0 }
const WALK_NEXT: LoopAction = { type: 'explore', from: 1 }

/** A small temple with 18 rooms, raided from the first look to the way out. */
export const lesson = () =>
  teach<LoopState, LoopAction>('loop', [
    {
      title: t('Look and walk', 'Umsehen, gehen'),
      kit: {
        groups: [
          { name: t('Jewels', 'Juwelen'), cards: cardsOf([1]) },
          { name: t('Exit', 'Ausgang'), cards: [joker()] },
          { name: t('Loot', 'Beute'), cards: cardsOf(range(2, 10)) },
          { name: t('Traps', 'Fallen'), cards: cardsOf([11, 12, 13]) },
        ],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards and one Joker. Together they build a temple with 53 rooms.',
              'Wir spielen mit einem normalen Deck aus 52 Karten und einem Joker. Zusammen bauen sie einen Tempel mit 53 Räumen.',
            ),
          },
          {
            say: t(
              'The four aces are the jewels you came for.',
              'Die vier Asse sind die Juwelen, für die du gekommen bist.',
            ),
            lit: [0],
          },
          {
            say: t(
              'The cards from 2 to 10 are rooms with loot. Every Jack, Queen and King is a trap.',
              'Die Karten von 2 bis 10 sind Räume mit Beute. Bube, Dame und König sind immer Fallen.',
            ),
            lit: [2, 3],
          },
          {
            say: t(
              'The Joker is the only way out. All cards are shuffled and laid in a ring, face down.',
              'Der Joker ist der einzige Ausgang. Alle Karten werden gemischt und verdeckt in einen Ring gelegt.',
            ),
            lit: [1],
          },
          {
            say: t(
              'You begin on the top card of the ring. Jewels, traps and the exit can lie anywhere, even right beside you.',
              'Du beginnst auf der obersten Karte des Rings. Juwelen, Fallen und der Ausgang können überall liegen, auch direkt neben dir.',
            ),
            lit: [0, 1, 3],
          },
        ],
      },
      start: () => ({
        v: 1,
        temple: deal('D2 D1 S1 S5 S2 D12 C13 J H10 H9 C1 D5 C5 H13 C10 D8 H3 H1').map((card) => ({
          card,
          open: false,
        })),
        notes: [],
        loot: [],
        phase: 'playing',
      }),
      steps: [
        {
          say: t(
            'Here is the ring, and you stand on its top card. Take the four aces, then leave through the exit.',
            'Das ist der Ring, und du stehst auf der obersten Karte. Hol dir alle vier Asse und verlass dann den Tempel durch den Ausgang.',
          ),
        },
        {
          say: t(
            'A real temple has 53 rooms, this small one only 18. It is dark, so look around: that opens your room and the next one.',
            'Ein echter Tempel hat 53 Räume, dieser kleine nur 18. Es ist dunkel, also sieh dich um: Das öffnet deinen Raum und den nächsten.',
          ),
          do: LOOK,
        },
        {
          say: t(
            'An ace, right beside you! But you always walk exactly as many rooms as a number says. You stand on a 2, so walk 2.',
            'Ein Ass, direkt neben dir! Aber du gehst immer genau so viele Räume, wie eine Zahl sagt. Du stehst auf einer 2, also geh 2.',
          ),
          do: WALK_HERE,
        },
        {
          say: t(
            'This room is still closed, so nothing happens. The two rooms you left now wait at the far end of the ring.',
            'Dieser Raum ist noch verdeckt, also passiert nichts. Die zwei Räume, die du verlassen hast, liegen jetzt am anderen Ende des Rings.',
          ),
        },
        {
          say: t('It is dark again. Look around.', 'Es ist wieder dunkel. Sieh dich um.'),
          do: LOOK,
        },
        {
          say: t(
            'You stand on an ace now, but it is not yours yet. You only take a card if it is already open when you land on it.',
            'Du stehst jetzt auf einem Ass, aber es gehört dir noch nicht. Du nimmst eine Karte nur, wenn sie schon offen liegt, bevor du auf ihr landest.',
          ),
        },
        {
          say: t(
            'You may also walk by the number of the next room. Count along the row below: walk 5.',
            'Du darfst auch mit der Zahl des nächsten Raums gehen. Zähl unten in der Reihe mit und geh 5.',
          ),
          do: WALK_NEXT,
        },
      ],
    },
    {
      title: t('Loot', 'Beute'),
      steps: [
        { say: t('Dark again. Look around.', 'Wieder dunkel. Sieh dich um.'), do: LOOK },
        {
          say: t(
            'You found the exit. Remember where it is. You still need the aces, so walk 10.',
            'Du hast den Ausgang gefunden. Merk dir, wo er ist. Die Asse fehlen dir noch, also geh 10.',
          ),
          do: WALK_NEXT,
        },
        { say: t('Look around once more.', 'Sieh dich noch einmal um.'), do: LOOK },
        {
          say: t(
            'You are almost all the way round, and the rooms from the start lie ahead, open. The 2 ends on the first ace. Take it!',
            'Du bist fast einmal herum, und vor dir liegen die offenen Räume vom Anfang. Die 2 führt zum ersten Ass. Hol es dir!',
          ),
          do: WALK_NEXT,
        },
        {
          say: t(
            'An ace is yours. Its card has left the temple, so the ring is now one room shorter.',
            'Ein Ass gehört dir. Seine Karte hat den Tempel verlassen, also ist der Ring jetzt einen Raum kürzer.',
          ),
        },
        {
          say: t('The 5 ends on the exit. Try it.', 'Die 5 führt zum Ausgang. Probier es.'),
          do: WALK_NEXT,
        },
        {
          say: t(
            'It stays shut until you carry all four aces. Landing here too early costs you nothing.',
            'Er bleibt zu, bis du alle vier Asse hast. Zu früh hier zu landen kostet dich aber nichts.',
          ),
        },
        {
          say: t(
            'Walk 10 again. One room is gone, so now it ends on an ace.',
            'Geh noch einmal 10. Ein Raum fehlt jetzt, also landest du diesmal auf einem Ass.',
          ),
          do: WALK_NEXT,
        },
      ],
    },
    {
      title: t('Your notes', 'Deine Notizen'),
      steps: [
        {
          say: t(
            'Two aces. Instead of walking, you can mark the number you stand on. It goes into your notes, and you step into the next room.',
            'Zwei Asse. Statt zu gehen, kannst du dir die Zahl merken, auf der du stehst. Sie kommt in deine Notizen, und du rückst einen Raum weiter.',
          ),
          do: { type: 'mark' },
        },
        {
          say: t(
            'Your notes hold up to three numbers. And the ring is one room shorter again, which changes where every walk ends.',
            'In deine Notizen passen drei Zahlen. Und der Ring ist wieder einen Raum kürzer, also endet jetzt jeder Weg woanders.',
          ),
        },
        {
          say: t('Walk 5 to the exit once more.', 'Geh noch einmal 5 zum Ausgang.'),
          do: WALK_NEXT,
        },
        {
          say: t(
            'And 10 rooms on lies the third ace.',
            'Und 10 Räume weiter liegt das dritte Ass.',
          ),
          do: WALK_NEXT,
        },
        {
          say: t(
            'Only one is left. Mark this 5 as well, you will need it soon.',
            'Nur eines fehlt noch. Merk dir auch diese 5, du brauchst sie bald.',
          ),
          do: { type: 'mark' },
        },
        { say: t('Look around.', 'Sieh dich um.'), do: LOOK },
      ],
    },
    {
      title: t('Traps', 'Fallen'),
      steps: [
        {
          say: t(
            'A Queen! Jacks, Queens and Kings are traps. Landing on an open one ends the raid. And they have no number to walk by.',
            'Eine Dame! Buben, Damen und Könige sind Fallen. Landest du auf einer offenen, ist der Raubzug vorbei. Und eine Zahl zum Gehen haben sie auch nicht.',
          ),
          look: ['[data-place="1"]'],
        },
        {
          say: t(
            'Walking past a trap is safe. So put the 5 from your notes back on top of the temple. Then you stand on it.',
            'An einer Falle vorbeizugehen ist sicher. Leg also die 5 aus deinen Notizen wieder oben auf den Tempel. Dann stehst du auf ihr.',
          ),
          do: { type: 'return', cardId: 'spades-5' },
          look: [
            t(
              '[aria-label="Put the 5 of Spades back on top"]',
              '[aria-label="Pik 5 wieder nach oben legen"]',
            ),
          ],
        },
        {
          say: t(
            'Now the 2 would end right on the Queen. The 5 takes you past her, to the open 10.',
            'Die 2 würde jetzt genau auf der Dame enden. Die 5 bringt dich an ihr vorbei, zur offenen 10.',
          ),
          do: WALK_HERE,
        },
        {
          say: t(
            'Numbers are loot too, and every card counts in the end. But with each number you take, you have one way less to walk.',
            'Auch Zahlen sind Beute, und jede Karte zählt am Ende. Aber mit jeder Zahl, die du mitnimmst, hast du einen Weg weniger.',
          ),
        },
        { say: t('Look around.', 'Sieh dich um.'), do: LOOK },
        {
          say: t(
            'The last ace is right beside you, but there is no 1 to walk by. Put your 2 back on top, and every room lies one step further away.',
            'Das letzte Ass liegt direkt neben dir, aber eine 1 zum Gehen gibt es nicht. Leg deine 2 wieder nach oben, dann liegt jeder Raum einen Schritt weiter weg.',
          ),
          do: { type: 'return', cardId: 'diamonds-2' },
          look: [
            t(
              '[aria-label="Put the 2 of Diamonds back on top"]',
              '[aria-label="Karo 2 wieder nach oben legen"]',
            ),
          ],
        },
        {
          say: t('And now the 2 ends exactly on the ace.', 'Und jetzt führt die 2 genau zum Ass.'),
          do: WALK_HERE,
        },
        {
          say: t(
            'All four! That is the whole art: notes shift the ring until a walk ends where you want it to.',
            'Alle vier! Das ist die ganze Kunst: Mit Notizen verschiebst du den Ring, bis ein Weg dort endet, wo du hinwillst.',
          ),
        },
      ],
    },
    {
      title: t('The exit', 'Der Ausgang'),
      steps: [
        { say: t('Now get out. Look around.', 'Jetzt nichts wie raus. Sieh dich um.'), do: LOOK },
        {
          say: t(
            'The exit is far away. Walk 5 to get closer.',
            'Der Ausgang ist weit weg. Geh 5, um näher zu kommen.',
          ),
          do: WALK_HERE,
        },
        { say: t('And look around.', 'Und sieh dich um.'), do: LOOK },
        {
          say: t(
            'There is a 5 beside you, and the exit is five rooms ahead. You have to land on it exactly. Go!',
            'Neben dir liegt eine 5, und der Ausgang ist fünf Räume entfernt. Du musst genau auf ihm landen. Los!',
          ),
          do: WALK_NEXT,
        },
        {
          say: t(
            'You are out, with all your loot. Every card you took is one point.',
            'Du bist draußen, mit deiner ganzen Beute. Jede Karte, die du mitgenommen hast, ist ein Punkt.',
          ),
        },
        {
          say: t(
            'You are lost if no move is left: no dark room to open, no number to walk by, and no note to put back.',
            'Verloren hast du, wenn nichts mehr geht: kein dunkler Raum zum Aufdecken, keine Zahl zum Gehen und keine Notiz zum Zurücklegen.',
          ),
        },
        {
          say: t(
            'So always keep a few numbers. Good luck in the temple!',
            'Heb dir also immer ein paar Zahlen auf. Viel Glück im Tempel!',
          ),
        },
      ],
    },
  ])
