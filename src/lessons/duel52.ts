import { cardsOf, range } from '#/games/cards'
import { duel52, PLAIN, type Duel52Action, type Duel52State } from '#/games/duel52'
import { t } from '#/lib/language'

import { deal } from './cards'
import { askVariants, teach } from './lesson'

function table(): Duel52State {
  const state = duel52.create(1, 2, PLAIN)
  const sleepers = deal('C2 D2 D12 S2 C12 D13')
  for (const unit of state.lanes.flat(2)) unit.card = sleepers[unit.uid]!
  return {
    ...state,
    // The opening draw is already in your hand.
    hands: [deal('S9 H10 D9 D5 H7 S4'), deal('C6 D8 H3 C11 D4')],
    deck: deal('C10 D1 C13 S13 C7 H6 S12 C3 H5 C8 S11 D10 C9'),
    nextUid: 60,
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
              'You and your opponent Mia share 52 cards without Jokers. The number or face gives each card its power. Win two of the three lanes to win the duel.',
              'Du und deine Gegnerin Mia teilt euch 52 Karten ohne Joker. Zahl oder Bild bestimmt die Kraft einer Karte. Wer zwei der drei Bahnen gewinnt, gewinnt das Duell.',
            ),
          },
          {
            say: t(
              'All cards are shuffled, and each of you gets five. Between you are three lanes, and in each one a closed card sleeps on both sides.',
              'Alle Karten werden gemischt, und ihr bekommt je fünf. Zwischen euch sind drei Bahnen, und in jeder schläft auf beiden Seiten eine verdeckte Karte.',
            ),
          },
          {
            say: t(
              'That uses 10 cards for hands and 6 for the lanes. Normally 10 more stay in the box, leaving 26 to draw. We use a shorter draw pile of 14.',
              'Damit sind 10 Karten auf den Händen und 6 in den Bahnen. Normalerweise bleiben 10 in der Schachtel und 26 zum Nachziehen. Zum Üben nehmen wir nur 14 zum Nachziehen.',
            ),
          },
        ],
      },
      start: table,
      steps: [
        {
          say: t(
            'Your side is below, Mia’s above. You have the first seat, so you start. You already drew one card for your turn, giving you six in hand and leaving 13 in the pile.',
            'Du spielst unten, Mia oben. Du sitzt auf Platz 1 und beginnst deshalb. Zu Zugbeginn hast du eine Karte gezogen, also hältst du sechs und im Stapel bleiben 13.',
          ),
          look: [lane(1), lane(2), lane(3)],
        },
        {
          say: t(
            'The six starting cards are asleep. Neither of you knows them yet. Until the draw pile runs out, they can’t act or be attacked.',
            'Die sechs Startkarten schlafen und sind für euch beide verdeckt. Solange noch Karten zum Nachziehen da sind, können sie weder handeln noch angegriffen werden.',
          ),
        },
        {
          say: t(
            'Normally you have three actions per turn. The very first turn has only two. Spend one to play the 9 of Spades into lane 1.',
            'Normalerweise hast du drei Aktionen pro Zug. Nur im allerersten Zug hast du zwei. Nutze eine davon, um die Pik-9 in Bahn 1 zu legen.',
          ),
          do: { type: 'play', cardId: 'spades-9', lane: 0 },
          look: [lane(1)],
        },
        {
          say: t(
            'You played the 9 face down. You can see what you played, but Mia can’t. Use your last action to play the 10 beside it.',
            'Du hast die 9 verdeckt gespielt. Du siehst deine ausgespielte Karte, Mia kennt sie nicht. Leg mit der letzten Aktion die 10 daneben.',
          ),
          do: { type: 'play', cardId: 'hearts-10', lane: 0 },
          look: [lane(1)],
        },
        {
          say: t(
            [
              'Your actions are used up. Mia drew a card and put one face down in lane 1.',
              'A second one followed in lane 1.',
              'The third is in lane 2.',
            ],
            [
              'Deine Aktionen sind verbraucht. Mia hat eine Karte gezogen und eine verdeckt in Bahn 1 gelegt.',
              'Eine zweite kam in Bahn 1 dazu.',
              'Die dritte liegt in Bahn 2.',
            ],
          ),
          auto: [
            { type: 'play', cardId: 'clubs-6', lane: 0 },
            { type: 'play', cardId: 'diamonds-8', lane: 0 },
            { type: 'play', cardId: 'hearts-3', lane: 1 },
          ],
        },
        {
          say: t(
            'You drew the ace of Diamonds as your turn began. Only face-up cards can attack. Use the first of your three actions to turn over the 9.',
            'Zu Beginn deines Zugs hast du das Karo-Ass gezogen. Nur offene Karten greifen an. Nutze die erste deiner drei Aktionen, um die 9 aufzudecken.',
          ),
          do: { type: 'flip', unit: 60 },
          look: [card(60)],
        },
        {
          say: t(
            'An attack costs one action and stays in the same lane. Even a face-down card can be hit if it’s awake. Tap your 9, then the marked target and Attack.',
            'Ein Angriff kostet eine Aktion und bleibt in derselben Bahn. Auch eine verdeckte Karte kann getroffen werden, wenn sie wach ist. Tippe auf die 9, das Ziel und „Angreifen“.',
          ),
          do: { type: 'attack', unit: 60, targets: [62] },
          look: [card(60), card(62)],
        },
        {
          say: t(
            'A single card normally deals 1 damage. Most cards fall at 2. Your 9 has attacked once, so it must wait until your next turn.',
            'Eine einzelne Karte macht normalerweise 1 Schaden. Bei 2 fallen die meisten Karten. Deine 9 hat schon einmal angegriffen und muss bis zu deinem nächsten Zug warten.',
          ),
        },
        {
          say: t(
            'You must use all your actions if you can. Spend the last one to play your second 9 in lane 1. Later the two can fight together.',
            'Du musst alle Aktionen nutzen, wenn du kannst. Leg mit der letzten die zweite 9 in Bahn 1. Später können beide zusammen kämpfen.',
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
            'Mia turned over the card you hit. It’s a 6. Many powers work as soon as a card turns face up, and this one freezes two of your cards in the same lane.',
            'Mia hat die getroffene Karte aufgedeckt, eine 6. Viele Kräfte wirken sofort beim Aufdecken. Diese friert zwei deiner Karten in derselben Bahn ein.',
          ),
          auto: [{ type: 'flip', unit: 62 }],
        },
        {
          say: t(
            'Mia’s 6 froze your 10 and face-down 9 for your next turn. Frozen cards can’t turn over or attack. Only an open 9 never freezes.',
            'Mias 6 hat deine 10 und die verdeckte 9 für deinen nächsten Zug eingefroren. Gefrorene Karten können nicht aufdecken oder angreifen. Nur eine offene 9 friert nie ein.',
          ),
          look: [card(61), card(65)],
        },
        {
          say: t(
            [
              'With the second action Mia turned over an 8 in lane 1.',
              'Then she put another card face down beside it.',
            ],
            [
              'Mit der zweiten Aktion hat Mia in Bahn 1 eine 8 aufgedeckt.',
              'Danach hat sie eine Karte verdeckt dazugelegt.',
            ],
          ),
          auto: [
            { type: 'flip', unit: 63 },
            { type: 'play', cardId: 'clubs-11', lane: 0 },
          ],
        },
        {
          say: t(
            'You drew the King of Spades. Your open 9 can attack again. Hit the 6 for 1 more damage to bring it to 2.',
            'Du hast den Pik-König gezogen. Deine offene 9 darf wieder angreifen. Triff die 6 für 1 weiteren Schaden, dann hat sie insgesamt 2.',
          ),
          do: { type: 'attack', unit: 60, targets: [62] },
          look: [card(60), card(62)],
        },
        {
          say: t(
            'The 6 fell and went to the discard pile. The freeze lasts until this turn ends. Spend one of your two remaining actions on the 5 in lane 2.',
            'Die 6 ist gefallen und liegt auf der Ablage. Das Eis hält noch bis zum Ende deines Zugs. Leg mit einer deiner zwei übrigen Aktionen die 5 in Bahn 2.',
          ),
          do: { type: 'play', cardId: 'diamonds-5', lane: 1 },
          look: [lane(2)],
        },
        {
          say: t(
            'Put the 7 beside the 5. The 5 can turn over other cards in its lane later.',
            'Leg die 7 neben die 5. Die 5 kann später weitere Karten in ihrer Bahn aufdecken.',
          ),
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
            [
              'Mia turned over the new card in lane 1, a Jack.',
              'Then her 8 attacked your 9.',
              'Last, she put a card in lane 3.',
            ],
            [
              'Mia hat die neue Karte in Bahn 1 aufgedeckt, einen Buben.',
              'Dann hat ihre 8 deine 9 angegriffen.',
              'Zuletzt hat sie eine Karte in Bahn 3 gelegt.',
            ],
          ),
          auto: [
            { type: 'flip', unit: 66 },
            { type: 'attack', unit: 63, targets: [60] },
            { type: 'play', cardId: 'diamonds-4', lane: 2 },
          ],
        },
        {
          say: t(
            'Your 9 took 1 damage. Mia’s open Jack protects the 8 in his lane. You must beat him first, and he needs 3 damage instead of 2.',
            'Deine 9 hat 1 Schaden genommen. Mias offener Bube schützt die 8 in seiner Bahn. Du musst zuerst den Buben schlagen und brauchst dafür 3 Schaden statt 2.',
          ),
          look: [card(66)],
        },
        {
          say: t(
            'The ice melted at the end of your last turn. Turn over the other 9 so it can help your wounded 9.',
            'Am Ende deines letzten Zugs ist das Eis geschmolzen. Deck die zweite 9 auf, damit sie deiner verletzten 9 helfen kann.',
          ),
          do: { type: 'flip', unit: 65 },
          look: [card(65)],
        },
        {
          say: t(
            'Two open cards of the same rank in one lane can form a pair for one action. Tap both 9s and pair them up.',
            'Zwei offene Karten mit derselben Zahl in einer Bahn kannst du für eine Aktion verbinden. Tippe beide Neunen an und bilde ein Paar.',
          ),
          do: { type: 'pair', unit: 60, with: 65 },
          look: [card(60), card(65)],
        },
        {
          say: t(
            'A pair attacks together for one action. It deals 2 damage. Nines add 1 against an open Jack, so attack him for 2 + 1 = 3.',
            'Ein Paar greift für eine Aktion zusammen an und macht 2 Schaden. Gegen einen offenen Buben machen Neunen 1 mehr. Greif ihn an, denn 2 + 1 = 3.',
          ),
          do: { type: 'attack', unit: 60, targets: [66] },
          look: [card(60), card(66)],
        },
        {
          say: t(
            'The Jack fell, leaving the 8 exposed. Your 9s still take damage separately. If one falls or moves away, the other fights alone.',
            'Der Bube ist gefallen, die 8 ist jetzt ungeschützt. Deine Neunen nehmen einzeln Schaden. Fällt eine oder wechselt die Bahn, kämpft die andere allein weiter.',
          ),
        },
      ],
    },
    {
      title: t('Helpers', 'Helfer'),
      steps: [
        {
          say: t(
            [
              'Mia’s 8 hit your face-down 10. Mia didn’t need to know its number.',
              'Then she put a card in lane 1.',
              'And one in lane 2.',
            ],
            [
              'Mias 8 hat deine verdeckte 10 getroffen. Mia musste die Zahl dafür nicht kennen.',
              'Dann hat sie eine Karte in Bahn 1 gelegt.',
              'Und eine in Bahn 2.',
            ],
          ),
          auto: [
            { type: 'attack', unit: 63, targets: [61] },
            { type: 'play', cardId: 'clubs-10', lane: 0 },
            { type: 'play', cardId: 'clubs-13', lane: 1 },
          ],
        },
        {
          say: t(
            'Your 9 and 10 each have 1 damage. To heal both, first play the ace next to the 5 and 7 in lane 2.',
            'Deine 9 und deine 10 haben je 1 Schaden. Bereite die Heilung vor und leg das Ass neben die 5 und die 7 in Bahn 2.',
          ),
          do: { type: 'play', cardId: 'diamonds-1', lane: 1 },
          look: [lane(2)],
        },
        {
          say: t(
            'Turn over the 5. For this one action it also turns over your other face-down cards in lane 2, except the sleeper.',
            'Deck die 5 auf. Für diese eine Aktion deckt sie auch deine anderen verdeckten Karten in Bahn 2 auf. Nur die Startkarte schläft weiter.',
          ),
          do: { type: 'flip', unit: 67 },
          look: [card(67)],
        },
        {
          say: t(
            'The 7 and ace both have powers that work on turning over. You choose the order for free. Choose the 7 first to heal your cards in every lane.',
            'Die 7 und das Ass wirken beide beim Aufdecken. Du bestimmst kostenlos die Reihenfolge. Wähle zuerst die 7, um deine Karten in allen Bahnen zu heilen.',
          ),
          do: { type: 'next', unit: 68 },
          look: [card(68)],
        },
        {
          say: t(
            'Your 9 and 10 are healed. Only the ace was left, so its power worked automatically. It raises your actions from one to two and can attack twice this turn.',
            'Die 9 und die 10 sind geheilt. Nur das Ass war noch übrig, also wirkte es von selbst. Es erhöht deine Aktionen von einer auf zwei und darf in diesem Zug zweimal angreifen.',
          ),
        },
        {
          say: t(
            'Spend the first of those two actions to attack the marked face-down card in lane 2 with the ace.',
            'Greif mit dem Ass die markierte verdeckte Karte in Bahn 2 an. Das kostet die erste deiner beiden Aktionen.',
          ),
          do: { type: 'attack', unit: 72, targets: [64] },
          look: [card(72), card(64)],
        },
        {
          say: t(
            'That was 1 damage. Use your last action to hit the same card with the ace again.',
            'Das war 1 Schaden. Nutze deine letzte Aktion, um dieselbe Karte mit dem Ass noch einmal zu treffen.',
          ),
          do: { type: 'attack', unit: 72, targets: [64] },
          look: [card(72), card(64)],
        },
        {
          say: t(
            'A trap! The second hit would normally remove the card. A 3 defeated face down turns face up instead and loses all its damage.',
            'Eine Falle! Der zweite Treffer würde die Karte normalerweise entfernen. Eine verdeckt besiegte 3 dreht sich stattdessen um und verliert ihren ganzen Schaden.',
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
            [
              'Mia’s 8 hit your 10 again. It survived, because the 7 had healed the first hit.',
              'Then Mia put a card in lane 3.',
              'And another one beside it.',
            ],
            [
              'Mias 8 hat deine 10 wieder getroffen. Sie hat überlebt, weil die 7 den ersten Treffer geheilt hatte.',
              'Dann hat Mia eine Karte in Bahn 3 gelegt.',
              'Und noch eine dazu.',
            ],
          ),
          auto: [
            { type: 'attack', unit: 63, targets: [61] },
            { type: 'play', cardId: 'clubs-7', lane: 2 },
            { type: 'play', cardId: 'spades-12', lane: 2 },
          ],
        },
        {
          say: t(
            'Your 10 has 1 damage again. A King can repeat the healing power of your 7 if they’re in the same lane. Play him in lane 2.',
            'Deine 10 hat wieder 1 Schaden. Ein König kann die Heilung der 7 wiederholen, wenn beide in derselben Bahn liegen. Leg ihn in Bahn 2.',
          ),
          do: { type: 'play', cardId: 'spades-13', lane: 1 },
          look: [lane(2)],
        },
        {
          say: t(
            'Turn over the King for one action. He calls the powers that took effect when your other cards in this lane turned face up.',
            'Deck den König für eine Aktion auf. Er ruft in dieser Bahn die Kräfte erneut auf, die beim Aufdecken deiner anderen Karten gewirkt haben.',
          ),
          do: { type: 'flip', unit: 75 },
          look: [card(75)],
        },
        {
          say: t(
            'The 5, 7 and ace can all act again. Choose the ace first to turn your one remaining action into two and let the ace strike twice.',
            'Die 5, die 7 und das Ass dürfen wieder wirken. Wähle zuerst das Ass. Aus deiner letzten Aktion werden zwei und das Ass kann zweimal angreifen.',
          ),
          do: { type: 'next', unit: 72 },
          look: [card(72)],
        },
        {
          say: t(
            'Choose the 7 next to heal your 10 again. Choosing the order still costs no actions.',
            'Wähle jetzt die 7, damit sie deine 10 erneut heilt. Die Reihenfolge zu wählen kostet weiter keine Aktion.',
          ),
          do: { type: 'next', unit: 68 },
          look: [card(68)],
        },
        {
          say: t(
            'The 5 went last automatically. Only the sleeper is face down, so nothing turned over. Attack the open 3 with your ace.',
            'Die 5 war als Letzte automatisch dran. Sie konnte nichts aufdecken, weil nur die schlafende Karte verdeckt liegt. Greif die offene 3 mit dem Ass an.',
          ),
          do: { type: 'attack', unit: 72, targets: [64] },
          look: [card(72), card(64)],
        },
        {
          say: t(
            'Hit the 3 again. This time it’s face up, so the second hit will remove it for good.',
            'Triff die 3 noch einmal. Diesmal liegt sie offen, also entfernt der zweite Treffer sie endgültig.',
          ),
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
            [
              'Mia turned over a 4 in lane 3. Its power lets her peek at a face-down card for free.',
              'She looked at your 10 in lane 1.',
            ],
            [
              'Mia hat in Bahn 3 eine 4 aufgedeckt. Dabei darf sie sich ohne weitere Aktion eine verdeckte Karte ansehen.',
              'Sie hat sich deine 10 in Bahn 1 angesehen.',
            ],
          ),
          auto: [
            { type: 'flip', unit: 69 },
            { type: 'peek', unit: 61 },
          ],
        },
        {
          say: t(
            [
              'With the second action Mia’s 8 struck your 9.',
              'Then she put another card face down in lane 3.',
            ],
            [
              'Mit der zweiten Aktion hat Mias 8 deine 9 angegriffen.',
              'Danach hat sie noch eine Karte verdeckt in Bahn 3 gelegt.',
            ],
          ),
          auto: [
            { type: 'attack', unit: 63, targets: [60] },
            { type: 'play', cardId: 'hearts-5', lane: 2 },
          ],
        },
        {
          say: t(
            'Your 9 took 1 damage again. Mia already knows your 10, so turn it over to attack with it.',
            'Deine 9 hat wieder 1 Schaden. Mia kennt deine 10 inzwischen. Deck sie auf, damit sie angreifen kann.',
          ),
          do: { type: 'flip', unit: 61 },
          look: [card(61)],
        },
        {
          say: t(
            'A 10 can hit two targets for 1 damage each in one action. Tap your 10, then the 8 and the other marked card in lane 1.',
            'Eine 10 kann für eine Aktion zwei Ziele mit je 1 Schaden treffen. Tippe auf deine 10, dann auf die 8 und die andere markierte Karte in Bahn 1.',
          ),
          do: { type: 'attack', unit: 61, targets: [63, 70] },
          look: [card(61), card(63), card(70)],
        },
        {
          say: t(
            'Both targets took 1 damage. Why is your 10 hurt too? An open 8 has spikes that deal 1 damage back when attacked.',
            'Beide Ziele haben 1 Schaden. Warum ist auch deine 10 verletzt? Die Stacheln einer offenen 8 geben beim Angriff 1 Schaden zurück.',
          ),
          look: [card(61), card(63)],
        },
        {
          say: t(
            'Open 9s ignore spikes. A 10 can only target an open 9 on its own. Use your pair to finish the 8 safely.',
            'Offene Neunen sind vor Stacheln sicher. Eine 10 darf eine offene 9 nur einzeln angreifen. Erledige die 8 gefahrlos mit deinem Paar.',
          ),
          do: { type: 'attack', unit: 60, targets: [63] },
          look: [card(60), card(63)],
        },
        {
          say: t(
            'Mia drew the last card at the start of her turn. That wakes all six starting cards. They stay face down, but you can now attack them or turn your own over.',
            'Mia hat zu Zugbeginn die letzte Karte gezogen. Damit wachen alle sechs Startkarten auf. Sie bleiben verdeckt, aber du kannst sie jetzt angreifen oder deine eigenen aufdecken.',
          ),
          look: [card(0), card(1), card(2), card(3), card(4), card(5)],
        },
      ],
    },
    {
      title: t('Winning a lane', 'Bahn gewinnen'),
      steps: [
        {
          say: t(
            [
              'Mia put a card in lane 3.',
              'Her last hand card went there too.',
              'With the third action she turned over the wounded card in lane 1, a 10.',
            ],
            [
              'Mia hat eine Karte in Bahn 3 gelegt.',
              'Auch ihre letzte Handkarte kam dorthin.',
              'Mit der dritten Aktion hat sie die verletzte Karte in Bahn 1 aufgedeckt, eine 10.',
            ],
          ),
          auto: [
            { type: 'play', cardId: 'spades-11', lane: 2 },
            { type: 'play', cardId: 'clubs-9', lane: 2 },
            { type: 'flip', unit: 70 },
          ],
        },
        {
          say: t(
            'The pile is empty, so you get no new card. Mia has no hand cards to send into lane 1. If only your cards remain there, the lane is yours for good.',
            'Der Stapel ist leer, also ziehst du nichts nach. Mia hat keine Handkarten mehr für Bahn 1. Sobald dort nur noch deine Karten liegen, gehört sie dir für immer.',
          ),
        },
        {
          say: t(
            'Use your 10 to hit both targets in lane 1. Mia’s 10 already has 1 damage, but the former sleeper is unharmed.',
            'Triff mit deiner 10 beide Ziele in Bahn 1. Mias 10 hat schon 1 Schaden, die ehemalige Schlafkarte ist noch unverletzt.',
          ),
          do: { type: 'attack', unit: 61, targets: [1, 70] },
          look: [card(61), card(70), card(1)],
        },
        {
          say: t(
            'Mia’s 10 fell at 2 damage. The face-down card has 1 damage now. Attack it with your pair to clear the lane.',
            'Mias 10 ist bei 2 Schaden gefallen. Die verdeckte Karte hat jetzt 1 Schaden. Greif sie mit dem Paar an, um die Bahn zu räumen.',
          ),
          do: { type: 'attack', unit: 60, targets: [1] },
          look: [card(60), card(1)],
        },
        {
          say: t(
            'Lane 1 is yours! It stays yours even if you move a card away. Spend your last action to turn over your starting card in lane 2.',
            'Bahn 1 gehört dir! Das bleibt so, auch wenn du eine Karte von dort wegziehst. Deck mit deiner letzten Aktion die Startkarte in Bahn 2 auf.',
          ),
          do: { type: 'flip', unit: 2 },
          look: [card(2)],
        },
        {
          say: t(
            'The Queen lets you bring one of your cards from another lane to hers for free. Bring the 10 from lane 1 so it can hit both targets here.',
            'Die Dame darf ohne weitere Aktion eine deiner Karten aus einer anderen Bahn zu sich holen. Hol die 10 aus Bahn 1, damit sie hier beide Ziele treffen kann.',
          ),
          do: { type: 'move', unit: 61 },
          look: [card(61)],
        },
        {
          say: t(
            [
              'Mia turned over a King in lane 2. No other card of hers is open there.',
              'Then he attacked your 5.',
              'Last, Mia turned over her starting card, a 2.',
            ],
            [
              'Mia hat in Bahn 2 einen König aufgedeckt. Dort liegt keine andere offene Karte von ihr.',
              'Dann hat er deine 5 angegriffen.',
              'Zuletzt hat Mia ihre Startkarte aufgedeckt, eine 2.',
            ],
          ),
          auto: [
            { type: 'flip', unit: 71 },
            { type: 'attack', unit: 71, targets: [67] },
            { type: 'flip', unit: 3 },
          ],
        },
        {
          say: t(
            'The 2 normally makes Mia draw one card and discard one. With an empty pile neither happens. Use your 10 to hit both the 2 and the King.',
            'Die 2 lässt Mia normalerweise eine Karte ziehen und eine abwerfen. Bei leerem Stapel entfällt beides. Triff mit deiner 10 die 2 und den König.',
          ),
          do: { type: 'attack', unit: 61, targets: [3, 71] },
          look: [card(61), card(71), card(3)],
        },
        {
          say: t(
            'Both targets have 1 damage. The 10 already attacked, but the 7 can still fight. Use it to give the King his second hit.',
            'Beide Ziele haben 1 Schaden. Die 10 hat schon angegriffen, die 7 darf noch. Gib dem König mit der 7 den zweiten Treffer.',
          ),
          do: { type: 'attack', unit: 68, targets: [71] },
          look: [card(68), card(71)],
        },
        {
          say: t(
            'Your 5 is hurt but still able to fight. Use your last action to deal the second point of damage to the 2.',
            'Deine 5 ist verletzt, kann aber kämpfen. Nutze die letzte Aktion, um der 2 mit der 5 den zweiten Schaden zuzufügen.',
          ),
          do: { type: 'attack', unit: 67, targets: [3] },
          look: [card(67), card(3)],
        },
        {
          say: t(
            'Mia has no hand cards and no cards in lane 2. You hold lanes 1 and 2, so you win even though Mia still has cards in lane 3.',
            'Mia hat weder Handkarten noch Karten in Bahn 2. Dir gehören Bahn 1 und 2. Damit gewinnst du, obwohl Mia noch Karten in Bahn 3 hat.',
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
      title: t('Variants', 'Varianten'),
      ask: askVariants(),
      steps: [
        {
          say: t(
            'For two players, Heroes & Bannermen adds optional rules. You can end a turn early with any of them. A mage can cast once per turn for free while cards remain to draw.',
            'Zu zweit könnt ihr Teile von Heroes & Bannermen zuschalten. Dann dürft ihr Züge früher beenden. Magier zaubern einmal pro Zug kostenlos, solange der Stapel reicht.',
          ),
        },
        {
          say: t(
            'A warrior is a hero who enters a lane once for free. When the draw pile runs out, a waiting warrior must enter before the turn can end.',
            'Ein Krieger ist ein Held, der einmal kostenlos in eine Bahn kommt. Ist der Stapel leer, muss ein wartender Krieger vor Zugende in eine Bahn.',
          ),
        },
        {
          say: t(
            'With banners you each choose two ranks from your hand before play. They strengthen all your cards of those ranks. With its banner a 10 can hit three targets.',
            'Mit Bannern wählt ihr vor dem Spiel je zwei Werte aus eurer Hand. Alle eigenen Karten dieser Werte werden stärker. Mit ihrem Banner trifft eine 10 bis zu drei Ziele.',
          ),
        },
        {
          say: t(
            'With forts, ending your turn with at least three open cards in a lane gives the other side an extra sleeping card there, once per lane for each side.',
            'Mit Festungen gilt für jede Seite einmal pro Bahn: Beendest du deinen Zug dort mit mindestens drei offenen Karten, bekommt die Gegenseite dort eine Schlafkarte dazu.',
          ),
        },
        {
          say: t(
            'Four players form two teams, and partners sit across from each other. You share your lanes and win together.',
            'Zu viert bildet ihr zwei Teams und sitzt euch im Team gegenüber. Ihr teilt euch eure Bahnen und gewinnt zusammen.',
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
            'With three players there are four lanes and no sleepers. You hold a lane while you are alone in it, and once the draw pile is empty, two lanes win at once.',
            'Zu dritt spielt ihr in vier Bahnen ohne Schlafkarten. Du hältst eine Bahn, solange du dort allein bist. Ist der Stapel leer, gewinnt sofort, wer zwei Bahnen hält.',
          ),
        },
        {
          say: t(
            'In solo play, bet on one side and play both as well as you can. A 3 or 4 is a vampire. It heals 1 damage when its attack defeats a card.',
            'Allein setzt du auf eine Seite und spielst beide, so gut du kannst. Dreien und Vieren sind Vampire. Besiegen sie beim Angriff eine Karte, heilt das 1 Schaden.',
          ),
        },
      ],
    },
  ])
