import { cardsOf, joker, range } from '#/games/cards'
import type { DeadAction, DeadState } from '#/games/dead'
import { t } from '#/lib/language'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const cabin = deal('H7 C3 D9 S5 H2 C9 D4 S8 H6')
/** From the top left: three above, three on the right, three below, three on the left. */
const horde = deal('H11 C11 C12 H12 H13 S13 D12 D13 S12 S11 D11 C13')
/** The order that makes this night end well. */
const next = deal('D6 S9 D5 C10 J H10 C4 S6 D7 D8 S10 C7 C5 C8 D2 S7 C1')

const zombie = (n: number) => `[data-spot="zombie-${n}"]`
/** Plays on a pile, which glows by the card on top of it. */
const on = (pile: number, top: string) => ({
  do: { type: 'play', pile } as const,
  look: [`[data-card="${ids(top)[0]}"]`],
})
const turn = (n: number) => ({ do: { type: 'reveal', zombie: n } as const, look: [zombie(n)] })
const strike = (n: number) => ({ do: { type: 'kill', zombie: n } as const, look: [zombie(n)] })
const reveals = (n: number): DeadAction => ({ type: 'reveal', zombie: n })
const plays = (pile: number, beaten?: number): DeadAction[] => [
  { type: 'play', pile },
  ...(beaten === undefined ? [] : [{ type: 'kill', zombie: beaten } as const]),
]

/** One night, from the first zombie to the last. */
export const lesson = () =>
  teach<DeadState, DeadAction>('dead', [
    {
      title: t('The cabin', 'Die Hütte'),
      kit: {
        groups: [
          { name: t('Zombies', 'Zombies'), cards: cardsOf([11, 12, 13]) },
          {
            name: t('Your cards', 'Deine Karten'),
            cards: [...cardsOf(range(1, 10)), joker(1), joker(2)],
          },
        ],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards and two Jokers.',
              'Wir spielen mit einem normalen Deck aus 52 Karten und zwei Jokern.',
            ),
          },
          {
            say: t(
              'Jacks, Queens and Kings are zombies. Beat all twelve before you run out of cards. The zombies are shuffled and placed face down around your cabin.',
              'Buben, Damen und Könige sind Zombies. Besiege alle zwölf, bevor dir die Karten ausgehen. Die Zombies werden gemischt und verdeckt um deine Hütte gelegt.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Everything else is yours: ace to 10 and both Jokers. Nine of these 42 cards build the cabin. The other 33 are your draw pile.',
              'Alles andere gehört dir: Ass bis 10 und beide Joker. Neun dieser 42 Karten bilden die Hütte. Die anderen 33 sind dein Nachziehstapel.',
            ),
            lit: [1],
          },
          {
            say: t(
              'The cabin is a square of three by three open cards. Three zombies stand on each of its sides, and nobody knows which one is where.',
              'Die Hütte ist ein Quadrat aus drei mal drei offenen Karten. An jeder Seite stehen drei Zombies, und du weißt nicht, welcher wo steht.',
            ),
            lit: [0, 1],
          },
        ],
      },
      start: () => ({
        v: 1,
        jokers: 2,
        cabin: cabin.map((card) => [card]),
        zombies: horde.map((card) => ({ card, open: false, dead: false })),
        deck: [...next, ...without([...cardsOf(range(1, 10)), joker(1), joker(2)], cabin, next)],
        drawn: null,
        at: null,
        step: 'reveal',
        phase: 'playing',
        end: null,
      }),
      steps: [
        {
          say: t(
            'Here is the cabin with its nine piles, and the draw pile is in the corner. Beat all twelve zombies before it runs out.',
            'Das ist die Hütte mit ihren neun Stapeln, und in der Ecke liegt der Nachziehstapel. Besiege alle zwölf Zombies, bevor er leer ist.',
          ),
          look: ['[data-pile=""]'],
        },
        {
          say: t(
            'Start each turn by choosing a face-down zombie while any remain. Turn over the one at the top in the middle. You’ll draw a card automatically.',
            'Solange noch Zombies verdeckt sind, deckst du zu Beginn jedes Zugs einen deiner Wahl auf. Nimm den oben in der Mitte. Du ziehst dann automatisch eine Karte.',
          ),
          ...turn(1),
        },
        {
          say: t(
            'You drew a red 6. On the same colour, red or black, you can play a lower number. Tap the red 7 in the top left and choose Play it here.',
            'Du hast eine rote 6 gezogen. Auf Rot passt eine kleinere rote Zahl, auf Schwarz eine kleinere schwarze. Tippe oben links auf die rote 7 und dann auf „Hier ablegen“.',
          ),
          ...on(0, 'H7'),
        },
        {
          say: t(
            'No open zombie is beside that pile, so your turn ends. Turn over the zombie on the right in the middle.',
            'Neben diesem Stapel steht kein offener Zombie. Damit ist dein Zug vorbei. Decke rechts den mittleren Zombie auf.',
          ),
          ...turn(4),
        },
        {
          say: t(
            'When you switch colours, you can play a higher number. Put the black 9 on the red 6 at the bottom right.',
            'Wechselst du von Rot zu Schwarz oder umgekehrt, darfst du eine höhere Zahl legen. Leg die schwarze 9 auf die rote 6 unten rechts.',
          ),
          ...on(8, 'H6'),
        },
        {
          say: t(
            'Again, no open zombie is next to your card. To attack, play directly beside an open zombie in its row or column.',
            'Auch neben der 9 steht kein offener Zombie. Für einen Angriff musst du direkt neben einen offenen Zombie spielen, in derselben Reihe oder Spalte.',
          ),
        },
      ],
    },
    {
      title: t('Striking a Jack', 'Der erste Bube'),
      steps: [
        { say: t('Turn the next one over.', 'Decke den Nächsten auf.'), ...turn(3) },
        {
          say: t(
            'You just revealed a Queen, but you can attack any open zombie. Look down the column under the Jack of Clubs.',
            'Du hast eine Dame aufgedeckt, darfst aber jeden offenen Zombie angreifen. Schau dir die Spalte unter dem Kreuz-Buben an.',
          ),
          look: [zombie(1), ...ids('C3 H2 S8').map((id) => `[data-card="${id}"]`)],
        },
        {
          say: t(
            'Play your red 5 on the black 3 just below the Jack. This starts an attack with the top cards of the other two piles in his column.',
            'Leg die rote 5 auf die schwarze 3 direkt unter dem Buben. Damit greifen die obersten Karten der beiden anderen Stapel in seiner Spalte an.',
          ),
          ...on(1, 'C3'),
        },
        {
          say: t(
            'A Jack needs at least 10 in any colours. Your 5 only started the attack, so you count 2 + 8 = 10. Tap Strike the Jack.',
            'Gegen einen Buben brauchst du mindestens 10, egal in welcher Farbe. Die 5 löst nur den Angriff aus, also zählen 2 + 8 = 10. Tippe auf „Bube erledigen“.',
          ),
          ...strike(1),
        },
        {
          say: t(
            'One down. Your cards stay in place for later attacks. You can also skip an attack and leave the zombie for another turn.',
            'Einer ist besiegt. Deine Karten bleiben für weitere Angriffe liegen. Du darfst auch auf einen Angriff verzichten und den Zombie später bekämpfen.',
          ),
        },
      ],
    },
    {
      title: t('Queens and Kings', 'Dame und König'),
      steps: [
        {
          say: t(
            'Turn over the zombie at the bottom in the middle to draw again.',
            'Decke unten den mittleren Zombie auf, um wieder eine Karte zu ziehen.',
          ),
          ...turn(7),
        },
        {
          say: t(
            'A Queen needs at least 10 too, both cards red or both black to match her. Play the black 10 on the red 9 beside the Queen of Hearts.',
            'Auch gegen eine Dame brauchst du mindestens 10. Ist sie rot, müssen beide Karten rot sein, sonst beide schwarz. Leg die schwarze 10 auf die 9 neben der Herz-Dame.',
          ),
          ...on(2, 'D9'),
        },
        {
          say: t(
            'The 6 and 5 in her row are both red and add up to 11. The black 10 doesn’t count. Strike the Queen!',
            'Die 6 und die 5 in ihrer Reihe sind beide rot und ergeben 11. Die schwarze 10 zählt nicht mit. Schlag die Dame!',
          ),
          ...strike(3),
        },
        {
          say: t(
            'A King falls only to cards of his own suit, 10 or more together. For the King of Hearts, the other two piles in his row must show hearts.',
            'Ein König fällt nur durch Karten seiner eigenen Farbe, zusammen mindestens 10. Für den Herz-König müssen die anderen beiden Stapel in seiner Reihe Herz zeigen.',
          ),
          look: [zombie(4)],
        },
        { say: t('First the next zombie.', 'Zuerst der nächste Zombie.'), ...turn(0) },
        {
          say: t(
            'A Joker fits everywhere and every card fits on it. It can stand for any suit but adds 0 to an attack. Put it in the middle.',
            'Ein Joker passt überall und auf ihn passt jede Karte. Er kann jede Farbe annehmen, zählt im Angriff aber 0. Leg ihn in die Mitte.',
          ),
          ...on(4, 'H2'),
        },
        { say: t('Next one.', 'Der Nächste.'), ...turn(9) },
        {
          say: t(
            'The red 10 beats the black 5 in the King’s row. Play it there so the Joker can count as a second heart.',
            'Die rote 10 ist höher als die schwarze 5 in der Reihe des Königs. Leg sie dorthin, dann kann der Joker als zweites Herz zählen.',
          ),
          ...on(3, 'S5'),
        },
        {
          say: t(
            'The two hearts are ready, but you still need to play beside the King. Turn over a zombie to draw again.',
            'Die beiden Herzen liegen bereit. Jetzt musst du noch direkt neben den König spielen. Decke einen Zombie auf, um eine Karte zu ziehen.',
          ),
          ...turn(10),
        },
        {
          say: t(
            'Play the black 4 on the higher black 9 beside the King of Hearts.',
            'Leg die schwarze 4 auf die höhere schwarze 9 neben dem Herz-König.',
          ),
          ...on(5, 'C9'),
        },
        {
          say: t(
            'The Joker counts as hearts but adds 0. The 10 of Hearts supplies all 10 points you need. Strike the King!',
            'Der Joker zählt als Herz, bringt aber 0. Die Herz-10 allein liefert die nötigen 10 Punkte. Schlag den König!',
          ),
          ...strike(4),
        },
      ],
    },
    {
      title: t('Two at once', 'Zwei auf einmal'),
      steps: [
        { say: t('Turn another one over.', 'Decke noch einen auf.'), ...turn(11) },
        {
          say: t(
            'Two Jacks stand at the top left corner. An equal number fits on both colours, so play the 6 on the 6.',
            'Zwei Buben stehen oben links an der Ecke. Eine gleiche Zahl passt immer, also spiele die 6 auf die 6.',
          ),
          ...on(0, 'D6'),
        },
        {
          say: t(
            'The row gives 5 + 10 = 15, the column 10 + 4 = 14. Both work, but one play beats only one zombie. Tap the Jack on the left, then strike.',
            'Die Reihe ergibt 5 + 10 = 15, die Spalte 10 + 4 = 14. Beides reicht, aber pro Karte fällt nur ein Zombie. Tippe auf den Buben links und erledige ihn.',
          ),
          ...strike(9),
        },
        {
          say: t(
            'The Jack above the corner is still there. First turn over the zombie at the top right for your next card.',
            'Der Bube über der Ecke steht noch. Decke zuerst den Zombie oben rechts auf, damit du wieder eine Karte ziehst.',
          ),
          ...turn(2),
        },
        {
          say: t(
            'The red 7 is higher than the black 6. Play it in the same corner to attack again.',
            'Die rote 7 ist höher als die schwarze 6. Spiele sie in dieselbe Ecke, um erneut anzugreifen.',
          ),
          ...on(0, 'S6'),
        },
        {
          say: t(
            'The 10 and 4 below still make 14. Tap the Jack above the corner.',
            'Die 10 und die 4 darunter ergeben immer noch 14. Tippe auf den Buben über der Ecke.',
          ),
          ...strike(0),
        },
        {
          say: t(
            'Five down, seven to go. Watch how the next attacks use the cards you’ve already played.',
            'Fünf sind besiegt, sieben bleiben. Achte darauf, wie die Karten, die du schon gelegt hast, bei den nächsten Angriffen helfen.',
          ),
        },
      ],
    },
    {
      title: t('Rest of the night', 'Bis zum Morgen'),
      steps: [
        {
          say: t(
            'Watch the next draw. The card will cover the Joker in the middle. It can help two attacks from there.',
            'Achte auf die nächste Karte. Sie kommt auf den Joker in der Mitte. Von dort aus kann sie bei zwei Angriffen helfen.',
          ),
          auto: [reveals(5), ...plays(4)],
        },
        {
          say: t(
            'Watch the bottom left corner. Playing there lets the red 7 and 10 above it attack if a red Queen appears below.',
            'Achte auf die Ecke unten links. Taucht darunter eine rote Dame auf, reichen die rote 7 und die rote 10 in der Spalte für den Angriff.',
          ),
          auto: [reveals(6), ...plays(6, 6)],
        },
        {
          say: t(
            'Watch the last zombie turn over. Then a play at the bottom right lets the 10 and 8 of Spades beat the King of Spades.',
            'Jetzt wird der letzte Zombie aufgedeckt. Dann löst eine Karte unten rechts den Angriff aus. Pik-10 und Pik-8 schlagen den Pik-König.',
          ),
          auto: [reveals(8), ...plays(8, 5)],
        },
        {
          say: t(
            'All zombies are open, so you draw right away after each turn. Watch the 5 go below the two diamonds. Their 5 + 8 beats the King of Diamonds.',
            'Alle Zombies sind offen, also ziehst du nach jedem Zug sofort. Achte auf die 5 unten in der Mitte. Karo-5 und Karo-8 darüber schlagen den Karo-König.',
          ),
          auto: plays(7, 7),
        },
        {
          say: t(
            'Watch the bottom left corner again. The 5 and 7 to its right are both clubs. Together they make 12, enough for the King of Clubs.',
            'Schau wieder nach unten links. Rechts von der Ecke liegen Kreuz-5 und Kreuz-7. Zusammen ergeben sie 12, genug für den Kreuz-König.',
          ),
          auto: plays(6, 11),
        },
        {
          say: t(
            'Watch the 2 cover the 10 on the left. The Jack beside it falls to 8 + 4, even though the colours differ.',
            'Achte darauf, wie die 2 links die 10 verdeckt. Gegen den Buben daneben reichen 8 + 4, auch wenn die Farben verschieden sind.',
          ),
          auto: plays(3, 10),
        },
        {
          say: t(
            'The black 7 fits on the other 7 at the bottom right. Watch the black 10 and 4 above them beat the Queen of Spades.',
            'Die schwarze 7 passt unten rechts auf die andere 7. Achte darauf, wie die schwarze 10 und die schwarze 4 darüber die Pik-Dame schlagen.',
          ),
          auto: plays(8, 8),
        },
        {
          say: t(
            'Only the Queen of Clubs is left. An ace counts as 1, so your black ace fits on the black 10 beside her. Play it there.',
            'Nur die Kreuz-Dame bleibt. Ein Ass zählt 1, also passt dein schwarzes Ass auf die schwarze 10 neben ihr. Leg es dorthin.',
          ),
          ...on(2, 'C10'),
        },
        {
          say: t(
            'The black 4 and 7 in her line make 11. Strike!',
            'Die schwarze 4 und 7 in ihrer Linie machen 11. Schlag zu!',
          ),
          ...strike(2),
        },
        {
          say: t(
            'All twelve are down! You used 17 of your 33 draw cards. Each card left is worth 1 point, so you score 16.',
            'Alle zwölf sind besiegt! Du hast 17 von 33 Karten gezogen. Jede übrige Karte bringt 1 Punkt, also bekommst du 16 Punkte.',
          ),
        },
        {
          say: t(
            'You lose if a card fits on no pile, or if no card is left to draw. So keep piles of both colours open.',
            'Du verlierst, wenn eine Karte auf keinen Stapel passt oder keine mehr zu ziehen ist. Halte also rote und schwarze Stapel offen.',
          ),
        },
        {
          say: t(
            'Harder nights have only one Joker, or none.',
            'Schwerere Nächte haben nur einen Joker, oder gar keinen.',
          ),
        },
      ],
    },
  ])
