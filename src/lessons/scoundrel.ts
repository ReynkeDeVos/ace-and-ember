import { cardsOf, range } from '#/games/cards'
import { MAX_HEALTH, type ScoundrelAction, type ScoundrelState } from '#/games/scoundrel'
import { t } from '#/lib/language'

import { deal, ids } from './cards'
import { teach } from './lesson'

const take = (name: string): ScoundrelAction => ({
  type: 'take',
  cardId: ids(name)[0]!,
  barehanded: false,
})
const fists = (name: string): ScoundrelAction => ({
  type: 'take',
  cardId: ids(name)[0]!,
  barehanded: true,
})

/** A small dungeon of 17 cards, played from the first room to the way out. */
export const lesson = () =>
  teach<ScoundrelState, ScoundrelAction>('scoundrel', [
    {
      title: t('The first room', 'Der erste Raum'),
      kit: {
        groups: [
          { name: t('Monsters', 'Monster'), cards: cardsOf(range(1, 13), ['clubs', 'spades']) },
          { name: t('Weapons', 'Waffen'), cards: cardsOf(range(2, 10), ['diamonds']) },
          { name: t('Potions', 'Tränke'), cards: cardsOf(range(2, 10), ['hearts']) },
          {
            name: t('In the box', 'In der Schachtel'),
            cards: cardsOf([1, 11, 12, 13], ['diamonds', 'hearts']),
            out: true,
          },
        ],
        steps: [
          {
            say: t(
              'You play alone with a deck of 52 cards, without Jokers. Get through the dungeon with at least 1 health left.',
              'Du spielst allein mit 52 Karten ohne Joker. Durchquere den Dungeon und behalte dabei mindestens 1 Leben.',
            ),
          },
          {
            say: t(
              'The aces, Jacks, Queens and Kings of hearts and diamonds stay in the box. The other 44 cards become a dungeon.',
              'Asse, Buben, Damen und Könige in Herz und Karo bleiben in der Schachtel. Die anderen 44 Karten werden zum Dungeon.',
            ),
            lit: [3],
          },
          {
            say: t(
              'All 26 clubs and spades are monsters. Their number is their strength: Jack 11, Queen 12, King 13 and ace 14.',
              'Alle 26 Karten in Kreuz und Pik sind Monster. Ihre Zahl ist ihre Stärke: Bube 11, Dame 12, König 13 und Ass 14.',
            ),
            lit: [0],
          },
          {
            say: t(
              'The other two suits help you. Nine diamonds are weapons, and nine hearts are potions.',
              'Die beiden anderen Farben helfen dir. Die neun Karokarten sind Waffen, die neun Herzkarten sind Tränke.',
            ),
            lit: [1, 2],
          },
          {
            say: t(
              'Normally all 44 cards are shuffled into one pile. We’ll use just 17 for practice. Turn the top four face up to make the first room.',
              'Normalerweise mischst du alle 44 Karten zu einem Stapel. Zum Üben nehmen wir nur 17. Die obersten vier liegen als erster Raum offen.',
            ),
            lit: [0, 1, 2],
          },
        ],
      },
      start: () => ({
        v: 1,
        room: deal('S5 D6 H4 C9'),
        dungeon: deal('C4 D9 S13 H10 S3 H9 S1 C1 S12 D8 H6 S4 C10'),
        health: MAX_HEALTH,
        weapon: null,
        discarded: 0,
        taken: 0,
        potionUsed: false,
        avoidedLast: false,
        phase: 'playing',
        score: null,
      }),
      steps: [
        {
          say: t(
            'Four cards are out, so 13 are still in the pile. You start with 20 health. At zero you lose.',
            'Vier Karten liegen offen, also sind noch 13 im Stapel. Du startest mit 20 Leben. Bei null verlierst du.',
          ),
          look: ['[data-pile=""]'],
        },
        {
          say: t(
            'You choose which three cards to face and in what order. The fourth stays for the next room.',
            'Such dir drei der vier Karten aus. Die Reihenfolge bestimmst du selbst. Die vierte bleibt für den nächsten Raum liegen.',
          ),
        },
        {
          say: t(
            'Try fighting without a weapon first. Tap the 5 of Spades and choose Bare hands. You’ll lose the monster’s full strength, 5 health.',
            'Probier zuerst den Kampf ohne Waffe. Tippe auf die Pik-5 und wähle „Bloße Hände“. Du verlierst die volle Stärke des Monsters, also 5 Leben.',
          ),
          do: fists('S5'),
        },
        {
          say: t(
            'That leaves 15 health. Tap the 6 of Diamonds to arm yourself with the axe.',
            'Jetzt hast du noch 15 Leben. Tippe auf die Karo-6, um die Axt zu nehmen.',
          ),
          do: take('D6'),
        },
        {
          say: t(
            'Use the axe on the 9. A weapon blocks damage equal to its number, so you lose just 9 − 6 = 3 health.',
            'Kämpfe mit der Axt gegen die 9. Eine Waffe fängt so viel Schaden ab, wie ihre Zahl angibt. Du verlierst also nur 9 − 6 = 3 Leben.',
          ),
          do: take('C9'),
        },
        {
          say: t(
            'That was your third card. Three new cards filled the gaps, so the pile is down to 10. The potion stayed put.',
            'Das war deine dritte Karte. Drei neue Karten füllen die Lücken, also sind noch 10 im Stapel. Der Trank bleibt liegen.',
          ),
          look: ['[data-card="hearts-4"]'],
        },
      ],
    },
    {
      title: t('Worn weapons', 'Abgenutzte Waffen'),
      steps: [
        {
          say: t(
            'The 9 beside your axe marks its last kill. A used weapon can only hit monsters weaker than its last kill. Even another 9 is too strong.',
            'Die 9 neben der Axt zeigt, welches Monster du zuletzt damit besiegt hast. Die Waffe trifft jetzt nur noch schwächere Monster. Schon eine zweite 9 wäre zu stark.',
          ),
          look: ['[data-card="diamonds-6"]', '[data-card="clubs-9"]'],
        },
        {
          say: t(
            'The 4 is weaker, and the axe takes 6 off. Kill it without a scratch.',
            'Die 4 ist schwächer, und die Axt fängt 6 ab. Besieg sie ohne einen Kratzer.',
          ),
          do: take('C4'),
        },
        {
          say: t(
            'The axe can now only hit below 4. Take the 9 of Diamonds instead. The old weapon and its monsters go away together.',
            'Die Axt trifft jetzt nur noch Monster unter 4. Nimm stattdessen die Karo-9. Die alte Waffe verschwindet mit den besiegten Monstern.',
          ),
          do: take('D9'),
        },
        {
          say: t(
            'A fresh weapon can hit any monster. Use your new sword on the King. You lose 13 − 9 = 4 health.',
            'Eine frische Waffe trifft jedes Monster. Nimm das neue Schwert gegen den König. Du verlierst 13 − 9 = 4 Leben.',
          ),
          do: take('S13'),
        },
        {
          say: t(
            'You’re down to 8 health. Fighting the King first left the sword ready for anything below 13, even a Queen.',
            'Dir bleiben 8 Leben. Weil du mit dem König angefangen hast, trifft das Schwert noch alles unter 13, sogar eine Dame.',
          ),
          look: ['[data-card="diamonds-9"]', '[data-card="spades-13"]'],
        },
      ],
    },
    {
      title: t('Potions', 'Tränke'),
      steps: [
        {
          say: t(
            'A potion gives you back its number in health. Drink the 10 to go from 8 to 18.',
            'Ein Trank gibt dir so viele Leben zurück, wie die Zahl angibt. Trink die 10, dann kommst du von 8 auf 18.',
          ),
          do: take('H10'),
        },
        {
          say: t(
            'Only the first potion in a room heals. A second one is thrown away. We do that with the 4, because the 9 is worth more later.',
            'Nur der erste Trank in einem Raum heilt. Ein zweiter wird weggeworfen. Das machen wir mit der 4, denn die 9 ist später mehr wert.',
          ),
          do: take('H4'),
        },
        {
          say: t(
            'The sword would block all 3 damage but then only hit below 3. Use bare hands and spend 3 health to keep the sword sharp.',
            'Das Schwert würde den ganzen Schaden abfangen, danach aber nur noch Monster unter 3 treffen. Kämpfe mit bloßen Händen. Das kostet 3 Leben, schont aber das Schwert.',
          ),
          do: fists('S3'),
        },
        {
          say: t(
            'You have 15 health. You left the 9 of Hearts for this room, where the first potion heals again.',
            'Du hast noch 15 Leben. Die Herz-9 hast du für diesen Raum aufgehoben. Hier heilt der erste Trank wieder.',
          ),
          look: ['[data-card="hearts-9"]'],
        },
      ],
    },
    {
      title: t('Running away', 'Weglaufen'),
      steps: [
        {
          say: t(
            'Each ace counts as 14. Your sword only hits below 13, so even one ace would leave you with just 1 health.',
            'Jedes Ass zählt 14. Dein Schwert trifft nur unter 13. Schon nach einem Ass hättest du nur noch 1 Leben.',
          ),
          look: ['[data-card="spades-1"]', '[data-card="clubs-1"]'],
        },
        {
          say: t(
            'As long as you have not faced a card in it, you may avoid the whole room. Run!',
            'Solange du dich hier noch keiner Karte gestellt hast, darfst du den ganzen Raum auslassen. Lauf!',
          ),
          do: { type: 'avoid' },
        },
        {
          say: t(
            'All four cards went under the pile and four new ones came out. You can’t skip two rooms in a row, so you must face this one.',
            'Alle vier Karten wandern unter den Stapel, vier neue kommen von oben. Du darfst keine zwei Räume in Folge auslassen. Hier musst du also bleiben.',
          ),
        },
        {
          say: t(
            'Drink the 6. Your health never goes above 20, so you only gain 5.',
            'Trink die 6. Mehr als 20 Lebenspunkte gehen nicht, also bekommst du nur 5.',
          ),
          do: take('H6'),
        },
        {
          say: t(
            'Use the sword on the 10 first. It blocks 9, so you lose 1 health and still have 19.',
            'Nimm das Schwert zuerst gegen die 10. Es fängt 9 ab. Du verlierst 1 Leben und hast noch 19.',
          ),
          do: take('C10'),
        },
        {
          say: t(
            'The 4 is below 10, so the sword still works. It blocks all 4 damage.',
            'Die 4 liegt unter 10, also trifft dein Schwert noch. Es fängt den ganzen Schaden ab.',
          ),
          do: take('S4'),
        },
        {
          say: t(
            'The two aces and the Queen are back from the room you skipped. The 8 of Diamonds stayed on the table because you left it behind.',
            'Die beiden Asse und die Dame aus dem ausgelassenen Raum sind zurück. Die Karo-8 liegt noch da, weil du sie übrig gelassen hast.',
          ),
          look: ['[data-card="diamonds-8"]'],
        },
      ],
    },
    {
      title: t('The way out', 'Der Weg hinaus'),
      steps: [
        {
          say: t(
            'Your sword only hits below 4. Trade it for the fresh sword worth 8 so you can fight an ace.',
            'Dein Schwert trifft nur noch unter 4. Tausche es gegen das frische Schwert mit Stärke 8, damit du ein Ass angreifen kannst.',
          ),
          do: take('D8'),
        },
        {
          say: t(
            'Fight the ace of Spades first. The sword blocks 8 of its 14, so you lose 6 health.',
            'Kämpfe zuerst mit dem Schwert gegen das Pik-Ass. Von den 14 fängt es 8 ab. Du verlierst 6 Leben.',
          ),
          do: take('S1'),
        },
        {
          say: t(
            'The Queen is worth 12, below the ace’s 14. Use the sword again. You lose 12 − 8 = 4 of your 13 health.',
            'Die Dame zählt 12, weniger als das Ass mit 14. Nimm wieder das Schwert. Von deinen 13 Leben verlierst du 12 − 8 = 4.',
          ),
          do: take('S12'),
        },
        {
          say: t(
            'Only the potion was left in the pile to join the ace. You can’t skip this short room. To get out, you must clear both cards.',
            'Nur der Trank war noch im Stapel und kommt zum Ass dazu. Diesen kleinen Raum kannst du nicht auslassen. Für den Ausgang brauchst du beide Karten.',
          ),
        },
        {
          say: t(
            'The ace is too strong for a sword that only hits below 12. Bare hands cost 14 and you have just 9 health. Drink the 9 first.',
            'Das Schwert trifft nur unter 12 und hilft dir gegen das Ass nicht. Mit bloßen Händen kostet es 14 Leben und du hast nur 9. Trink zuerst die 9.',
          ),
          do: take('H9'),
        },
        {
          say: t(
            'The potion raised your health from 9 to 18. Now you can afford to lose 14. Beat the last ace with bare hands.',
            'Der Trank hat deine Leben von 9 auf 18 erhöht. Jetzt kannst du 14 verlieren. Besiege das letzte Ass mit bloßen Händen.',
          ),
          do: fists('C1'),
        },
        {
          say: t(
            'You made it out with 18 − 14 = 4 health. Each life you kept scores 1 point, so you get 4 points.',
            'Du bist draußen und hast noch 18 − 14 = 4 Leben. Jedes übrige Leben zählt einen Punkt, also bekommst du 4 Punkte.',
          ),
        },
        {
          say: t(
            'End on a full 20 with a potion as your last card, and its number counts on top.',
            'Endest du mit vollen 20 und einem Trank als letzter Karte, zählt seine Zahl noch dazu.',
          ),
        },
        {
          say: t(
            'If you die, add up the strength of the monsters still in the pile. That’s how many points you lose, starting from zero.',
            'Wenn du stirbst, zählst du die Stärke der Monster zusammen, die noch im Stapel liegen. So viele Minuspunkte bekommst du.',
          ),
        },
      ],
    },
  ])
