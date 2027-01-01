import { cardsOf, range, suitName, type Suit } from '#/games/cards'
import type { EmissaryAction, EmissaryState } from '#/games/emissary'
import { spoken, t } from '#/lib/language'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const base = {
  v: 1,
  rng: 5,
  rulers: deal('H12 C13 D13 S12 H13 C12 S13 D12'),
  won: [],
  spent: [],
  tired: [],
  at: null,
  discard: [],
  scored: [],
  topic: null,
  last: null,
  discarding: false,
  phase: 'playing',
} satisfies Partial<EmissaryState>

const ALL = cardsOf(range(1, 8))
/** A hand, and the topics that follow. The other cards wait below. */
function cards(hand: string, topics: string) {
  const [own, next] = [deal(hand), deal(topics)]
  return { hand: own, deck: [...next, ...without(ALL, own, next)] }
}
const COURTS = spoken(() => `[aria-label="${t('Kingdoms', 'Königreiche')}"]`)
const ruler = (place: number) => `${COURTS()} li:nth-child(${place + 1}) button`
const advisor = (suit: Suit) =>
  t(`[aria-label^="${suitName(suit)} advisor"]`, `[aria-label^="Berater ${suitName(suit)}"]`)

const LISTEN: EmissaryAction = { type: 'listen' }
const answer = (name: string): EmissaryAction => ({ type: 'answer', cardId: ids(name)[0]! })
const debates = (...answers: string[]) => answers.flatMap((name) => [LISTEN, answer(name)])

export const lesson = () =>
  teach<EmissaryState, EmissaryAction>('emissary', [
    {
      title: t('A visit', 'Ein Besuch'),
      kit: {
        groups: [
          { name: t('Rulers', 'Herrscher'), cards: cardsOf([12, 13]) },
          { name: t('Your deck', 'Dein Deck'), cards: ALL },
          { name: t('In the box', 'In der Schachtel'), cards: cardsOf([9, 10, 11]), out: true },
        ],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards, without Jokers.',
              'Wir spielen mit einem normalen Deck aus 52 Karten, ohne Joker.',
            ),
          },
          {
            say: t(
              'The four Queens and four Kings are the rulers. They are shuffled and sit down in a row.',
              'Die vier Damen und vier Könige sind die Herrscher. Sie werden gemischt und setzen sich in eine Reihe.',
            ),
            lit: [0],
          },
          {
            say: t(
              'The cards from ace to 8 are your deck. Eight of them go into your hand. The other 24 are the topics you will talk about.',
              'Die Karten von Ass bis 8 sind dein Deck. Acht davon kommen auf deine Hand. Die anderen 24 sind die Themen, über die ihr redet.',
            ),
            lit: [1],
          },
          {
            say: t(
              'Every 9, 10 and Jack stays in the box.',
              'Jede 9, jede 10 und jeder Bube bleibt in der Schachtel.',
            ),
            lit: [2],
          },
          {
            say: t(
              'The rulers sit open in front of you, and their place matters: the first one wants one debate won, the second two, and the eighth eight.',
              'Die Herrscher sitzen offen vor dir, und ihr Platz zählt: Beim ersten musst du eine Debatte gewinnen, beim zweiten zwei und beim achten acht.',
            ),
            lit: [0],
          },
        ],
      },
      start: () => ({ ...base, ...cards('C1 C3 D1 D7 H2 H3 S1 S4', 'D5 H8 S7 S8 C6 D2 S6 D8') }),
      steps: [
        {
          say: t(
            'Win over eight rulers. The number above each one says how many debates you have to win there, no more and no less.',
            'Gewinne acht Herrscher für dich. Die Zahl über jedem sagt, wie viele Debatten du dort gewinnen musst, nicht mehr und nicht weniger.',
          ),
          look: [COURTS()],
        },
        {
          say: t(
            'You will debate once with every card in your hand. This hand is weak, so go where little is asked: the King of Clubs wants two.',
            'Mit jeder Karte auf deiner Hand debattierst du einmal. Diese Hand ist schwach, also geh dahin, wo wenig verlangt wird: Der Kreuz-König will zwei.',
          ),
          do: { type: 'visit', place: 1 },
          look: [ruler(1)],
        },
        {
          say: t(
            'His suit is trump now. Hear his topic, the top card of the deck.',
            'Seine Farbe ist jetzt Trumpf. Hör dir sein Thema an, die oberste Karte des Decks.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'A 5 of Diamonds. If you can, you have to answer with the same suit. The higher card wins.',
            'Eine Karo 5. Wenn du kannst, musst du mit derselben Farbe antworten. Die höhere Karte gewinnt.',
          ),
          do: answer('D7'),
        },
        {
          say: t('One win. Hear the next topic.', 'Ein Sieg. Hör dir das nächste Thema an.'),
          do: LISTEN,
        },
        {
          say: t(
            'Cards run from the ace, which is a 1, to the 8. You have to follow with a heart, and no heart beats this 8. Give the 3.',
            'Die Karten gehen vom Ass, das ist eine 1, bis zur 8. Du musst mit Herz antworten, und kein Herz schlägt diese 8. Gib die 3.',
          ),
          do: answer('H3'),
        },
        {
          say: t(
            'Lost, and that is fine. You need two wins and six defeats here. A good emissary knows how to lose.',
            'Verloren, und das ist gut so. Du brauchst hier zwei Siege und sechs Niederlagen. Ein guter Gesandter kann auch verlieren.',
          ),
        },
      ],
    },
    {
      title: t('Exactly two wins', 'Genau zwei Siege'),
      steps: [
        {
          say: t(
            'So you lose four more debates with your weak cards. Watch, you always follow the suit.',
            'Also verlierst du mit deinen schwachen Karten noch vier Debatten. Schau zu: Du antwortest immer mit derselben Farbe.',
          ),
          auto: debates('S4', 'S1', 'C1', 'D1'),
          fast: true,
        },
        {
          say: t(
            'Two cards left, and you still need one win.',
            'Noch zwei Karten, und ein Sieg fehlt dir.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'You have no spade, so you may answer with anything. A trump beats every other suit. Clubs are trump.',
            'Du hast kein Pik, also darfst du mit allem antworten. Ein Trumpf schlägt jede andere Farbe. Kreuz ist Trumpf.',
          ),
          do: answer('C3'),
        },
        {
          say: t(
            'That makes two, exactly what he wants. Now you have to lose.',
            'Das sind zwei, genau was er will. Jetzt musst du verlieren.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'A card of another suit always loses if it is not trump, whatever its number.',
            'Eine Karte in einer anderen Farbe verliert immer, wenn sie nicht Trumpf ist, egal mit welcher Zahl.',
          ),
          do: answer('H2'),
          stack: (state) => ({
            ...state,
            ...cards('C2 C5 D3 D6 H1 H6 S2 S3', 'D8 D1 S7 H2 C7 S5 H4 S4 H3 H7 S8 C8'),
          }),
        },
        {
          say: t(
            'Your hand was empty and you had exactly two wins, so he supports you. One more or one less would have ended the journey.',
            'Deine Hand war leer, und du hattest genau zwei Siege, also steht er zu dir. Ein Sieg mehr oder weniger, und die Reise wäre zu Ende.',
          ),
          look: [ruler(1)],
        },
        {
          say: t(
            'All cards were shuffled, and you hold eight new ones for the next court. You choose the order of your visits.',
            'Alle Karten wurden gemischt, und du hast acht neue für den nächsten Hof. Die Reihenfolge deiner Besuche bestimmst du.',
          ),
        },
      ],
    },
    {
      title: t('Your advisors', 'Deine Berater'),
      steps: [
        {
          say: t(
            'Next, the King of Diamonds. He wants three wins.',
            'Als Nächstes der Karo-König. Er will drei Siege.',
          ),
          do: { type: 'visit', place: 2 },
          look: [ruler(2)],
        },
        {
          say: t(
            'Between two debates your four advisors can help, each of them once per court. Clubs: draw a card for every club in your hand.',
            'Zwischen zwei Debatten helfen dir vier Berater, jeder einmal pro Hof. Kreuz: Zieh für jedes Kreuz auf deiner Hand eine Karte.',
          ),
          do: { type: 'help', from: { suit: 'clubs' } },
          look: [advisor('clubs')],
        },
        {
          say: t(
            'Two clubs, two cards. More cards also mean more debates. Diamonds: draw two, then throw two away.',
            'Zwei Kreuz, zwei Karten. Mehr Karten heißt auch mehr Debatten. Karo: Zieh zwei, dann wirf zwei ab.',
          ),
          do: { type: 'help', from: { suit: 'diamonds' } },
          look: [advisor('diamonds')],
        },
        {
          say: t(
            'Throw away the 2 of Clubs and the 3 of Spades.',
            'Wirf die Kreuz 2 und die Pik 3 ab.',
          ),
          do: { type: 'discard', cardIds: ids('C2 S3') },
        },
        {
          say: t(
            'You hold four trumps now, and they would win too often. Hearts throw away every trump you hold.',
            'Du hast jetzt vier Trümpfe, und die würden zu oft gewinnen. Herz wirft alle deine Trümpfe ab.',
          ),
          do: { type: 'help', from: { suit: 'hearts' } },
          look: [advisor('hearts')],
        },
        {
          say: t(
            'Spades swap this ruler with one you have not visited. Choose the Queen of Clubs.',
            'Pik tauscht diesen Herrscher gegen einen, bei dem du noch nicht warst. Nimm die Kreuz-Dame.',
          ),
          do: { type: 'help', from: { suit: 'spades' }, swapWith: 5 },
          look: [advisor('spades'), ruler(5)],
        },
        {
          say: t(
            'Clubs are trump now, but this seat still wants three wins.',
            'Jetzt ist Kreuz Trumpf, aber dieser Platz will immer noch drei Siege.',
          ),
        },
      ],
    },
    {
      title: t('Old friends', 'Alte Freunde'),
      steps: [
        {
          say: t(
            'One more strong card would help, but your advisors are tired until the next court.',
            'Eine starke Karte mehr würde helfen, aber deine Berater sind bis zum nächsten Hof müde.',
          ),
        },
        {
          say: t(
            'A ruler who supports you can do the same as the advisor of that suit. Ask the King of Clubs.',
            'Ein Herrscher, der zu dir steht, kann dasselbe wie der Berater seiner Farbe. Frag den Kreuz-König.',
          ),
          do: { type: 'help', from: { place: 1 } },
          look: [ruler(1)],
        },
        {
          say: t(
            'You hold one club, so you drew one card, and it is a trump. But each ruler helps only once in the whole game, and it costs you a point.',
            'Du hast ein Kreuz, also ziehst du eine Karte, und es ist ein Trumpf. Aber jeder Herrscher hilft nur einmal im ganzen Spiel, und das kostet einen Punkt.',
          ),
        },
        { say: t('Now debate.', 'Jetzt debattiere.'), do: LISTEN },
        { say: t('Your 7 beats this 5.', 'Deine 7 schlägt diese 5.'), do: answer('S7') },
        {
          say: t(
            'You win once more, then you lose three times.',
            'Du gewinnst noch einmal, dann verlierst du dreimal.',
          ),
          auto: debates('H6', 'S2', 'H1', 'H2'),
          fast: true,
        },
        {
          say: t(
            'Two trumps are left, and you need one more win.',
            'Zwei Trümpfe sind übrig, und ein Sieg fehlt dir.',
          ),
          do: LISTEN,
        },
        { say: t('Take it with the 5.', 'Hol ihn mit der 5.'), do: answer('C5') },
        { say: t('And now?', 'Und jetzt?'), do: LISTEN },
        {
          say: t(
            'A lucky topic: it is a trump, and higher than yours. So you lose, just as you want.',
            'Glück mit dem Thema: Es ist Trumpf und höher als deiner. Also verlierst du, genau wie du willst.',
          ),
          do: answer('C7'),
        },
        {
          say: t(
            'Three wins, so the Queen supports you too. At the next court all four advisors can help again.',
            'Drei Siege, also steht auch die Dame zu dir. Am nächsten Hof können alle vier Berater wieder helfen.',
          ),
          look: [ruler(2)],
        },
      ],
    },
    {
      title: t('The last court', 'Der letzte Hof'),
      scene: t(
        'Five courts later. We clear the table and join you at the last one.',
        'Fünf Höfe später. Wir räumen den Tisch ab und springen zum letzten.',
      ),
      start: () => ({
        ...base,
        rulers: deal('H12 C13 C12 S12 H13 D13 S13 D12'),
        at: 3,
        won: [1, 2, 0, 5, 4, 7, 6],
        spent: [1],
        hand: deal('S5 H1'),
        scored: deal('S6 D4 S8'),
        discard: deal('D3 D2 S7 C1 C5 H6 D1 S1'),
        deck: [
          ...deal('D8 C3'),
          ...without(ALL, deal('S5 H1 S6 D4 S8 D3 D2 S7 C1 C5 H6 D1 S1 D8 C3')),
        ],
      }),
      steps: [
        {
          say: t(
            'Seven rulers support you. The Queen of Spades wants four wins, and you have three.',
            'Sieben Herrscher stehen zu dir. Die Pik-Dame will vier Siege, und du hast drei.',
          ),
          look: [ruler(3)],
        },
        { say: t('Two debates are left.', 'Noch zwei Debatten.'), do: LISTEN },
        {
          say: t(
            'No diamond in your hand, so play your trump.',
            'Kein Karo auf deiner Hand, also spiel deinen Trumpf.',
          ),
          do: answer('S5'),
        },
        { say: t('Four! Now lose the last one.', 'Vier! Jetzt verlier die letzte.'), do: LISTEN },
        { say: t('Nothing is easier.', 'Nichts leichter als das.'), do: answer('H1') },
        {
          say: t(
            'All eight support you, and you have won. Every kingdom gives two points, minus one for each ruler you asked.',
            'Alle acht stehen zu dir, und du hast gewonnen. Jedes Reich gibt zwei Punkte, minus einen für jeden Herrscher, den du gefragt hast.',
          ),
        },
        {
          say: t(
            'All eight without their help would make sixteen. That is the perfect journey.',
            'Alle acht ganz ohne ihre Hilfe wären sechzehn. Das ist die perfekte Reise.',
          ),
        },
      ],
    },
  ])
