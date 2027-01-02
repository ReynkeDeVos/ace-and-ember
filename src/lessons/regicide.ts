import { cardsOf, joker, range } from '#/games/cards'
import { createRegicide, type RegicideAction, type RegicideState } from '#/games/regicide'
import { spoken, t } from '#/lib/language'

import { deal, ids, one, without } from './cards'
import { tableFor, teach, THREE } from './lesson'

const attack = (cards: string): RegicideAction => ({ type: 'attack', cardIds: ids(cards) })
const suffer = (cards: string): RegicideAction => ({ type: 'suffer', cardIds: ids(cards) })
const ENEMY = spoken(() => t('[aria-label="Enemy"]', '[aria-label="Gegner"]'))
/** Yield, or Me after a Jester. */
const FIRST_BUTTON = '.auto-cols-fr > button:first-child'

export const lesson = () =>
  teach<RegicideState, RegicideAction>('regicide', [
    {
      title: t('The first Jack', 'Der erste Bube'),
      kit: {
        groups: [
          { name: t('Castle', 'Schloss'), cards: cardsOf([11, 12, 13]) },
          { name: t('Tavern', 'Taverne'), cards: cardsOf(range(1, 10)) },
          { name: t('Jesters', 'Narren'), cards: [joker(1), joker(2)] },
        ],
        steps: [
          {
            say: t(
              'You play alone with 52 cards and two Jokers. Defeat every royal in the castle to win.',
              'Du spielst allein mit 52 Karten und zwei Jokern. Besiege alle Adligen im Schloss, um zu gewinnen.',
            ),
          },
          {
            say: t(
              'The Jacks, Queens and Kings are your enemies. They wait in the castle: Jacks on top, then the Queens, then the Kings.',
              'Buben, Damen und Könige sind deine Gegner. Sie warten im Schloss: oben die Buben, dann die Damen, dann die Könige.',
            ),
            lit: [0],
          },
          {
            say: t(
              'The cards from ace to 10 are the tavern, your draw pile. When you play alone, you begin with eight of them in your hand.',
              'Die Karten von Ass bis 10 sind die Taverne, dein Nachziehstapel. Spielst du allein, beginnst du mit acht davon auf der Hand.',
            ),
            lit: [1],
          },
          {
            say: t(
              'The two Jokers are Jesters. When you play alone, both wait beside the table to help you out of trouble.',
              'Die zwei Joker sind Narren. Spielst du allein, liegen beide neben dem Tisch bereit und helfen dir aus der Not.',
            ),
            lit: [2],
          },
          {
            say: t(
              'The Jacks are shuffled by themselves, and so are the Queens and the Kings. So you never know which suit comes next. The tavern is shuffled as well.',
              'Die Buben werden für sich gemischt, ebenso die Damen und die Könige. Du weißt also nie, welche Farbe als Nächstes kommt. Auch die Taverne wird gemischt.',
            ),
            lit: [0, 1],
          },
        ],
      },
      start: () => {
        const hand = deal('S6 C7 H4 D3 C2 H9 S2 D8')
        const next = deal('S10 C8 C3 H3 S3 C1 S5 D6 H1 S1 D10 H10 C10 C9 H8 D7 H5 D4')
        return {
          ...createRegicide(3),
          enemy: one('D11'),
          castle: deal('C11 D12 S13'),
          hands: [hand],
          tavern: [...next, ...without(cardsOf(range(1, 10)), hand, next)],
        }
      },
      steps: [
        {
          say: t(
            'We’ll face four of the usual twelve enemies. You attack first. A Jack has 20 health and only hits back if still standing.',
            'Zum Üben kämpfen wir gegen vier der zwölf Gegner. Du greifst zuerst an. Ein Bube hat 20 Leben und schlägt nur zurück, wenn er noch steht.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'A card’s number deals damage. Its suit adds a power. The Jack of Diamonds blocks the power of diamonds, but you can still hurt him with them.',
            'Die Zahl deiner Karte gibt den Schaden an, die Farbe eine Zusatzkraft. Der Karo-Bube blockiert die Kraft von Karo. Der Schaden zählt trotzdem.',
          ),
        },
        {
          say: t(
            'Play the 6 of Spades. It deals 6 damage and gives you a shield that blocks 6 from every hit by this Jack.',
            'Spiel die Pik-6. Sie macht 6 Schaden und gibt dir einen Schild. Er fängt bei jedem Schlag dieses Buben 6 ab.',
          ),
          do: attack('S6'),
        },
        {
          say: t(
            'The Jack has 20 − 6 = 14 health left, so he hits back. A Jack hits for 10. Your shield blocks 6, leaving 4.',
            'Der Bube hat noch 20 − 6 = 14 Leben und schlägt zurück. Ein Bube trifft mit 10. Dein Schild fängt 6 ab, also bleiben 4.',
          ),
        },
        {
          say: t(
            'Pay for the hit by discarding cards worth at least 4. Discard the 4 of Hearts. Suit powers only work when you attack.',
            'Wirf Karten im Wert von mindestens 4 ab, um den Treffer zu bezahlen. Nimm die Herz-4. Die Kraft der Farbe wirkt nur beim Angriff.',
          ),
          do: suffer('H4'),
        },
        {
          say: t(
            'You’ve paid, so it’s your turn to attack again. Clubs double the damage. Play the 7 to deal 7 + 7 = 14.',
            'Du hast bezahlt und greifst wieder an. Kreuz verdoppelt den Schaden. Spiel die 7 für 7 + 7 = 14 Schaden.',
          ),
          do: attack('C7'),
        },
        {
          say: t(
            'The Jack lost exactly 6 + 14 = 20 health. An exact hit puts him on top of the tavern. Your two attack cards join the discarded 4.',
            'Der Bube hat genau 6 + 14 = 20 Leben verloren. So kommt er oben auf die Taverne. Deine beiden Angriffskarten kommen zur 4 auf die Ablage.',
          ),
        },
        {
          say: t(
            'A defeated enemy can’t hit back. The next one steps out and you attack again. Your shield was only good against the first Jack.',
            'Ein besiegter Gegner schlägt nicht zurück. Der nächste kommt aus dem Schloss und du greifst wieder an. Dein Schild galt nur gegen den ersten Buben.',
          ),
        },
      ],
    },
    {
      title: t('Fresh cards', 'Frische Karten'),
      steps: [
        {
          say: t(
            'Play the 8 of Diamonds for 8 damage. Diamonds let you draw up to their value. You’ll have four cards left, so only four more fit in your hand of eight.',
            'Spiel die Karo-8 für 8 Schaden. Bei Karo darfst du so viele Karten ziehen, wie die Zahl angibt. Dir bleiben vier Karten, also passen nur vier dazu.',
          ),
          do: attack('D8'),
        },
        {
          say: t(
            'You drew the Jack you defeated first. The new Jack has 12 health left. Without a shield you take all 10, so discard the 10 of Spades.',
            'Du hast den ersten Buben gezogen. Der neue hat noch 12 Leben. Ohne Schild musst du die vollen 10 bezahlen. Wirf die Pik-10 ab.',
          ),
          do: suffer('S10'),
        },
        {
          say: t(
            'Play the 9 of Hearts. Hearts put discarded cards back under the tavern so you can draw them later. The 9 can return nine, but there are only four.',
            'Spiel die Herz-9. Herz mischt abgelegte Karten unten in die Taverne, damit du sie später ziehen kannst. Die 9 holt bis zu neun zurück, hier liegen nur vier.',
          ),
          do: attack('H9'),
        },
        {
          say: t(
            'The 9 left the Jack with 12 − 9 = 3 health. His hit still costs 10. Discard the 8 and 2 of Clubs together.',
            'Nach der 9 hat der Bube noch 12 − 9 = 3 Leben. Sein Schlag kostet immer noch 10. Wirf Kreuz-8 und Kreuz-2 zusammen ab.',
          ),
          do: suffer('C8 C2'),
        },
        {
          say: t(
            'The Jack of Clubs blocks his own suit’s power. Your 3 of Clubs would deal just 3, enough for an exact hit. But you need fresh cards.',
            'Der Kreuz-Bube blockiert die Kraft seiner eigenen Farbe. Die Kreuz-3 macht also nur 3 Schaden und würde genau treffen. Aber du brauchst neue Karten.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'On your side a Jack counts as 10, a Queen 15 and a King 20. Play the Jack of Diamonds to hit for 10 and draw cards.',
            'Auf deiner Seite zählt ein Bube 10, eine Dame 15 und ein König 20. Spiel den Karo-Buben für 10 Schaden und neue Karten.',
          ),
          do: attack('D11'),
        },
        {
          say: t(
            'You had room for five cards, so you drew five. The hit of 10 was more than the 3 needed, so the enemy went to the discard pile with your attacks.',
            'Du hattest Platz für fünf Karten und hast fünf gezogen. 10 Schaden waren mehr als die nötigen 3. Darum liegt der Gegner mit deinen Angriffen auf der Ablage.',
          ),
        },
      ],
    },
    {
      title: t('Two at once', 'Zwei auf einmal'),
      steps: [
        {
          say: t(
            'The Queen of Diamonds has 30 health and hits for 15. Her suit blocks your draws from diamonds.',
            'Die Karo-Dame hat 30 Leben und schlägt mit 15 zu. Gegen sie kannst du mit Karo keine Karten ziehen.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'You can play two to four cards of the same number together, if they add up to 10 at most. Play these three Threes.',
            'Du kannst zwei bis vier Karten mit derselben Zahl zusammen spielen, wenn sie höchstens 10 ergeben. Spiel diese drei Dreien.',
          ),
          do: attack('C3 H3 S3'),
        },
        {
          say: t(
            'The three Threes add up to 9. Each suit uses that total. Clubs dealt 18 damage and hearts returned all six discards to the tavern.',
            'Die drei Dreien ergeben 9. Jede Farbe nutzt die ganze Summe. Kreuz macht 18 Schaden und Herz bringt alle sechs abgelegten Karten zurück in die Taverne.',
          ),
        },
        {
          say: t(
            'Spades gave you a shield of 9. The Queen still has 12 health, so she hits back for 15 − 9 = 6. Discard the 6.',
            'Pik gibt dir einen Schild von 9. Die Dame hat noch 12 Leben und schlägt mit 15 − 9 = 6 zurück. Wirf die 6 ab.',
          ),
          do: suffer('D6'),
        },
        {
          say: t(
            'An ace is an animal companion. It joins one other card and adds 1 and its suit. Play the 5 with the ace.',
            'Ein Ass ist ein Tiergefährte. Es begleitet eine andere Karte und gibt ihr 1 und seine Farbe dazu. Spiel die 5 mit dem Ass.',
          ),
          do: attack('S5 C1'),
        },
        {
          say: t(
            '5 + 1 makes 6. Clubs double it to 12, just what the Queen had left. She goes on top of the tavern.',
            '5 + 1 ergibt 6. Kreuz verdoppelt auf 12, genau so viel Leben hatte die Dame noch. Sie kommt oben auf die Taverne.',
          ),
        },
      ],
    },
    {
      title: t('A tight spot', 'In der Klemme'),
      steps: [
        {
          say: t(
            'The King of Spades has 40 health and hits for 20. As a spade, he blocks the power that would shield you.',
            'Der Pik-König hat 40 Leben und schlägt mit 20 zu. Weil er selbst Pik ist, kannst du dich mit Pik nicht schützen.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'Play the 3 of Diamonds. It deals 3 damage and draws three cards, starting with the Queen you just defeated.',
            'Spiel die Karo-3. Sie macht 3 Schaden und zieht drei Karten. Die erste ist die Dame, die du gerade besiegt hast.',
          ),
          do: attack('D3'),
        },
        {
          say: t(
            'The King has 37 health left and hits for 20. Your Queen, 2 and two aces add up to just 15 + 2 + 1 + 1 = 19. If you can’t pay, you lose.',
            'Der König hat noch 37 Leben und trifft mit 20. Dame, 2 und zwei Asse ergeben nur 15 + 2 + 1 + 1 = 19. Kannst du nicht zahlen, verlierst du.',
          ),
        },
        {
          say: t(
            'A solo Jester lets you discard your whole hand and draw up to eight, before attacking or paying. Tap Jester, then Use it.',
            'Allein kannst du vor dem Angriff oder vor dem Bezahlen mit einem Narren deine Hand abwerfen und bis zu acht Karten ziehen. Tippe auf „Narr“, dann auf „Einsetzen“.',
          ),
          do: { type: 'refill' },
        },
        {
          say: t(
            'You have eight fresh cards and one Jester left. You still owe 20. Pay with the 10 of Hearts and the 10 of Diamonds.',
            'Du hast acht neue Karten und noch einen Narren. Du musst immer noch 20 bezahlen. Nimm die Herz-10 und die Karo-10.',
          ),
          do: suffer('D10 H10'),
        },
        {
          say: t(
            'You saved the 10 of Clubs for the attack. Play it now for double damage, 2 × 10 = 20.',
            'Die Kreuz-10 hast du für den Angriff aufgehoben. Spiel sie jetzt für doppelten Schaden, also 2 × 10 = 20.',
          ),
          do: attack('C10'),
        },
        {
          say: t(
            'The King still has 37 − 20 = 17 health. Pay for his hit with 8 + 7 + 5 = 20 so you can keep the 9 of Clubs.',
            'Der König hat noch 37 − 20 = 17 Leben. Bezahl seinen Schlag mit 8 + 7 + 5 = 20, damit du die Kreuz-9 behältst.',
          ),
          do: suffer('H8 D7 H5'),
        },
        {
          say: t(
            'The 9 of Clubs deals 18. That’s more than the 17 you need to defeat the last King. Play it!',
            'Die Kreuz-9 macht 18 Schaden. Das ist mehr als die 17, die du für den letzten König brauchst. Spiel sie!',
          ),
          do: attack('C9'),
        },
        {
          say: t(
            'You freed the castle with one Jester, so you earn silver. Using neither earns gold and using both earns bronze.',
            'Du hast das Schloss mit einem Narren befreit. Dafür gibt es Silber. Ohne Narren gibt es Gold, mit beiden Bronze.',
          ),
        },
      ],
    },
    {
      title: t('With friends', 'Mit Freunden'),
      topic: 'group',
      names: THREE,
      scene: tableFor(3),
      start: () => {
        const hands = ['C6 C5 C4 C3 H8 H2', 'S6 H4 S3 H7 D2 H6', 'S2 H5 C10 C9 C7 D8'].map(deal)
        // The Jack of Hearts comes on top of these. Then Ben draws first, you second and Mia third.
        const next = deal('J S9 H10 C2 D5 S8 D3')
        return {
          ...createRegicide(3, 3),
          enemy: one('H11'),
          castle: deal('C11 S11 D11 H12 S12 C12 D12 C13 D13 S13 H13'),
          hands,
          tavern: [...next, ...without(cardsOf(range(1, 10)), next, ...hands)],
        }
      },
      steps: [
        {
          say: t(
            'With three players you each hold up to 6 cards, with two 7 and with four 5. Don’t tell each other what you hold. You win or lose together.',
            'Zu dritt habt ihr je bis zu 6 Karten, zu zweit 7 und zu viert 5. Verratet euch nicht, was ihr habt. Ihr gewinnt oder verliert zusammen.',
          ),
        },
        {
          say: t(
            'You go first. Clubs hit hardest, and the Jack of Hearts doesn’t block them. Play the 6 of Clubs for 2 × 6 = 12 damage.',
            'Du fängst an. Kreuz trifft am härtesten, und der Herz-Bube blockiert es nicht. Spiel die Kreuz-6 für 2 × 6 = 12 Schaden.',
          ),
          do: attack('C6'),
        },
        {
          say: t(
            'He has 8 health left and hits for 10. Only the attacker pays, so that’s you. Discard the 8 and 2 of Hearts. He blocks their power anyway.',
            'Er hat noch 8 Leben und trifft mit 10. Nur wer angegriffen hat, bezahlt, also du. Wirf Herz-8 und Herz-2 ab. Ihre Kraft blockiert er sowieso.',
          ),
          do: suffer('H8 H2'),
        },
        {
          say: [
            t(
              'Your teammate Mia played the 6 of Spades. The Jack has 2 health left.',
              'Deine Mitspielerin Mia hat die Pik-6 gespielt. Der Bube hat noch 2 Leben.',
            ),
            t(
              'Her shield protects all of you from him. So she only paid 4.',
              'Ihr Schild schützt euch alle vor ihm. Darum hat sie nur 4 bezahlt.',
            ),
          ],
          auto: [attack('S6'), suffer('H4')],
        },
        {
          say: [
            t(
              'Your teammate Ben beat him exactly with the 2 of Spades and went again.',
              'Dein Mitspieler Ben hat ihn mit der Pik-2 genau besiegt und war gleich noch mal dran.',
            ),
            t(
              'His 5 of Hearts returned five cards to the tavern.',
              'Die Herz-5 hat fünf Karten zurückgeholt.',
            ),
            t('He paid the Jack of Clubs 10.', 'Dem Kreuz-Buben hat er 10 bezahlt.'),
          ],
          auto: [attack('S2'), attack('H5'), suffer('C10')],
        },
        {
          say: t(
            'If you attack, you keep 9 at most, but the hit costs 10. If anyone can’t pay, you all lose. In a group you may take the hit without attacking. Tap Yield.',
            'Greifst du an, bleiben dir höchstens 9 für den Treffer von 10. Kann jemand nicht zahlen, verliert ihr alle. In der Gruppe darfst du auch nur bezahlen. Tippe auf „Passen“.',
          ),
          do: { type: 'yield' },
          look: [FIRST_BUTTON],
        },
        {
          say: t(
            'Now discard all three: 3 + 4 + 5 = 12. You can’t yield if everyone else yielded on their last turn. Somebody has to keep fighting.',
            'Wirf jetzt alle drei ab: 3 + 4 + 5 = 12. Haben alle anderen zuletzt gepasst, darfst du nicht auch noch passen. Irgendwer muss ja weiterkämpfen.',
          ),
          do: suffer('C3 C4 C5'),
        },
        {
          say: [
            t(
              'Mia played the 3 of Spades. The Jack of Clubs has 12 health left.',
              'Mia hat die Pik-3 gespielt. Der Kreuz-Bube hat noch 12 Leben.',
            ),
            t(
              'Her new shield leaves a hit of 7. She paid it with a 7.',
              'Mit ihrem neuen Schild trifft er nur noch mit 7. Die hat sie bezahlt.',
            ),
          ],
          auto: [attack('S3'), suffer('H7')],
        },
        {
          say: [
            t(
              'Ben played the 8 of Diamonds. You all drew in turn: Ben first, then you, then Mia, until eight cards were dealt.',
              'Ben hat die Karo-8 gespielt. Ihr habt reihum gezogen: erst Ben, dann du, dann Mia, bis acht Karten verteilt waren.',
            ),
            t('Only he paid for the hit.', 'Den Treffer hat nur er bezahlt.'),
          ],
          auto: [attack('D8'), suffer('C7')],
        },
        {
          say: t(
            'The Jack has 4 health left, but he blocks clubs, so your 2 of Clubs deals just 2. Play the Jester. It breaks his block and skips his hit.',
            'Der Bube hat noch 4 Leben, aber er blockiert Kreuz. Deine Kreuz-2 macht also nur 2 Schaden. Spiel den Narren. Er hebt die Blockade auf, und der Schlag fällt aus.',
          ),
          do: attack('J'),
        },
        {
          say: t(
            'Whoever plays the Jester picks who goes next. It can be anyone, even you. You hold just the right card, so tap Me.',
            'Wer den Narren spielt, bestimmt, wer weiterspielt. Das darf jede Person sein, auch du selbst. Du hast genau die richtige Karte, also tippe auf „Ich“.',
          ),
          do: { type: 'chooseNext', player: 0 },
          look: [FIRST_BUTTON],
        },
        {
          say: t(
            'Now clubs count double against the Jack of Clubs too. Play the 2 of Clubs for exactly 4 damage.',
            'Jetzt zählt Kreuz auch gegen den Kreuz-Buben doppelt. Spiel die Kreuz-2 für genau 4 Schaden.',
          ),
          do: attack('C2'),
        },
        {
          say: t(
            'That’s two Jacks beaten together! With three players this was the only Jester in the deck. With four there are two, with two there are none.',
            'Zwei Buben habt ihr zusammen besiegt! Zu dritt war das der einzige Narr im Deck. Zu viert sind es zwei, zu zweit gibt es keinen.',
          ),
        },
      ],
    },
  ])
