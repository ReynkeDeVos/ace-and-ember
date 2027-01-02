import { joker, range, type AnySuit } from '#/games/cards'
import {
  card,
  createInferno,
  deckOf,
  type InfernoAction,
  type InfernoCard,
  type InfernoState,
} from '#/games/inferno'
import { spoken, t } from '#/lib/language'

import { FOUR, tableFor, teach } from './lesson'

const SUIT: Record<string, AnySuit> = {
  C: 'clubs',
  D: 'diamonds',
  H: 'hearts',
  S: 'spades',
  // A mage.
  M: 'stars',
}
/** Reads cards from a line such as "H7 M13 S1". J is the Jester. */
const deal = (line: string): InfernoCard[] =>
  line.split(' ').map((name) => {
    const suit = SUIT[name.charAt(0)]
    return suit ? card(Number(name.slice(1)), suit) : joker(1)
  })
const ids = (line: string) => deal(line).map(({ id }) => id)

const HELPERS = deal('C2 H3 S4 M5 D6')
const TAVERN = deckOf(range(1, 10))
const without = (...taken: InfernoCard[][]) =>
  TAVERN.filter(({ id }) => !taken.flat().some((other) => other.id === id))

const attack = (cards: string): InfernoAction => ({ type: 'attack', cardIds: ids(cards) })
const join = (cards: string): InfernoAction => ({ type: 'join', cardIds: ids(cards) })
const suffer = (cards: string): InfernoAction => ({ type: 'suffer', cardIds: ids(cards) })
const choose = (name: string): InfernoAction => ({ type: 'choose', cardId: ids(name)[0]! })
/** Puts these cards on top of the tavern, where the next ones are drawn. */
const onTop =
  (line: string) =>
  (state: InfernoState): InfernoState => {
    const names = ids(line)
    const top = names.flatMap((id) => state.tavern.find((other) => other.id === id) ?? [])
    return { ...state, tavern: [...top, ...state.tavern.filter((other) => !top.includes(other))] }
  }
const ENEMY = spoken(() => t('[aria-label="Enemy"]', '[aria-label="Gegner"]'))
const HELP = spoken(() => t('[aria-label="Your helpers"]', '[aria-label="Deine Helfer"]'))
const ZONE = '[data-zone]'

export const lesson = () =>
  teach<InfernoState, InfernoAction>('inferno', [
    {
      title: t('The first Jack', 'Der erste Bube'),
      kit: {
        groups: [
          { name: t('Castle', 'Schloss'), cards: deckOf([11, 12, 13]) },
          { name: t('Tavern', 'Taverne'), cards: without(HELPERS) },
          { name: t('Helpers', 'Helfer'), cards: HELPERS },
          { name: t('Jesters', 'Narren'), cards: [joker(1), joker(2)] },
        ],
        steps: [
          {
            say: t(
              'Stars are the fifth suit, making 65 cards plus two Jokers. Defeat all the royals in the castle to win.',
              'Sterne sind die fünfte Farbe. Das macht 65 Karten plus zwei Joker. Besiege alle Adligen im Schloss, um zu gewinnen.',
            ),
          },
          {
            say: t(
              'The royals are your enemies. They wait in the castle: Jacks on top, then the Queens, then the Kings. Each rank is shuffled by itself.',
              'Die Adligen sind deine Gegner. Sie warten im Schloss: oben die Buben, dann die Damen, dann die Könige. Jeder Rang wird für sich gemischt.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Only the royal of stars is not shuffled. It always lies under the other four of its rank, so it comes last.',
              'Nur der Stern wird nicht mitgemischt. Er liegt immer unter den anderen vier seines Rangs und kommt als Letzter.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Ace to 10 are the tavern, your shuffled draw pile. When you play alone, you begin with eight cards in your hand.',
              'Ass bis 10 sind die Taverne, dein gemischter Nachziehstapel. Spielst du allein, beginnst du mit acht Karten auf der Hand.',
            ),
            lit: [1],
          },
          {
            say: t(
              'Alone you also get help. A 2, 3, 4, 5 and 6 of five different suits lie beside the table, and so do two Jesters.',
              'Allein bekommst du auch Hilfe. Eine 2, 3, 4, 5 und 6 in fünf verschiedenen Farben liegen neben dem Tisch, und dazu zwei Narren.',
            ),
            lit: [2, 3],
          },
        ],
      },
      start: () => {
        const hand = deal('S6 C7 H4 M4 D8 S2 C3 D9')
        const next = deal('H9 C5 S9 C9 C1 S5 H5 H1 H2 M6 D4 H10 D7 S1 D2 H6 C10 M9')
        return {
          ...createInferno(3),
          enemy: card(11, 'hearts'),
          castle: deal('D11 M11 C12'),
          hands: [hand],
          helpers: HELPERS,
          tavern: [...next, ...without(hand, next, HELPERS)],
        }
      },
      steps: [
        {
          say: t(
            'You go first against four of the usual fifteen royals. A Jack has 20 health and hits for 10.',
            'Du beginnst gegen vier der fünfzehn Adligen. Ein Bube hat 20 Leben und trifft mit 10.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'The number deals damage. The suit adds a power. A royal blocks its own suit’s power, here hearts.',
            'Die Zahl macht Schaden, die Farbe gibt eine Kraft. Jeder Gegner blockiert seine Farbe, hier Herz.',
          ),
        },
        {
          say: t(
            'Play the 6 of Spades for 6 damage. Spades block 6 from each hit by this Jack.',
            'Spiel die Pik-6 für 6 Schaden. Pik fängt bei jedem Schlag dieses Buben 6 ab.',
          ),
          do: attack('S6'),
        },
        {
          say: t(
            'He has 20 − 6 = 14 health left, so he hits back for 10 − 6 = 4. Discard cards worth at least 4 to pay for the hit. Use the 4 of Hearts.',
            'Er hat noch 20 − 6 = 14 Leben und schlägt mit 10 − 6 = 4 zurück. Wirf Karten im Wert von mindestens 4 ab, um den Treffer zu bezahlen. Nimm die Herz-4.',
          ),
          do: suffer('H4'),
        },
        {
          say: t(
            'At turn’s end the enemy takes the top discard for the fire, even if you blocked the whole hit.',
            'Am Zugende nimmt der Gegner die oberste Karte der Ablage für sein Feuer, selbst wenn du alles abwehrst.',
          ),
        },
        {
          say: t(
            'Each card in the fire adds its value to the hit. Your 4 raises it to 14. Your shield leaves 14 − 6 = 8.',
            'Jede Karte im Feuer erhöht den Angriff um ihren Wert. Deine 4 hebt ihn auf 14. Nach deinem Schild bleiben 14 − 6 = 8.',
          ),
          look: [ZONE],
        },
        {
          say: t(
            'Your turn again. Clubs double damage. Play the 7 for his last 14 health.',
            'Du greifst wieder an. Kreuz verdoppelt den Schaden. Spiel die 7 für seine letzten 14 Leben.',
          ),
          do: attack('C7'),
        },
        {
          say: t(
            'An exact hit puts the Jack on top of the tavern. Extra damage would send him to the discard pile.',
            'Genau getroffen! Der Bube kommt oben auf die Taverne. Bei mehr Schaden käme er auf die Ablage.',
          ),
        },
        {
          say: t(
            'No hit back. You start again. Your two attacks and the 4 from the fire went to the discard pile.',
            'Kein Gegenschlag. Du fängst wieder an. Beide Angriffe und die 4 aus dem Feuer liegen auf der Ablage.',
          ),
        },
      ],
    },
    {
      title: t('Mages', 'Magier'),
      steps: [
        {
          say: t(
            'Stars are mages. Play the 4 to look at four cards from the tavern. One will join your attack.',
            'Sterne sind Magier. Spiel die Stern-4 und sieh dir vier Karten der Taverne an. Eine greift mit an.',
          ),
          do: attack('M4'),
        },
        {
          say: t(
            'Choosing another mage would reveal more cards, as many as its own value. Here the Jack is your strongest choice.',
            'Ein weiterer Magier würde so viele Karten aufdecken, wie er selbst zählt. Hier ist der Bube deine stärkste Wahl.',
          ),
        },
        {
          say: t(
            'On your side a Jack counts as 10, a Queen 15 and a King 20. Add the Jack for 4 + 10 = 14 damage.',
            'Bei dir zählt ein Bube 10, eine Dame 15 und ein König 20. Nimm den Buben dazu für 4 + 10 = 14 Schaden.',
          ),
          do: choose('H11'),
        },
        {
          say: t(
            'The three cards you passed over joined the three discards. Hearts put up to the attack value back under the tavern, so all six went back.',
            'Die drei übrigen Karten kamen zu den drei auf der Ablage. Herz mischt bis zu 14 Karten unter die Taverne, so viel wie dein Angriff. Also gingen alle sechs zurück.',
          ),
        },
        {
          say: t(
            'The new Jack has 20 − 14 = 6 health left. Your old shield is gone, so he hits for 10. Stop discarding as soon as you reach 10.',
            'Dem neuen Buben bleiben 20 − 14 = 6 Leben. Dein alter Schild ist weg, also trifft er mit 10. Sobald du 10 erreichst, darfst du keine weitere Karte abwerfen.',
          ),
        },
        {
          say: t(
            'The last card you discard feeds the fire. Pick the 8 first, then the 2, so the Jack only gains 2 attack.',
            'Die letzte Karte, die du abwirfst, landet im Feuer. Wähle erst die 8 und dann die 2. So wird der Angriff des Buben nur um 2 stärker.',
          ),
          do: suffer('D8 S2'),
          ordered: true,
        },
        {
          say: t(
            'The 8 stayed in the discard pile. The 2 raised his hit to 12. Play the 3 of Clubs for his last 6 health.',
            'Die 8 liegt auf der Ablage. Die 2 erhöht den Angriff auf 12. Spiel die Kreuz-3 für die letzten 6 Leben.',
          ),
          do: attack('C3'),
          stack: onTop('D11 C9 C1 S5 H5 H1 H2 M6'),
        },
        {
          say: t(
            'The exact hit put the Jack of Diamonds on top of the tavern. The 2 and 3 joined the discarded 8.',
            'Der genaue Treffer bringt den Karo-Buben auf die Taverne. Die 2 und die 3 kommen zur 8 auf die Ablage.',
          ),
        },
        {
          say: t(
            'When an enemy falls, mage attacks leave the game. Your 4 of Stars and the Jack of Hearts are gone for good.',
            'Fällt ein Gegner, gehen Angriffe mit Magier aus dem Spiel. Die Stern-4 und der Herz-Bube sind weg.',
          ),
        },
      ],
    },
    {
      title: t('The Jack of Stars', 'Der Stern-Bube'),
      steps: [
        {
          say: t(
            'Royals of Stars get 10 extra health, so this Jack has 30. He blocks the mages’ power.',
            'Adlige mit Stern haben 10 Leben mehr, dieser Bube also 30. Er blockiert die Kraft der Magier.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'Play your 9 of Diamonds. It deals 9 and draws up to nine. Only eight fit in your hand.',
            'Spiel die Karo-9. Sie macht 9 Schaden und zieht bis zu neun Karten. Auf die Hand passen nur acht.',
          ),
          do: attack('D9'),
        },
        {
          say: t(
            'If you can’t pay a hit, you lose. With a full hand like this you can also play dead and discard all eight, whatever they’re worth.',
            'Kannst du nicht zahlen, verlierst du. Mit voller Hand wie jetzt kannst du dich auch tot stellen und alle acht Karten abwerfen, egal wie viel sie zählen.',
          ),
        },
        {
          say: t(
            'You drew the Jack you just beat. The Jack of Stars has 21 health left and hits for 10. Pay with the 9 of Clubs, then the ace of Clubs worth 1.',
            'Du hast den besiegten Buben gezogen. Der Stern-Bube hat noch 21 Leben und trifft mit 10. Bezahl erst mit der Kreuz-9, dann mit dem Kreuz-Ass für 1.',
          ),
          do: suffer('C9 C1'),
          ordered: true,
        },
        {
          say: t(
            'The ace raises his hit to 11. Stars also block suits in their fire. Clubs won’t double damage now.',
            'Das Ass erhöht den Angriff auf 11. Sterne sperren auch die Farben im Feuer, hier also Kreuz.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'Equal numbers can attack together up to a total of 12. Each suit uses the full sum.',
            'Gleiche Zahlen dürfen zusammen angreifen, bis zur Summe 12. Jede Farbe wirkt mit der ganzen Summe.',
          ),
        },
        {
          say: t(
            'Play both Fives. Together they deal 10 and give you the powers of both hearts and spades.',
            'Spiel beide Fünfen. Zusammen machen sie 10 Schaden und nutzen die Kraft von Herz und Pik.',
          ),
          do: attack('S5 H5'),
        },
        {
          say: t(
            'The two Fives dealt 10 damage, leaving 11 health. Hearts returned all four discards and spades gave you a shield of 10.',
            'Die beiden Fünfen machen 10 Schaden, also bleiben 11 Leben. Herz bringt alle vier abgelegten Karten zurück. Pik gibt dir einen Schild von 10.',
          ),
        },
        {
          say: t(
            'His hit costs 11 − 10 = 1. You can pay more if the last card takes you over. Discard the 2 of Hearts to save your ace.',
            'Sein Schlag kostet 11 − 10 = 1. Mit der letzten Karte darfst du über den Betrag kommen. Wirf die Herz-2 ab, um dein Ass zu behalten.',
          ),
          do: suffer('H2'),
          stack: onTop('H4 S6 H10 D7 S1 D2 H6'),
        },
        {
          say: t(
            'The 2 raises his attack to 13 and blocks hearts. Your shield still blocks 10, leaving 3.',
            'Die 2 erhöht den Angriff auf 13 und blockiert Herz. Dein Schild fängt weiter 10 ab. Es bleiben 3.',
          ),
        },
        {
          say: t(
            'An ace adds 1 and its suit to one card. Play it with the Jack for the last 11 health.',
            'Ein Ass gibt einer Karte 1 und seine Farbe dazu. Spiel es mit dem Buben für 10 + 1 = 11 Schaden.',
          ),
          do: attack('D11 H1'),
        },
        {
          say: t(
            'Only seven of eleven draws fit. Then the exact hit put the Jack on top of the tavern.',
            'Von elf Karten passen nur sieben auf die Hand. Der genaue Treffer bringt den Buben auf die Taverne.',
          ),
        },
      ],
    },
    {
      title: t('Help in the fire', 'Hilfe im Feuer'),
      steps: [
        {
          say: t(
            'This Queen has 30 health and hits for 15. In a full game Kings follow with 40 and 20.',
            'Diese Dame hat 30 Leben und trifft mit 15. Sonst folgen Könige mit 40 Leben und 20 Angriff.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'Each helper joins a matching card once, up to 12 in total. Play your 4 with the spade helper.',
            'Helfer dürfen einmal bei gleicher Zahl mitkämpfen, bis 12 zusammen. Spiel beide Vieren.',
          ),
          do: attack('H4 S4'),
          look: [HELP()],
        },
        {
          say: t(
            '4 + 4 dealt 8. Hearts returned all seven discards and spades block 8. Pay the remaining 15 − 8 = 7 with the 7 of Diamonds.',
            '4 + 4 macht 8 Schaden. Herz bringt alle sieben Karten der Ablage zurück und Pik schützt dich vor 8 Schaden. Bezahl die übrigen 15 − 8 = 7 mit der Karo-7.',
          ),
          do: suffer('D7'),
        },
        {
          say: t(
            'The 7 in the fire raises her hit to 15 + 7 = 22. Your shield stays, so 22 − 8 = 14 get through.',
            'Die 7 im Feuer erhöht den Angriff auf 15 + 7 = 22. Dein Schild bleibt. Es kommen 22 − 8 = 14 durch.',
          ),
        },
        {
          say: t(
            'A Jester hits once as an 8 and ignores blocked suits. Tap a Jester and choose clubs.',
            'Ein Narr greift als 8 an und umgeht jede Sperre. Tippe auf einen Narren und wähle Kreuz.',
          ),
          do: { type: 'jester', as: 'clubs' },
          look: ['[data-jester="any"]', '[data-jester="clubs"]'],
        },
        {
          say: t(
            'Clubs doubled 8 to 16, leaving the Queen 22 − 16 = 6 health. Pay her hit of 14 with the 10 of Hearts, then the 6 of Hearts. That keeps the bigger card out of the fire.',
            'Kreuz verdoppelt 8 auf 16, also bleiben der Dame 22 − 16 = 6 Leben. Zahle für ihren Schlag von 14 erst die Herz-10, dann die Herz-6. So landet die kleinere im Feuer.',
          ),
          do: suffer('H10 H6'),
          ordered: true,
        },
        {
          say: t(
            'Your 6 went into the fire. The Queen now hits for 15 + 7 + 6 = 28. Your shield blocks 8, leaving 20.',
            'Die 6 ist im Feuer. Die Dame trifft mit 15 + 7 + 6 = 28. Dein Schild fängt 8 ab. Es bleiben 20.',
          ),
        },
        {
          say: t(
            'Finish the Queen with the 6 of Spades. At zero health she can’t hit back.',
            'Spiel die Pik-6 für die letzten 6 Leben der Dame. Mit null Leben schlägt sie nicht zurück.',
          ),
          do: attack('S6'),
        },
        {
          say: t(
            'You beat the last enemy using one Jester, so you earn silver. Using neither earns gold and using both earns bronze.',
            'Du hast alle Gegner besiegt und einen Narren benutzt. Dafür gibt es Silber. Ohne Narren gibt es Gold, mit beiden Bronze.',
          ),
        },
        {
          say: t(
            'When you play alone, you can choose your five helpers before the first move: one of each number, all of different suits.',
            'Spielst du allein, darfst du deine fünf Helfer vor dem ersten Zug selbst wählen: einen je Zahl, alle mit anderer Farbe.',
          ),
        },
      ],
    },
    {
      title: t('Side by side', 'Seite an Seite'),
      topic: 'group',
      names: FOUR,
      scene: tableFor(4),
      start: () => {
        const hands = ['S3 H4 S2 C8 D9', 'D2 C4 H7 H9 C1', 'C3 H8 C6 S1 H1', 'J H6 C9 D8 S7'].map(
          deal,
        )
        const next = deal('D6 C7 C5 S8')
        return {
          ...createInferno(3, 4),
          enemy: card(11, 'clubs'),
          castle: [
            ...deal('H11 S11 D11 M11'),
            ...deal('S12 C12 D12 H12 M12'),
            ...deal('D13 H13 C13 S13 M13'),
          ],
          hands,
          tavern: [...next, ...without(...hands, next)],
        }
      },
      steps: [
        {
          say: t(
            'You take turns and keep your cards secret. With four players you hold up to five cards each, with three it’s six, and with two it’s seven.',
            'Ihr seid reihum dran und haltet eure Karten geheim. Zu viert habt ihr bis zu fünf Karten auf der Hand, zu dritt sechs und zu zweit sieben.',
          ),
        },
        {
          say: t(
            'You go first. Play the 3 of Spades against the Jack of Clubs. Its shield protects the whole group until the Jack falls.',
            'Du fängst an. Spiel die Pik-3 gegen den Kreuz-Buben. Ihr Schild schützt die ganze Gruppe, bis der Bube fällt.',
          ),
          do: attack('S3'),
        },
        {
          say: t(
            'Your teammate Ben added the 3 of Clubs. Anyone may add the same number, up to 12 in total, but never aces. That’s 3 + 3 = 6 damage and a shield of 6.',
            'Dein Mitspieler Ben legt die Kreuz-3 dazu. Gleiche Zahlen dürfen alle ergänzen, bis 12 und ohne Asse. Das macht 3 + 3 = 6 Schaden und einen Schild von 6.',
          ),
          auto: [join('C3')],
        },
        {
          say: t(
            'Ben helped, but only the attacker pays for the hit. That’s you, with 10 − 6 = 4. Discard the 4 of Hearts.',
            'Ben hat geholfen, aber den Treffer bezahlt nur, wer angreift. Das bist du, mit 10 − 6 = 4. Wirf die Herz-4 ab.',
          ),
          do: suffer('H4'),
        },
        {
          say: t(
            'Your teammate Mia is next. She attacked with the 2 of Diamonds, because three of you have room for new cards.',
            'Deine Mitspielerin Mia ist dran. Sie greift mit der Karo-2 an, denn drei von euch haben wieder Platz für neue Karten.',
          ),
          auto: [attack('D2')],
        },
        {
          say: t(
            'Now you can help. Add the 2 of Spades. Both suits then count 2 + 2 = 4, so you draw four cards and the shield grows by 4.',
            'Jetzt kannst du helfen. Leg die Pik-2 dazu. Dann zählen beide Farben 2 + 2 = 4. Ihr zieht also vier Karten, und der Schild wächst um 4.',
          ),
          do: join('S2'),
        },
        {
          say: t(
            'You draw in turn: first Mia, as she attacks, then Ben. Kim’s hand was full already. You got the third card, and the fourth too, because only you still had room.',
            'Gezogen wird reihum: erst Mia, weil sie angreift, dann Ben. Kims Hand war schon voll. Du bekommst die dritte Karte und auch die vierte, denn nur du hast noch Platz.',
          ),
          look: ids('C5 S8').map((id) => `[data-card="${id}"]`),
        },
        {
          say: t(
            'Mia paid for the hit alone. With your 4 in the fire it was 14 − 10 = 4. She gave the 4 of Clubs, as clubs don’t double against this Jack.',
            'Mia bezahlt den Treffer allein. Mit deiner 4 im Feuer sind das 14 − 10 = 4. Sie gibt die Kreuz-4 her, denn Kreuz verdoppelt bei diesem Buben nicht.',
          ),
          auto: [suffer('C4')],
        },
        {
          say: t(
            'Her 4 is in the fire too, so the Jack now hits for 18. Your shared shield takes 10 of that. He has 20 − 6 − 4 = 10 health left.',
            'Auch ihre 4 liegt nun im Feuer, der Bube schlägt also mit 18 zu. Euer Schild fängt davon 10 ab. Ihm bleiben 20 − 6 − 4 = 10 Leben.',
          ),
          look: [ZONE],
        },
      ],
    },
    {
      title: t('Yield and Jester', 'Passen und Narr'),
      topic: 'group',
      names: FOUR,
      steps: [
        {
          say: [
            t(
              'Ben yielded: no attack, so he keeps a card. That helps when your cards do little here.',
              'Ben passt. Er greift nicht an und spart eine Karte. Das hilft, wenn die eigenen Karten hier wenig nützen.',
            ),
            t(
              'He still had to pay for the hit of 18 − 10 = 8, with the 8 of Hearts.',
              'Den Treffer von 18 − 10 = 8 zahlt er trotzdem mit der Herz-8.',
            ),
          ],
          auto: [{ type: 'yield' }, suffer('H8')],
        },
        {
          say: t(
            'If everyone else yielded on their last turn, you have to attack. And if anyone can’t pay for a hit, you all lose.',
            'Haben alle anderen in ihrem letzten Zug gepasst, musst du angreifen. Und kann jemand einen Treffer nicht bezahlen, verliert ihr alle.',
          ),
        },
        {
          say: t(
            'Kim played the Jester, the only one in a group game. The Jack would hit her for 26 − 10 = 16. Now she can pass the attack on to you and pay nothing.',
            'Kim spielt den Narren, in der Gruppe gibt es nur einen. Der Bube würde sie mit 26 − 10 = 16 treffen. So gibt sie den Angriff weiter und zahlt nichts.',
          ),
          auto: [attack('J')],
        },
        {
          say: t(
            'Anyone may take him, even Kim, but has to attack at once. No suit is blocked then, so your clubs will double. Tap “I take it”.',
            'Alle dürfen ihn nehmen, auch Kim selbst, müssen dann aber sofort angreifen. Dabei ist keine Farbe blockiert, dein Kreuz verdoppelt also. Tippe auf „Ich nehme ihn“.',
          ),
          do: { type: 'claim' },
          look: ['[data-move="claim"]'],
        },
        {
          say: t(
            'The Jack has 10 health left. Play the 5 of Clubs, because 5 doubled is exactly 10.',
            'Der Bube hat noch 10 Leben. Spiel die Kreuz-5, denn verdoppelt macht sie genau 10 Schaden.',
          ),
          do: attack('C5'),
        },
        {
          say: t(
            'An exact hit! The Jack of Clubs is on top of the tavern, and whoever draws next gets him. You beat him together, and you attack again.',
            'Genau getroffen! Der Kreuz-Bube liegt oben auf der Taverne. Wer als Nächstes zieht, bekommt ihn. Ihr habt ihn zusammen besiegt, und du greifst gleich wieder an.',
          ),
        },
      ],
    },
  ])
