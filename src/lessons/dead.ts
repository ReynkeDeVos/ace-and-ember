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
              'The Jacks, Queens and Kings are zombies. All twelve are shuffled and stand around your cabin, face down.',
              'Die Buben, Damen und Könige sind Zombies. Alle zwölf werden gemischt und stehen verdeckt um deine Hütte.',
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
            'Each turn begins with a zombie. Turn one over.',
            'Jeder Zug beginnt mit einem Zombie. Decke einen auf.',
          ),
          ...turn(1),
        },
        {
          say: t(
            'Then you draw a card and play it on a pile. On the same colour, red or black, it has to be lower: your red 6 fits on the red 7.',
            'Dann ziehst du eine Karte und legst sie auf einen Stapel. Rot auf Rot oder Schwarz auf Schwarz muss sie kleiner sein: Deine rote 6 passt auf die rote 7.',
          ),
          ...on(0, 'H7'),
        },
        { say: t('The next one.', 'Der Nächste.'), ...turn(4) },
        {
          say: t(
            'On the other colour it has to be higher. Your black 9 goes on the red 6.',
            'Rot auf Schwarz oder umgekehrt muss sie größer sein. Deine schwarze 9 passt auf die rote 6.',
          ),
          ...on(8, 'H6'),
        },
        {
          say: t(
            'So much for playing cards. Now we fight.',
            'So viel zum Ablegen. Jetzt wird gekämpft.',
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
            'The Jack of Clubs stands above the middle. Look down his line: the pile beside him, then two more.',
            'Der Kreuz-Bube steht über der Mitte. Schau seine Linie entlang: der Stapel neben ihm, dann noch zwei.',
          ),
          look: [zombie(1), ...ids('C3 H2 S8').map((id) => `[data-card="${id}"]`)],
        },
        {
          say: t(
            'Play on the pile right beside him, and the other two attack. Against a Jack they need 10 together. 2 and 8 will do.',
            'Spiele auf den Stapel direkt neben ihm, dann greifen die anderen beiden an. Gegen einen Buben brauchen sie zusammen mindestens 10. 2 und 8 reichen.',
          ),
          ...on(1, 'C3'),
        },
        {
          say: t(
            'Your 5 only opened the attack, it does not count. Strike!',
            'Deine 5 hat den Angriff nur ausgelöst, sie zählt nicht mit. Schlag zu!',
          ),
          ...strike(1),
        },
        {
          say: t(
            'One down. You may also let a zombie stand, if you want to strike another time.',
            'Einer weniger. Du darfst einen Zombie auch stehen lassen, wenn du lieber ein andermal zuschlägst.',
          ),
        },
      ],
    },
    {
      title: t('Queens and Kings', 'Dame und König'),
      steps: [
        { say: t('On we go.', 'Weiter geht es.'), ...turn(7) },
        {
          say: t(
            'Look at the Queen of Hearts. It takes 10 to beat her too, and both cards have to be red like her. The red 5 and 6 fit. Play beside her.',
            'Schau auf die Herz-Dame. Auch gegen sie braucht es 10, und beide Karten müssen rot sein wie sie. Die rote 5 und die rote 6 passen. Spiele neben sie.',
          ),
          ...on(2, 'D9'),
        },
        { say: t('Strike the Queen.', 'Triff die Dame.'), ...strike(3) },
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
            'A Joker! It fits everywhere, and everything fits on it. In an attack it has every suit, but it counts 0. Put it in the middle.',
            'Ein Joker! Er passt überall, und auf ihn passt alles. Im Angriff hat er jede Farbe, zählt aber 0. Lege ihn in die Mitte.',
          ),
          ...on(4, 'H2'),
        },
        { say: t('Next one.', 'Der Nächste.'), ...turn(9) },
        {
          say: t(
            'And here is the 10 of Hearts. Put it into his row too.',
            'Und hier ist die Herz 10. Lege sie auch in seine Reihe.',
          ),
          ...on(3, 'S5'),
        },
        { say: t('Everything is ready.', 'Alles ist bereit.'), ...turn(10) },
        {
          say: t(
            'Now open the attack: play beside the King.',
            'Jetzt löse den Angriff aus: Spiele neben den König.',
          ),
          ...on(5, 'C9'),
        },
        {
          say: t(
            '10 of Hearts and a Joker. Strike the King!',
            'Herz 10 und ein Joker. Triff den König!',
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
            'Both lines are strong enough. But one card beats only one zombie, so you choose. Tap the Jack on the left and strike him.',
            'Beide Linien sind stark genug. Aber eine Karte besiegt nur einen Zombie, also wählst du. Tippe den linken Buben an und triff ihn.',
          ),
          ...strike(9),
        },
        { say: t('The other one is next.', 'Der andere ist als Nächster dran.'), ...turn(2) },
        { say: t('Play on the corner again.', 'Spiele noch einmal auf die Ecke.'), ...on(0, 'S6') },
        { say: t('And strike.', 'Und schlag zu.'), ...strike(0) },
        {
          say: t(
            'Five are down. Now you know enough for the rest of the night.',
            'Fünf sind erledigt. Jetzt weißt du genug für den Rest der Nacht.',
          ),
        },
      ],
    },
    {
      title: t('Rest of the night', 'Bis zum Morgen'),
      steps: [
        {
          say: t(
            'You turn over the last ones. When all are open, you only draw and play.',
            'Du deckst die Letzten auf. Sind alle offen, ziehst und spielst du nur noch.',
          ),
          auto: [reveals(5), ...plays(4), reveals(6), ...plays(6, 6), reveals(8), ...plays(8, 5)],
          fast: true,
        },
        {
          say: t(
            'Each card prepares the next attack. One after the other falls.',
            'Jede Karte bereitet den nächsten Angriff vor. Einer nach dem anderen fällt.',
          ),
          auto: [...plays(7, 7), ...plays(6, 11), ...plays(3, 10), ...plays(8, 8)],
          fast: true,
        },
        {
          say: t(
            'Only the Queen of Clubs is left. Play beside her.',
            'Nur die Kreuz-Dame ist noch übrig. Spiele neben sie.',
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
            'All twelve are down, and you have won. The cards you have left are your score.',
            'Alle zwölf sind erledigt, und du hast gewonnen. Die Karten, die du noch hast, sind deine Punkte.',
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
