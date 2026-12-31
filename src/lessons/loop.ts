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
              'Die vier Asse sind die Juwelen, wegen denen du hier bist.',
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
            'Das ist der Ring, und du stehst auf seiner obersten Karte. Hol die vier Asse und verlasse dann den Tempel durch den Ausgang.',
          ),
        },
        {
          say: t(
            'A real temple has 53 rooms. We raid a small one with 18. It is dark, so look around: that opens your room and the next one.',
            'Ein echter Tempel hat 53 Räume. Unserer ist klein und hat 18. Es ist dunkel, also sieh dich um: Das öffnet deinen Raum und den nächsten.',
          ),
          do: LOOK,
        },
        {
          say: t(
            'An ace, right beside you! But the number you walk by decides where you end. Your 2 takes you exactly two rooms on. Walk 2.',
            'Ein Ass, direkt neben dir! Aber wo du landest, bestimmt die Zahl, mit der du gehst. Deine 2 bringt dich genau zwei Räume weiter. Geh 2.',
          ),
          do: WALK_HERE,
        },
        {
          say: t(
            'You ended in a closed room, so nothing happens. The two rooms you left now wait at the far end of the ring.',
            'Du bist in einem verdeckten Raum gelandet, also passiert nichts. Die zwei Räume hinter dir warten jetzt am anderen Ende des Rings.',
          ),
        },
        {
          say: t('It is dark again. Look around.', 'Es ist wieder dunkel. Sieh dich um.'),
          do: LOOK,
        },
        {
          say: t(
            'You stand on an ace now, but looking at it does not make it yours. You only take what you land on, and only if it is already open.',
            'Du stehst jetzt auf einem Ass, aber vom Ansehen gehört es dir nicht. Du nimmst nur, worauf du landest, und nur, wenn es schon offen ist.',
          ),
        },
        {
          say: t(
            'You may also walk by the number of the next room. Count along the row below: walk 5.',
            'Du darfst auch mit der Zahl des nächsten Raums gehen. Zähl in der Reihe unten mit: Geh 5.',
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
            'Du bist fast einmal herum, und vor dir liegen offen die Räume vom Anfang. Die 2 endet auf dem ersten Ass. Hol es dir!',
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
          say: t('The 5 ends on the exit. Try it.', 'Die 5 endet auf dem Ausgang. Probier es.'),
          do: WALK_NEXT,
        },
        {
          say: t(
            'It stays shut until you carry all four aces. Landing here too early costs you nothing.',
            'Er bleibt zu, bis du alle vier Asse hast. Zu früh hier zu landen, kostet dich nichts.',
          ),
        },
        {
          say: t(
            'Walk 10 again. One room is gone, so now it ends on an ace.',
            'Geh noch einmal 10. Ein Raum ist weg, also endet sie jetzt auf einem Ass.',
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
            'Two aces. You need not walk: you can mark the number you stand on. It goes into your notes, and you step into the next room.',
            'Zwei Asse. Du musst nicht gehen: Du kannst dir die Zahl merken, auf der du stehst. Sie kommt in deine Notizen, und du trittst in den nächsten Raum.',
          ),
          do: { type: 'mark' },
        },
        {
          say: t(
            'Your notes hold up to three numbers. And the ring is one room shorter again, which changes where every walk ends.',
            'In deine Notizen passen drei Zahlen. Und der Ring ist wieder einen Raum kürzer. Damit endet jeder Weg woanders.',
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
            'A Queen! Jacks, Queens and Kings are traps. Landing on an open one ends the raid. You cannot walk by her number either.',
            'Eine Dame! Bube, Dame und König sind Fallen. Landest du auf einer offenen, ist der Raubzug vorbei. Mit ihrer Zahl kannst du auch nicht gehen.',
          ),
          look: ['[data-place="1"]'],
        },
        {
          say: t(
            'Walking past a trap is safe. So put the 5 from your notes back on top of the temple. You stand on it at once.',
            'An einer Falle vorbeizugehen ist sicher. Leg also die 5 aus deinen Notizen wieder oben auf den Tempel. Du stehst sofort auf ihr.',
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
            'Numbers are loot too, and all your loot counts for the score. But a number you carry away is also one way less.',
            'Auch Zahlen sind Beute, und jede Beute zählt am Ende. Aber jede Zahl, die du mitnimmst, ist auch ein Weg weniger.',
          ),
        },
        { say: t('Look around.', 'Sieh dich um.'), do: LOOK },
        {
          say: t(
            'The last ace is right beside you, but no number is a 1. Put your 2 back on top. Then every room lies one step further away.',
            'Das letzte Ass liegt direkt neben dir, aber keine Zahl ist eine 1. Leg deine 2 wieder oben auf. Dann liegt jeder Raum einen Schritt weiter weg.',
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
          say: t(
            'And now the 2 ends exactly on the ace.',
            'Und jetzt endet die 2 genau auf dem Ass.',
          ),
          do: WALK_HERE,
        },
        {
          say: t(
            'All four! That is the whole art: notes shift the ring until a walk ends where you want it to.',
            'Alle vier! Das ist die ganze Kunst: Mit Notizen verschiebst du den Ring, bis ein Weg da endet, wo du hinwillst.',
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
            'You are out, with everything you carry. Your score is the number of cards you took.',
            'Du bist draußen, mit allem, was du trägst. Deine Punkte sind die Karten, die du mitgenommen hast.',
          ),
        },
        {
          say: t(
            'You are lost if no move is left: no dark room to open, no number to walk by, and no note to put back.',
            'Du bist verloren, wenn nichts mehr geht: kein dunkler Raum zum Öffnen, keine Zahl zum Gehen und keine Notiz zum Zurücklegen.',
          ),
        },
        {
          say: t(
            'So never use up your last numbers. Good luck in the temple.',
            'Verbrauch also nie deine letzten Zahlen. Viel Glück im Tempel!',
          ),
        },
      ],
    },
  ])
