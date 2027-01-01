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
              'This is all we need: one ordinary deck of 52 cards, without Jokers.',
              'Mehr brauchen wir nicht: ein normales Deck aus 52 Karten, ohne Joker.',
            ),
          },
          {
            say: t(
              'The red aces and the red Jacks, Queens and Kings stay in the box. The other 44 cards become a dungeon.',
              'Die roten Asse und die roten Buben, Damen und Könige bleiben in der Schachtel. Die anderen 44 Karten werden zum Dungeon.',
            ),
            lit: [3],
          },
          {
            say: t(
              'All 26 black cards are monsters. Their number is their strength: Jack 11, Queen 12, King 13 and ace 14.',
              'Alle 26 schwarzen Karten sind Monster. Ihre Zahl ist ihre Stärke: Bube 11, Dame 12, König 13 und Ass 14.',
            ),
            lit: [0],
          },
          {
            say: t(
              'The red cards help you. Nine diamonds are weapons, and nine hearts are potions.',
              'Die roten Karten helfen dir. Die neun Karokarten sind Waffen, die neun Herzkarten sind Tränke.',
            ),
            lit: [1, 2],
          },
          {
            say: t(
              'The 44 cards are shuffled into one closed pile, and four of them are turned open in front of you. What comes next can be anything.',
              'Die 44 Karten werden zu einem verdeckten Stapel gemischt, und vier davon liegen offen vor dir. Was danach kommt, kann alles sein.',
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
            'Welcome, scoundrel. The dungeon is the pile up here. A real one has 44 cards, this small one only 17. Get out alive!',
            'Willkommen, Schurke. Der Stapel hier oben ist der Dungeon. Ein echter hat 44 Karten, dieser kleine nur 17. Komm lebend heraus!',
          ),
          look: ['[data-pile=""]'],
        },
        {
          say: t(
            'Four cards make a room. Face three of them, in any order. The fourth one waits for the next room.',
            'Vier Karten sind ein Raum. Dreien davon musst du dich stellen, in beliebiger Reihenfolge. Die vierte bleibt für den nächsten Raum liegen.',
          ),
        },
        {
          say: t(
            'A monster! You have no weapon yet, so beat the 5 with bare hands. It costs you 5 of your 20 health.',
            'Ein Monster! Du hast noch keine Waffe, also schlag die 5 mit bloßen Händen. Das kostet dich 5 deiner 20 Lebenspunkte.',
          ),
          do: fists('S5'),
        },
        {
          say: t(
            'That hurt. Diamonds are weapons. Pick up the axe.',
            'Das tat weh. Karokarten sind Waffen. Nimm dir die Axt.',
          ),
          do: take('D6'),
        },
        {
          say: t(
            'A weapon takes its number off the hit. The monster has 9 and your axe 6, so you only lose 3.',
            'Eine Waffe fängt so viel ab, wie ihre Zahl sagt. Das Monster hat 9 und deine Axt 6, also verlierst du nur 3.',
          ),
          do: take('C9'),
        },
        {
          say: t(
            'Three cards are done, so three new ones came in. The potion you left is still here.',
            'Drei Karten sind geschafft, also kamen drei neue. Der Trank, den du liegen gelassen hast, ist noch da.',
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
            'Look at your axe. It has beaten a 9, so from now on it only hits weaker monsters. Even another 9 is too strong.',
            'Schau auf deine Axt. Sie hat eine 9 besiegt, also trifft sie ab jetzt nur noch schwächere Monster. Schon eine zweite 9 wäre zu stark.',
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
            'But now the axe only hits below 4, and a King is waiting. Take the new sword. It replaces the axe.',
            'Aber jetzt trifft die Axt nur noch Monster unter 4, und ein König wartet. Nimm das neue Schwert. Es ersetzt die Axt.',
          ),
          do: take('D9'),
        },
        {
          say: t(
            'A fresh weapon hits everything. Jack counts 11, Queen 12 and King 13. So the King costs you 4.',
            'Eine frische Waffe trifft alles. Der Bube zählt 11, die Dame 12 und der König 13. Der König kostet dich also 4.',
          ),
          do: take('S13'),
        },
        {
          say: t(
            'Always fight the strong ones first. This sword can still hit everything up to a Queen.',
            'Kämpf immer zuerst gegen die Starken. Dieses Schwert trifft jetzt noch alles bis zur Dame.',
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
            'You have 8 health left. Hearts are potions: drink the 10.',
            'Du hast noch 8 Lebenspunkte. Herzkarten sind Tränke: Trink die 10.',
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
            'With the sword, the 3 would cost nothing. But then it would only hit monsters below 3. Bare hands always work, so spare the sword.',
            'Mit dem Schwert würde dich die 3 nichts kosten. Aber danach träfe es nur noch Monster unter 3. Bloße Hände gehen immer, also schone es.',
          ),
          do: fists('S3'),
        },
        {
          say: t(
            'That is the trick: decide what you carry over. The 9 of Hearts comes with you, and in the new room potions work again.',
            'Das ist der Trick: Du entscheidest, was liegen bleibt. Die Herz 9 kommt in den nächsten Raum mit, und dort wirkt wieder ein Trank.',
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
            'Two aces and a Queen! The ace is the worst monster of all: it counts 14.',
            'Zwei Asse und eine Dame! Das Ass ist das schlimmste Monster von allen: Es zählt 14.',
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
            'Those four now lie at the bottom of the dungeon and will come back. You can never avoid two rooms in a row, so here you must fight.',
            'Diese vier liegen jetzt ganz unten im Dungeon und kommen wieder. Zwei Räume hintereinander darfst du nie auslassen, also musst du hier kämpfen.',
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
            'Now the strong one first. The sword takes 9 off the 10.',
            'Jetzt zuerst das starke Monster. Von der 10 fängt das Schwert 9 ab.',
          ),
          do: take('C10'),
        },
        {
          say: t(
            'And then the weak one, for free.',
            'Und dann das schwache. Das kostet dich nichts.',
          ),
          do: take('S4'),
        },
        {
          say: t(
            'Here they are again. But now you are healthy, and a fresh axe is waiting. That is why it pays to run in time.',
            'Da sind sie wieder. Aber jetzt bist du gesund, und eine frische Axt wartet. Darum lohnt es sich, rechtzeitig wegzulaufen.',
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
            'Your sword is worn. Swap it for the axe.',
            'Dein Schwert ist abgenutzt. Tausche es gegen die Axt.',
          ),
          do: take('D8'),
        },
        {
          say: t('Hit the ace first. It costs you 6.', 'Zuerst das Ass. Es kostet dich 6.'),
          do: take('S1'),
        },
        {
          say: t(
            'Then the Queen. She is below 14, so the axe still works.',
            'Dann die Dame. Sie liegt unter 14, also trifft die Axt noch.',
          ),
          do: take('S12'),
        },
        {
          say: t(
            'The dungeon is empty. In the last room you have to face every card, and you cannot run from it.',
            'Der Dungeon ist leer. Im letzten Raum musst du dich jeder Karte stellen, und weglaufen geht nicht.',
          ),
        },
        {
          say: t(
            'An ace is not below 12, so the axe is useless, and bare hands cost 14. You only have 9. Drink first!',
            'Das Ass liegt nicht unter 12, also hilft die Axt nicht, und mit bloßen Händen kostet es 14. Du hast nur 9. Trink zuerst!',
          ),
          do: take('H9'),
        },
        {
          say: t(
            'Now you survive it. Finish the last monster with bare hands.',
            'Jetzt überlebst du es. Erledige das letzte Monster mit bloßen Händen.',
          ),
          do: fists('C1'),
        },
        {
          say: t(
            'You are out! Your score is the health you have left.',
            'Du bist draußen! Jeder Lebenspunkt, den du noch hast, zählt als Punkt.',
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
            'If you die, every monster left in the dungeon counts against you. So keep fighting, even when it looks bad.',
            'Stirbst du, wird jedes Monster abgezogen, das noch im Dungeon ist. Kämpf also weiter, auch wenn es schlecht aussieht.',
          ),
        },
      ],
    },
  ])
