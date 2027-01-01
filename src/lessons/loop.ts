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
              'Collect all four aces, the jewels of the temple. Then land on the open Joker to escape.',
              'Sammle alle vier Asse, die Juwelen des Tempels. Lande danach auf dem offenen Joker, um zu entkommen.',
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
              'The Joker marks the exit. Normally all 53 cards are shuffled and laid face down in a ring. For practice we use just 18, including all four aces and the exit.',
              'Der Joker ist der Ausgang. Normalerweise werden alle 53 Karten gemischt und verdeckt im Kreis ausgelegt. Zum Üben nehmen wir nur 18, darunter alle vier Asse und den Ausgang.',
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
            'The ring is shown as a row. You start on the first card and always walk forward. After the last room you come back to the first.',
            'Du siehst den Ring als Reihe. Du startest auf der ersten Karte und gehst immer vorwärts. Hinter dem letzten Raum kommt wieder der erste.',
          ),
        },
        {
          say: t(
            'You can look around whenever your room is face down. Tap Look around to open your room and the next one.',
            'Solange dein Raum verdeckt ist, kannst du dich umsehen. Tippe auf „Umsehen“, um deinen Raum und den nächsten aufzudecken.',
          ),
          do: LOOK,
        },
        {
          say: t(
            'Only numbers from 2 to 10 let you walk. Count from the next room. Walk 2, past the ace to the face-down card.',
            'Nur mit den Zahlen 2 bis 10 kannst du gehen. Zähl ab dem nächsten Raum. Geh 2 Schritte, am Ass vorbei auf die verdeckte Karte.',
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
            'The ace gives you no steps. You can use the next room’s number too. Walk 5 from where you stand, counting the 5 itself as step one.',
            'Mit dem Ass kannst du nicht gehen. Du darfst auch die Zahl im nächsten Raum nutzen. Geh 5 Schritte und zähl die 5 selbst als ersten Schritt mit.',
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
            'The 2 from the start is back in front of you. Walk 2 to land on the open ace of Diamonds, just beyond it.',
            'Vor dir liegt wieder die 2 vom Anfang. Geh 2 Schritte, dann landest du auf dem offenen Karo-Ass direkt dahinter.',
          ),
          do: WALK_NEXT,
        },
        {
          say: t(
            'The ace of Diamonds goes into your loot. That leaves 17 rooms. You move up to the ace of Spades, but only the card you landed on counts.',
            'Das Karo-Ass kommt zur Beute. Es bleiben 17 Räume. Du rückst zum Pik-Ass vor, aber als Beute zählt nur die Karte, auf der du gelandet bist.',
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
            'Walk 10 again. You’ll reach the same room as before, but this time the ace of Hearts is already open.',
            'Geh wieder 10 Schritte. Du landest im selben Raum wie vorhin, aber diesmal liegt das Herz-Ass schon offen.',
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
            'Two aces! You can save the open number you stand on for later. Tap Mark to put the 2 in your notes and move up to the next room.',
            'Zwei Asse! Die offene Zahl unter dir kannst du für später aufheben. Tippe auf „Merken“, dann kommt die 2 in deine Notizen und du rückst einen Raum vor.',
          ),
          do: { type: 'mark' },
        },
        {
          say: t(
            'Your notes hold three numbers. The 2 is out of the ring for now, so only 15 rooms remain. The tiny 2 marks where you’d land if you put it back and walked 2.',
            'In deine Notizen passen drei Zahlen. Ohne die 2 hat der Ring noch 15 Räume. Die kleine 2 zeigt, wo du landest, wenn du sie zurücklegst und 2 Schritte gehst.',
          ),
        },
        {
          say: t('Walk 5 to the exit once more.', 'Geh noch einmal 5 zum Ausgang.'),
          do: WALK_NEXT,
        },
        {
          say: t(
            'With the 2 out of the way, the ace of Spades is now 10 rooms from the exit. Walk 10 to take it.',
            'Die 2 fehlt im Ring. Deshalb ist das Pik-Ass jetzt nur noch 10 Räume vom Ausgang entfernt. Geh 10 Schritte und hol es dir.',
          ),
          do: WALK_NEXT,
        },
        {
          say: t(
            'Three aces! You’ve moved up to the 5. Mark it to save a way past a trap.',
            'Drei Asse! Du bist zur 5 vorgerückt. Merk sie dir, damit du später über eine Falle hinweggehen kannst.',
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
            'The Queen is a trap, like every Jack and King. Landing on an open trap ends the raid. You can’t use a trap to walk.',
            'Die Dame ist eine Falle, genau wie jeder Bube und König. Landest du auf einer offenen Falle, ist der Raubzug vorbei. Mit einer Falle kannst du auch nicht gehen.',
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
            'You took the open 10 as loot. That leaves 13 rooms and one fewer number to walk with. The next room is face down.',
            'Die offene 10 ist jetzt Beute. Damit bleiben 13 Räume und eine Zahl weniger zum Gehen. Du rückst auf eine verdeckte Karte vor.',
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
            'The ace of Clubs gives you all four jewels. Now land on the open Joker to escape.',
            'Mit dem Kreuz-Ass hast du alle vier Juwelen. Jetzt musst du noch auf dem offenen Joker landen.',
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
            'Both cards show 5, so there’s only one distance to choose. Walk 5 to get closer to the exit.',
            'Beide Karten zeigen eine 5. Deshalb gibt es nur eine Schrittzahl zur Auswahl. Geh 5 Schritte in Richtung Ausgang.',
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
            'You landed on the exit with all four aces. Each card in your loot is worth 1 point, so the four aces and the 10 give you 5 points.',
            'Du bist mit allen vier Assen auf dem Ausgang gelandet. Jede Karte in der Beute zählt 1 Punkt. Die vier Asse und die 10 bringen dir also 5 Punkte.',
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
