import { cardsOf, range } from '#/games/cards'
import {
  duel52,
  PLAIN,
  type Duel52Action,
  type Duel52Options,
  type Duel52State,
  type Unit,
} from '#/games/duel52'
import { t } from '#/lib/language'

import { deal, one, without } from './cards'
import { teach } from './lesson'

/** A card in a lane. The number names it for the moves of the lesson. */
const unit = (uid: number, name: string, owner: number, more: Partial<Unit> = {}): Unit => ({
  uid,
  card: one(name),
  owner,
  open: false,
  damage: 0,
  base: false,
  pair: null,
  attacks: 1,
  frozen: false,
  rushed: false,
  ...more,
})
const open = { open: true }
/** Two cards for each lane that lie there from the start. */
const SLEEPERS = ['C2 D2', 'D12 S2', 'C12 D13']

interface Table extends Partial<Omit<Duel52State, 'lanes' | 'deck'>> {
  options?: Duel52Options
  hand: string
  theirs: string
  /** By lane: your cards, then theirs. */
  lanes?: [Unit[], Unit[]][]
  next?: string
  /** The draw pile holds only the cards of `next`. */
  short?: boolean
}
function table({ hand, theirs, lanes = [], next = '', short = false, ...more }: Table) {
  return (): Duel52State => {
    const hands = [deal(hand), deal(theirs)]
    const field = SLEEPERS.map((pair, at) =>
      [0, 1].map((side) => {
        const own = lanes[at]?.[side] ?? []
        return [unit(at * 2 + side, pair.split(' ')[side]!, side, { base: true })].concat(own)
      }),
    )
    const first = deal(next)
    const used = [
      ...hands.flat(),
      ...first,
      ...field.flat(2).map(({ card }) => card),
      ...(more.heroes ?? []).map(({ card }) => card),
      ...(more.banners ?? []).flat(),
      ...(more.forts ?? []).map(({ card }) => card),
    ]
    return {
      ...duel52.create(1, 2, PLAIN),
      // The first turn is over, so everyone has three actions.
      turns: 4,
      actions: 3,
      hands,
      lanes: field,
      deck: short ? first : [...first, ...without(cardsOf(range(1, 13)), used)].slice(0, 20),
      nextUid: 60,
      ...more,
    }
  }
}
const lane = (n: number) => t(`[aria-label="Lane ${n}"]`, `[aria-label="Bahn ${n}"]`)
const card = (uid: number) => `[data-card="u${uid}"]`

export const lesson = () =>
  teach<Duel52State, Duel52Action>('duel52', [
    {
      title: t('Three lanes', 'Drei Bahnen'),
      kit: {
        groups: [{ name: t('The deck', 'Das Deck'), cards: cardsOf(range(1, 13)) }],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards, without Jokers. The suits do not matter here. Every number has its own power.',
              'Wir spielen mit einem normalen Deck aus 52 Karten, ohne Joker. Die Farben sind hier egal. Jede Zahl hat ihre eigene Kraft.',
            ),
          },
          {
            say: t(
              'All cards are shuffled, and each of you gets five. Between you are three lanes, and in each one a closed card sleeps on both sides.',
              'Alle Karten werden gemischt, und jeder bekommt fünf. Zwischen euch sind drei Bahnen, und in jeder schläft auf beiden Seiten eine verdeckte Karte.',
            ),
          },
          {
            say: t(
              'Ten more cards stay in the box, and nobody knows which. The other 26 are the draw pile. We take a shorter one here.',
              'Zehn weitere Karten bleiben in der Schachtel, und keiner weiß, welche. Die anderen 26 sind der Nachziehstapel. Wir nehmen einen kürzeren.',
            ),
          },
        ],
      },
      start: table({
        hand: 'S9 H10 D9 D5 H7 S4',
        theirs: 'C6 D8 H3 C11 D4',
        next: 'C10 D1 C13 S13 C7 H6 S12 C3 H5 C8 S11 D10 C9',
        short: true,
        turns: 0,
        actions: 2,
      }),
      steps: [
        {
          say: t(
            'Three lanes, and in each one your side below and Mia’s above. Whoever wins two lanes wins the duel.',
            'Drei Bahnen, und in jeder unten deine Seite und oben Mias. Wer zwei Bahnen gewinnt, gewinnt das Duell.',
          ),
          look: [lane(1), lane(2), lane(3)],
        },
        {
          say: t(
            'One card of each side sleeps in every lane. Nobody knows them. They wake up when the draw pile is empty.',
            'In jeder Bahn schläft auf jeder Seite eine Karte. Niemand kennt sie. Sie wachen auf, wenn der Nachziehstapel leer ist.',
          ),
        },
        {
          say: t(
            'In your turn you draw a card and use three actions. Playing a card costs one. Put the 9 into lane 1.',
            'In deinem Zug ziehst du eine Karte und hast drei Aktionen. Eine Karte auszuspielen kostet eine davon. Leg die 9 in Bahn 1.',
          ),
          do: { type: 'play', cardId: 'spades-9', lane: 0 },
          look: [lane(1)],
        },
        {
          say: t(
            'It lies face down, and only you may look at it. The very first turn has just two actions. Play the 10 beside it.',
            'Sie liegt verdeckt, und nur du darfst sie ansehen. Der allererste Zug hat nur zwei Aktionen. Spiel die 10 daneben.',
          ),
          do: { type: 'play', cardId: 'hearts-10', lane: 0 },
          look: [lane(1)],
        },
        {
          say: t('Mia plays three cards.', 'Mia spielt drei Karten.'),
          auto: [
            { type: 'play', cardId: 'clubs-6', lane: 0 },
            { type: 'play', cardId: 'diamonds-8', lane: 0 },
            { type: 'play', cardId: 'hearts-3', lane: 1 },
          ],
        },
        {
          say: t(
            'Turning a card over is an action too. Only open cards can attack. Turn your 9 over.',
            'Auch Aufdecken ist eine Aktion. Nur offene Karten können angreifen. Deck deine 9 auf.',
          ),
          do: { type: 'flip', unit: 60 },
          look: [card(60)],
        },
        {
          say: t(
            'Now attack. A card can only hit cards in its own lane. Tap your 9, then the lit card.',
            'Jetzt greif an. Eine Karte trifft nur Karten in ihrer eigenen Bahn. Tippe deine 9 an, dann die leuchtende Karte.',
          ),
          do: { type: 'attack', unit: 60, targets: [62] },
          look: [card(60), card(62)],
        },
        {
          say: t(
            'One damage. Every card dies at two. Yours has attacked and has to wait for your next turn, but you must use all your actions if you can.',
            'Ein Schaden. Jede Karte stirbt bei zwei. Deine hat angegriffen und wartet bis zum nächsten Zug. Du musst aber alle Aktionen nutzen, wenn es geht.',
          ),
        },
        {
          say: t(
            'Play your other 9 into the same lane. That ends your turn.',
            'Spiel deine andere 9 in dieselbe Bahn. Damit endet dein Zug.',
          ),
          do: { type: 'play', cardId: 'diamonds-9', lane: 0 },
          look: [lane(1)],
        },
      ],
    },
    {
      title: t('Powers', 'Kräfte'),
      steps: [
        {
          say: t(
            'Every number has its own power, and many happen when the card is turned over. Mia turns over a Six.',
            'Jede Zahl hat ihre eigene Kraft, und viele wirken beim Aufdecken. Mia deckt eine Sechs auf.',
          ),
          auto: [{ type: 'flip', unit: 62 }],
        },
        {
          say: t(
            'It freezes your cards in this lane. In your next turn they cannot attack or turn over. Only an open Nine never freezes.',
            'Sie friert deine Karten in dieser Bahn ein. Im nächsten Zug können sie weder angreifen noch aufdecken. Nur eine offene Neun friert nie ein.',
          ),
          look: [card(61), card(65)],
        },
        {
          say: t(
            'Mia turns over an Eight and plays another card.',
            'Mia deckt eine Acht auf und spielt noch eine Karte.',
          ),
          auto: [
            { type: 'flip', unit: 63 },
            { type: 'play', cardId: 'clubs-11', lane: 0 },
          ],
        },
        {
          say: t(
            'Your open 9 can still attack. Finish the Six.',
            'Deine offene 9 kann trotzdem angreifen. Erledige die Sechs.',
          ),
          do: { type: 'attack', unit: 60, targets: [62] },
          look: [card(60), card(62)],
        },
        {
          say: t(
            'It is gone. You have two actions left, so prepare something in lane 2. First the 5.',
            'Sie ist weg. Du hast noch zwei Aktionen, also bereite in Bahn 2 etwas vor. Zuerst die 5.',
          ),
          do: { type: 'play', cardId: 'diamonds-5', lane: 1 },
          look: [lane(2)],
        },
        {
          say: t('And the 7 beside it.', 'Und daneben die 7.'),
          do: { type: 'play', cardId: 'hearts-7', lane: 1 },
          look: [lane(2)],
        },
      ],
    },
    {
      title: t('Pairs', 'Paare'),
      steps: [
        {
          say: t(
            'Mia turns over a Jack, hits your 9 with the Eight and plays a card into lane 3.',
            'Mia deckt einen Buben auf, trifft deine 9 mit der Acht und spielt eine Karte in Bahn 3.',
          ),
          auto: [
            { type: 'flip', unit: 66 },
            { type: 'attack', unit: 63, targets: [60] },
            { type: 'play', cardId: 'diamonds-4', lane: 2 },
          ],
        },
        {
          say: t(
            'An open Jack protects all others in his lane. He has three health, and he has to fall first.',
            'Ein offener Bube beschützt alle anderen in seiner Bahn. Er hat drei Leben, und er muss zuerst fallen.',
          ),
          look: [card(66)],
        },
        {
          say: t(
            'Your cards have thawed. Turn the second 9 over.',
            'Deine Karten sind aufgetaut. Deck die zweite 9 auf.',
          ),
          do: { type: 'flip', unit: 65 },
          look: [card(65)],
        },
        {
          say: t(
            'Two open cards with the same number in one lane can become a pair. That costs an action. Tap one, then the other.',
            'Zwei offene Karten mit derselben Zahl in einer Bahn können ein Paar werden. Das kostet eine Aktion. Tippe die eine an, dann die andere.',
          ),
          do: { type: 'pair', unit: 60, with: 65 },
          look: [card(60), card(65)],
        },
        {
          say: t(
            'A pair attacks as one: a single action, two damage. And Nines hit a Jack harder, one more. Attack him.',
            'Ein Paar greift gemeinsam an: eine Aktion, zwei Schaden. Und Neunen treffen einen Buben härter, um eins mehr. Greif ihn an.',
          ),
          do: { type: 'attack', unit: 60, targets: [66] },
          look: [card(60), card(66)],
        },
        {
          say: t(
            'Three damage, and the Jack is gone. When one card of a pair falls or moves away, the other one fights on alone.',
            'Drei Schaden, und der Bube ist weg. Fällt eine Karte eines Paares oder zieht sie um, kämpft die andere allein weiter.',
          ),
        },
      ],
    },
    {
      title: t('Helpers', 'Helfer'),
      steps: [
        {
          say: t(
            'Mia hits your closed 10 and plays two cards.',
            'Mia trifft deine verdeckte 10 und spielt zwei Karten.',
          ),
          auto: [
            { type: 'attack', unit: 63, targets: [61] },
            { type: 'play', cardId: 'clubs-10', lane: 0 },
            { type: 'play', cardId: 'clubs-13', lane: 1 },
          ],
        },
        {
          say: t(
            'Two of your cards are hurt. Time for lane 2. Put the Ace there.',
            'Zwei deiner Karten sind verletzt. Zeit für Bahn 2. Leg das Ass dorthin.',
          ),
          do: { type: 'play', cardId: 'diamonds-1', lane: 1 },
          look: [lane(2)],
        },
        {
          say: t(
            'A Five turns over all your closed cards in its lane, for one action. Turn it over.',
            'Eine Fünf deckt alle deine verdeckten Karten in ihrer Bahn auf, für eine Aktion. Deck sie auf.',
          ),
          do: { type: 'flip', unit: 67 },
          look: [card(67)],
        },
        {
          say: t(
            'That wakes two powers at once, and you choose the order. First the Seven: it heals all your cards, in every lane.',
            'Das weckt zwei Kräfte auf einmal, und du bestimmst die Reihenfolge. Zuerst die Sieben: Sie heilt alle deine Karten, in jeder Bahn.',
          ),
          do: { type: 'next', unit: 68 },
          look: [card(68)],
        },
        {
          say: t(
            'The Ace came next by itself. It gives you one more action, and it may attack twice in this turn. Hit the closed card.',
            'Das Ass kam danach von selbst. Es gibt dir eine Aktion mehr und darf in diesem Zug zweimal angreifen. Triff die verdeckte Karte.',
          ),
          do: { type: 'attack', unit: 72, targets: [64] },
          look: [card(72), card(64)],
        },
        {
          say: t('And again.', 'Und noch einmal.'),
          do: { type: 'attack', unit: 72, targets: [64] },
          look: [card(72), card(64)],
        },
        {
          say: t(
            'A trap! A Three that is killed face down comes back open and healthy. From now on it is an ordinary card.',
            'Eine Falle! Eine Drei, die verdeckt stirbt, kommt offen und gesund zurück. Ab jetzt ist sie eine gewöhnliche Karte.',
          ),
          look: [card(64)],
        },
      ],
    },
    {
      title: t('The King', 'Der König'),
      steps: [
        {
          say: t(
            'Mia hits your 10 again and plays two cards into lane 3.',
            'Mia trifft deine 10 noch einmal und spielt zwei Karten in Bahn 3.',
          ),
          auto: [
            { type: 'attack', unit: 63, targets: [61] },
            { type: 'play', cardId: 'clubs-7', lane: 2 },
            { type: 'play', cardId: 'spades-12', lane: 2 },
          ],
        },
        {
          say: t(
            'A King calls the powers of all your open cards in his lane once more. Put yours into lane 2.',
            'Ein König ruft die Kräfte aller deiner offenen Karten in seiner Bahn noch einmal. Leg deinen in Bahn 2.',
          ),
          do: { type: 'play', cardId: 'spades-13', lane: 1 },
          look: [lane(2)],
        },
        {
          say: t('Turn him over.', 'Deck ihn auf.'),
          do: { type: 'flip', unit: 75 },
          look: [card(75)],
        },
        {
          say: t(
            'Now you choose again. The Ace first, for another action and two attacks.',
            'Jetzt wählst du wieder. Zuerst das Ass, für noch eine Aktion und zwei Angriffe.',
          ),
          do: { type: 'next', unit: 72 },
          look: [card(72)],
        },
        {
          say: t('Then the Seven, which heals your 10.', 'Dann die Sieben, die deine 10 heilt.'),
          do: { type: 'next', unit: 68 },
          look: [card(68)],
        },
        {
          say: t(
            'The Five found nothing to turn over. Now strike the Three with your Ace.',
            'Die Fünf fand nichts zum Aufdecken. Jetzt triff die Drei mit deinem Ass.',
          ),
          do: { type: 'attack', unit: 72, targets: [64] },
          look: [card(72), card(64)],
        },
        {
          say: t('Once more. This time it stays down.', 'Noch einmal. Diesmal bleibt sie liegen.'),
          do: { type: 'attack', unit: 72, targets: [64] },
          look: [card(72), card(64)],
        },
      ],
    },
    {
      title: t('Two at once', 'Zwei auf einmal'),
      steps: [
        {
          say: t(
            'Mia turns over a Four. It looks at any closed card, so now Mia knows your 10. Then the Eight hits your 9.',
            'Mia deckt eine Vier auf. Die sieht sich eine verdeckte Karte an, also kennt Mia jetzt deine 10. Dann trifft die Acht deine 9.',
          ),
          auto: [
            { type: 'flip', unit: 69 },
            { type: 'peek', unit: 61 },
            { type: 'attack', unit: 63, targets: [60] },
            { type: 'play', cardId: 'hearts-5', lane: 2 },
          ],
        },
        {
          say: t(
            'No secret any more, so turn the 10 over.',
            'Geheim ist sie nicht mehr, also deck die 10 auf.',
          ),
          do: { type: 'flip', unit: 61 },
          look: [card(61)],
        },
        {
          say: t(
            'A Ten hits two cards with one attack. Tap it, then both enemies in lane 1.',
            'Eine Zehn trifft zwei Karten mit einem Angriff. Tippe sie an, dann beide Gegner in Bahn 1.',
          ),
          do: { type: 'attack', unit: 61, targets: [63, 70] },
          look: [card(61), card(63), card(70)],
        },
        {
          say: t(
            'But the Eight has spikes: whoever attacks it takes one damage. Your 10 is hurt.',
            'Aber die Acht hat Stacheln: Wer sie angreift, nimmt einen Schaden. Deine 10 ist verletzt.',
          ),
          look: [card(61), card(63)],
        },
        {
          say: t(
            'Nines ignore spikes. And a Ten can only hit an open Nine alone, not together with another card. Finish the Eight with your pair.',
            'Neunen sind Stacheln egal. Und eine offene Neun kann eine Zehn nur einzeln treffen, nie zusammen mit einer anderen. Erledige die Acht mit deinem Paar.',
          ),
          do: { type: 'attack', unit: 60, targets: [63] },
          look: [card(60), card(63)],
        },
        {
          say: t(
            'Two powers are left. A Two draws a card, and then you throw one away. The Queen you will meet in a moment.',
            'Zwei Kräfte fehlen noch. Eine Zwei zieht eine Karte, danach wirfst du eine ab. Die Dame lernst du gleich kennen.',
          ),
        },
      ],
    },
    {
      title: t('Winning a lane', 'Bahn gewinnen'),
      steps: [
        {
          say: t(
            'Mia draws the last card and plays everything. The draw pile is empty.',
            'Mia zieht die letzte Karte und spielt alles aus. Der Nachziehstapel ist leer.',
          ),
          auto: [
            { type: 'play', cardId: 'spades-11', lane: 2 },
            { type: 'play', cardId: 'clubs-9', lane: 2 },
            { type: 'flip', unit: 70 },
          ],
        },
        {
          say: t(
            'So the sleepers are awake. They can now act and be attacked like all others.',
            'Also sind die Schläfer wach. Sie können jetzt handeln und angegriffen werden wie alle anderen.',
          ),
          look: [card(0), card(1), card(2), card(3), card(4), card(5)],
        },
        {
          say: t(
            'You win a lane for good when no enemy is left in it and the other side has no hand card. Hit both in lane 1.',
            'Eine Bahn gehört dir für immer, wenn dort kein Gegner mehr liegt und die andere Seite keine Handkarte hat. Triff beide in Bahn 1.',
          ),
          do: { type: 'attack', unit: 61, targets: [1, 70] },
          look: [card(61), card(70), card(1)],
        },
        {
          say: t(
            'One fell. Your pair takes care of the other.',
            'Einer ist gefallen. Den anderen erledigt dein Paar.',
          ),
          do: { type: 'attack', unit: 60, targets: [1] },
          look: [card(60), card(1)],
        },
        {
          say: t(
            'Lane 1 is yours! Now see who has slept on your side in lane 2.',
            'Bahn 1 gehört dir! Jetzt sieh nach, wer in Bahn 2 auf deiner Seite geschlafen hat.',
          ),
          do: { type: 'flip', unit: 2 },
          look: [card(2)],
        },
        {
          say: t(
            'A Queen! She brings one of your cards from another lane to hers. Fetch the 10, lane 1 no longer needs it.',
            'Eine Dame! Sie holt eine deiner Karten aus einer anderen Bahn zu sich. Hol die 10, in Bahn 1 wird sie nicht mehr gebraucht.',
          ),
          do: { type: 'move', unit: 61 },
          look: [card(61)],
        },
        {
          say: t(
            'Mia turns over a King, who finds nobody to call, and hits your 5.',
            'Mia deckt einen König auf, der niemanden zum Rufen findet, und trifft deine 5.',
          ),
          auto: [
            { type: 'flip', unit: 71 },
            { type: 'attack', unit: 71, targets: [67] },
            { type: 'flip', unit: 3 },
          ],
        },
        {
          say: t(
            'Two enemies in lane 2, and three actions. Hit both with the 10.',
            'Zwei Gegner in Bahn 2, und drei Aktionen. Triff beide mit der 10.',
          ),
          do: { type: 'attack', unit: 61, targets: [3, 71] },
          look: [card(61), card(71), card(3)],
        },
        {
          say: t(
            'The 7 can fight too. Attack the King.',
            'Die 7 kann auch kämpfen. Greif den König an.',
          ),
          do: { type: 'attack', unit: 68, targets: [71] },
          look: [card(68), card(71)],
        },
        {
          say: t('And the 5 finishes the last one.', 'Und die 5 erledigt den letzten.'),
          do: { type: 'attack', unit: 67, targets: [3] },
          look: [card(67), card(3)],
        },
        {
          say: t(
            'Two lanes are yours, and you win the duel.',
            'Zwei Bahnen gehören dir, und du gewinnst das Duell.',
          ),
        },
        {
          say: t(
            'This was a short deck. Quick games leave 16 cards out and standard games 10. In a long game you play the whole deck.',
            'Das war ein kurzes Deck. In kurzen Spielen bleiben 16 Karten draußen, in normalen 10. In einem langen Spiel spielt ihr das ganze Deck.',
          ),
        },
      ],
    },
    {
      title: t('The expansion', 'Die Erweiterung'),
      scene: t(
        'There is an expansion with heroes, banners and forts. We set up a table for it.',
        'Es gibt eine Erweiterung mit Helden, Bannern und Festungen. Wir bauen einen Tisch dafür auf.',
      ),
      start: table({
        hand: 'H7 S9',
        theirs: 'C9 D4 C4',
        options: { ...PLAIN, heroes: true, banners: true, forts: true },
        heroes: [
          { card: one('C6'), state: 'ready' },
          { card: one('C11'), state: 'ready' },
        ],
        banners: [deal('C10 H1'), deal('D8 S5')],
        forts: [unit(40, 'D3', -1), unit(41, 'H12', -1), unit(42, 'D9', -1), unit(43, 'H13', -1)],
        actions: 2,
        lanes: [
          [
            [unit(20, 'S10', 0, open)],
            [
              unit(30, 'S8', 1, open),
              unit(31, 'H6', 1),
              unit(32, 'C5', 1, { open: true, damage: 1 }),
            ],
          ],
        ],
      }),
      steps: [
        {
          say: t(
            'This is the expansion Heroes & Bannermen. You can switch each part on when you open a table.',
            'Das ist die Erweiterung Heroes & Bannermen. Jeden Teil kannst du einzeln einschalten, wenn du einen Tisch aufmachst.',
          ),
        },
        {
          say: t(
            'Your hero stands beside your hand. Mages cast once per turn, without an action. Yours can freeze one enemy: tap it, then the Eight.',
            'Dein Held steht neben deiner Hand. Magier zaubern einmal pro Zug, ohne Aktion. Deiner kann einen Gegner einfrieren: Tippe ihn an, dann die Acht.',
          ),
          do: { type: 'cast', unit: 30 },
          look: [t('[aria-label^="Your hero"]', '[aria-label^="Dein Held"]'), card(30)],
        },
        {
          say: t(
            'Mages only cast while there are cards to draw. Warriors, such as Mia’s Jack, enter a lane once instead. With an empty draw pile they have to.',
            'Magier zaubern nur, solange es Karten zu ziehen gibt. Krieger wie Mias Bube betreten stattdessen einmal eine Bahn. Ist der Stapel leer, müssen sie.',
          ),
        },
        {
          say: t(
            'Banners make all your cards of one number stronger. You choose two before the game. Yours are for Tens and Aces.',
            'Banner machen alle deine Karten einer Zahl stärker. Du wählst vor dem Spiel zwei. Deine sind für Zehnen und Asse.',
          ),
        },
        {
          say: t(
            'So your Ten hits three cards, not two. Tap it, then all three enemies.',
            'Also trifft deine Zehn drei Karten statt zwei. Tippe sie an, dann alle drei Gegner.',
          ),
          do: { type: 'attack', unit: 20, targets: [30, 31, 32] },
          look: [card(20), card(30), card(31), card(32)],
        },
        {
          say: t(
            'And forts: whoever faces three open cards in a lane gets one more sleeping card there, once per lane.',
            'Und Festungen: Wer in einer Bahn drei offenen Karten gegenübersteht, bekommt dort eine schlafende Karte dazu, einmal pro Bahn.',
          ),
        },
        {
          say: t(
            'In this expansion you may also end your turn early. Tap the line on top to read what each hero and banner does.',
            'Mit dieser Erweiterung darfst du deinen Zug auch früher beenden. Tippe die Zeile oben an, um zu lesen, was jeder Held und jedes Banner kann.',
          ),
        },
      ],
    },
    {
      title: t('Other tables', 'Andere Tische'),
      names: ['You', 'Mia', 'Ben', 'Kim'],
      scene: t(
        'You can also play with three or four. Two more friends sit down.',
        'Es geht auch zu dritt oder viert. Zwei Freunde setzen sich dazu.',
      ),
      start: () => ({ ...duel52.create(11, 4, PLAIN), turns: 8, actions: 3 }),
      steps: [
        {
          say: t(
            'Four players form two teams, and partners sit across from each other. You share your lanes and win together.',
            'Zu viert seid ihr zwei Teams, und Partner sitzen sich gegenüber. Ihr teilt euch eure Bahnen und gewinnt zusammen.',
          ),
        },
        {
          say: t(
            'Closed cards stay closed for everybody here, even your own. So remember where you put what.',
            'Verdeckte Karten bleiben hier für alle verdeckt, auch deine eigenen. Merk dir also, was du wohin gelegt hast.',
          ),
        },
        {
          say: t(
            'Four can also play a cup of duels for two. Whoever loses is out, in the long cup only after a second loss. A draw is played again.',
            'Zu viert gibt es auch ein Turnier aus Duellen zu zweit. Wer verliert, ist raus, im langen erst beim zweiten Mal. Ein Unentschieden wird wiederholt.',
          ),
        },
        {
          say: t(
            'Three players fight for themselves in four lanes. You hold a lane while you are alone in it, and once the draw pile is empty, two lanes win at once.',
            'Zu dritt spielt jeder für sich, in vier Bahnen. Du hältst eine Bahn, solange du dort allein bist. Ist der Stapel leer, gewinnt sofort, wer zwei Bahnen hält.',
          ),
        },
        {
          say: t(
            'Alone you bet on one side and then play both as well as you can. There, Threes and Fours are vampires: a kill heals them.',
            'Allein setzt du auf eine Seite und spielst dann beide, so gut du kannst. Dreien und Vieren sind dort Vampire: Besiegen sie eine Karte, werden sie geheilt.',
          ),
        },
      ],
    },
  ])
