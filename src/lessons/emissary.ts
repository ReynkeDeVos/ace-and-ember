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

const hearts: EmissaryAction = { type: 'help', from: { suit: 'hearts' } }
const nextHand = (hand: string, topics: string) => (state: EmissaryState) => ({
  ...state,
  ...cards(hand, topics),
})

export const lesson = () =>
  teach<EmissaryState, EmissaryAction>('emissary', [
    {
      title: t('A visit', 'Ein Besuch'),
      kit: {
        groups: [
          { name: t('Rulers', 'Herrscher'), cards: cardsOf([12, 13]) },
          { name: t('Your deck', 'Dein Deck'), cards: ALL },
          { name: t('Advisors', 'Berater'), cards: cardsOf([11]) },
          { name: t('In the box', 'In der Schachtel'), cards: cardsOf([9, 10]), out: true },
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
              'Win the support of all eight rulers. The four Queens and four Kings are shuffled and placed face up in a row.',
              'Gewinne alle acht Herrscher für dich. Die vier Damen und vier Könige werden gemischt und offen in eine Reihe gelegt.',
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
              'The four Jacks are your advisors, one of each suit. At every court each of them can help you once.',
              'Die vier Buben sind deine Berater, einer pro Farbe. An jedem Hof kann dir jeder von ihnen einmal helfen.',
            ),
            lit: [2],
          },
          {
            say: t(
              'On a real table every 9 and 10 marks the place of a court. Here the numbers stand above the rulers, so these cards stay in the box.',
              'Auf einem echten Tisch markiert jede 9 und jede 10 den Platz eines Hofs. Hier stehen die Zahlen über den Herrschern, also bleiben diese Karten in der Schachtel.',
            ),
            lit: [3],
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
            'You choose which court to visit first. In each debate you answer one topic with one card from your hand. Keep going until your hand is empty.',
            'Du wählst, welchen Hof du zuerst besuchst. In jeder Debatte antwortest du mit einer Handkarte auf ein Thema. Der Besuch endet, wenn deine Hand leer ist.',
          ),
          look: [COURTS()],
        },
        {
          say: t(
            'Aces count as 1, the lowest card, and 8 is highest. With three aces, aim low. Visit the King of Clubs in seat 2 for exactly two wins.',
            'Asse zählen 1 und sind die niedrigsten Karten, die 8 ist die höchste. Mit drei Assen willst du wenig gewinnen. Besuche den Kreuz-König auf Platz 2 für genau zwei Siege.',
          ),
          do: { type: 'visit', place: 1 },
          look: [ruler(1)],
        },
        {
          say: t(
            'The ruler always starts each debate. His suit, clubs, is trump here and can beat any other suit. Listen to reveal the top card as the topic.',
            'Der Herrscher beginnt jede Debatte. Seine Farbe, hier Kreuz, ist Trumpf und kann jede andere Farbe schlagen. Hör zu, um die oberste Karte als Thema aufzudecken.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'The topic is the 5 of Diamonds. You have diamonds, so you must play one. Answer with the 7 to win with the higher number.',
            'Das Thema ist die Karo-5. Weil du Karo hast, musst du mit Karo antworten. Spiele die 7, um mit der höheren Zahl zu gewinnen.',
          ),
          do: answer('D7'),
        },
        {
          say: t(
            'Your 7 beat the 5. That’s one of the two wins you need. Listen again to draw the next topic.',
            'Deine 7 hat die 5 geschlagen. Das ist der erste von zwei nötigen Siegen. Hör wieder zu, damit das nächste Thema aufgedeckt wird.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'The 8 of Hearts can’t be beaten by a heart, but you have hearts and must follow suit. Answer with the 3.',
            'Kein Herz schlägt die Herz-8. Du hast aber Herz auf der Hand und musst deshalb Herz spielen. Antworte mit der 3.',
          ),
          do: answer('H3'),
        },
        {
          say: t(
            'Lost, and that is fine. You need two wins and six defeats here. A good emissary knows how to lose.',
            'Verloren, und das ist gut so. Du brauchst hier zwei Siege und sechs Niederlagen. Auf dieser Reise muss man auch verlieren können.',
          ),
        },
      ],
    },
    {
      title: t('Exactly two wins', 'Genau zwei Siege'),
      steps: [
        {
          say: t(
            'Watch the 4 and three aces. Each matches the topic’s suit but is lower, so the win count will stay at 1.',
            'Achte auf die 4 und die drei Asse. Sie haben jeweils die Farbe des Themas, sind aber niedriger. Deshalb bleibt es bei einem Sieg.',
          ),
          auto: debates('S4', 'S1', 'C1', 'D1'),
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
            'No spades left, so any card is allowed. Play the 3 of Clubs. As trump it beats the 6 of Spades even though 3 is lower.',
            'Du hast kein Pik mehr, also darfst du jede Karte spielen. Nimm die Kreuz-3. Weil Kreuz Trumpf ist, schlägt sie sogar die höhere Pik-6.',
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
            'Play the 2 of Hearts. It loses to the 8 of Diamonds because it’s neither a diamond nor a trump. Even a high heart would lose.',
            'Spiele die Herz-2. Sie verliert gegen die Karo-8, weil sie weder Karo noch Trumpf ist. Auch ein hohes Herz würde verlieren.',
          ),
          do: answer('H2'),
          stack: nextHand('C2 C5 D3 D6 H1 H6 S2 S3', 'D8 D1 S7 H2 C7 S5 H4 S4 H3 H7 S8 C8'),
        },
        {
          say: t(
            'Empty hand and exactly two wins! The check marks the King’s support, worth 2 points. One win too many or too few would end your journey.',
            'Hand leer und genau zwei Siege! Der Haken zeigt, dass der König dich unterstützt und dir 2 Punkte bringt. Ein Sieg mehr oder weniger hätte die Reise beendet.',
          ),
          look: [ruler(1)],
        },
        {
          say: t(
            'For each new visit the 32 cards from ace to 8 are shuffled again. You get eight cards and the debate count starts over.',
            'Für jeden neuen Besuch werden die 32 Karten von Ass bis 8 neu gemischt. Du bekommst acht Karten und zählst die Siege wieder von vorn.',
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
            'Before a topic comes up, you may ask each advisor for help once per court. Ask Clubs to draw one card for each club in your hand.',
            'Vor dem Aufdecken eines Themas kannst du Hilfe holen. Jeder Berater hilft einmal pro Hof. Frag Kreuz, damit du für jedes Kreuz auf der Hand eine Karte ziehst.',
          ),
          do: { type: 'help', from: { suit: 'clubs' } },
          look: [advisor('clubs')],
        },
        {
          say: t(
            'Two clubs drew two diamonds, so you now face ten debates. Ask Diamonds to draw two more cards, then discard two of your choice.',
            'Für zwei Kreuz hast du zwei Karokarten gezogen. Jetzt stehen zehn Debatten an. Bitte Karo um zwei weitere Karten, danach gibst du zwei deiner Wahl ab.',
          ),
          do: { type: 'help', from: { suit: 'diamonds' } },
          look: [advisor('diamonds')],
        },
        {
          say: t(
            'You drew the 7 of Spades and 2 of Hearts. Keep the high 7 for a win. Discard the 2 of Clubs and 3 of Spades.',
            'Du hast Pik-7 und Herz-2 gezogen. Behalte die hohe 7 für einen Sieg. Wirf Kreuz-2 und Pik-3 ab.',
          ),
          do: { type: 'discard', cardIds: ids('C2 S3') },
        },
        {
          say: t(
            'Four diamonds are four trumps here. You only want three wins. Ask Hearts to discard every trump and shorten your visit.',
            'Deine vier Karokarten sind Trumpf. Du willst aber nur drei Siege. Bitte Herz, alle Trümpfe abzuwerfen und den Besuch zu verkürzen.',
          ),
          do: { type: 'help', from: { suit: 'hearts' } },
          look: [advisor('hearts')],
        },
        {
          say: t(
            'Six cards remain, but no trumps. Ask Spades to swap the King with an unvisited ruler. Choose the Queen of Clubs in seat 6.',
            'Sechs Karten bleiben, aber kein Trumpf. Mit Pik kannst du den König gegen einen unbesuchten Herrscher tauschen. Wähle die Kreuz-Dame auf Platz 6.',
          ),
          do: { type: 'help', from: { suit: 'spades' }, swapWith: 5 },
          look: [advisor('spades'), ruler(5)],
        },
        {
          say: t(
            'Your 5 of Clubs is now trump because the Queen is a club. The goal belongs to the seat, so you still need exactly three wins.',
            'Weil die Kreuz-Dame jetzt hier sitzt, ist deine Kreuz-5 Trumpf. Die Zahl der Siege gehört zum Platz. Deshalb brauchst du weiterhin genau drei.',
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
            'Your one club drew the 7 of Clubs, a second trump. Each ruler can help only once per game. Asking the King costs 1 of your 2 points.',
            'Für dein einziges Kreuz hast du die Kreuz-7 gezogen, einen zweiten Trumpf. Jeder Herrscher hilft nur einmal im Spiel. Die Hilfe des Königs kostet 1 deiner 2 Punkte.',
          ),
        },
        {
          say: t(
            'Seven cards mean seven debates. Listen to the Queen’s first topic.',
            'Sieben Karten bedeuten sieben Debatten. Hör dir das erste Thema der Dame an.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'Answer the 5 of Spades with the 7 of Spades for your first win.',
            'Schlage die Pik-5 mit der Pik-7 für deinen ersten Sieg.',
          ),
          do: answer('S7'),
        },
        {
          say: t(
            'Watch the 6 of Hearts win against a lower heart. Then the 2, ace and 2 each follow suit but lose. That leaves both trumps for the last two debates.',
            'Achte darauf, wie die Herz-6 ein kleineres Herz schlägt. Danach passen 2, Ass und 2 zur Farbe, sind aber zu niedrig. Die beiden Trümpfe bleiben für den Schluss.',
          ),
          auto: debates('H6', 'S2', 'H1', 'H2'),
        },
        {
          say: t(
            'Two trumps are left, and you need one more win.',
            'Zwei Trümpfe sind übrig, und ein Sieg fehlt dir.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'No spades, so you can play the 5 of Clubs. As trump it beats the 8 of Spades for win number three.',
            'Du hast kein Pik. Spiele die Kreuz-5. Als Trumpf schlägt sie die Pik-8 und holt deinen dritten Sieg.',
          ),
          do: answer('C5'),
        },
        {
          say: t(
            'One card left. You need to lose the last debate. Listen to the topic.',
            'Eine Karte bleibt. Die letzte Debatte musst du verlieren. Hör dir das Thema an.',
          ),
          do: LISTEN,
        },
        {
          say: t(
            'Both cards are trumps, so the higher number wins. Answer the 8 of Clubs with the 7 to stay at three wins.',
            'Beides sind Trümpfe, also gewinnt die höhere Zahl. Antworte auf die Kreuz-8 mit der 7. So bleibt es bei drei Siegen.',
          ),
          do: answer('C7'),
          stack: nextHand('H1 H2 H3 H4 H5 H6 H7 C8', 'C2'),
        },
        {
          say: t(
            'Exactly three wins! The Queen adds 2 points, bringing you to 3. Your advisors can help again, but the King you asked stays dim.',
            'Genau drei Siege! Die Dame bringt 2 Punkte, damit hast du 3. Deine Berater helfen wieder, aber der König bleibt blass, weil er schon geholfen hat.',
          ),
          look: [ruler(2)],
        },
      ],
    },
    {
      title: t('Short visits', 'Kurze Besuche'),
      steps: [
        {
          say: t(
            'Seven hearts and one 8 of Clubs. Visit the Queen of Hearts in seat 1. Her suit makes all seven hearts trumps.',
            'Sieben Herzen und eine Kreuz-8. Besuche die Herz-Dame auf Platz 1. Bei ihr sind alle sieben Herzen Trumpf.',
          ),
          do: { type: 'visit', place: 0 },
          look: [ruler(0)],
        },
        {
          say: t(
            'You need just one win. Ask Hearts to discard all seven trumps. Only the 8 of Clubs will remain.',
            'Du brauchst nur einen Sieg. Bitte Herz, alle sieben Trümpfe abzuwerfen. Dann bleibt nur die Kreuz-8.',
          ),
          do: { type: 'help', from: { suit: 'hearts' } },
          look: [advisor('hearts')],
        },
        {
          say: t(
            'Watch the single debate. If the topic is a club, your 8 wins and the empty hand ends the visit right away.',
            'Achte auf die einzige Debatte. Kommt Kreuz als Thema, gewinnt deine 8 und der Besuch endet sofort, weil deine Hand leer ist.',
          ),
          auto: debates('C8'),
          stack: nextHand('H1 H2 H3 C6 C7 C8 S7 S8', 'C1 C2 C3 S1 S2'),
        },
        {
          say: t(
            'One win secured seat 1. For the King of Hearts in seat 5, watch Hearts remove three trumps, leaving five high cards for five debates.',
            'Ein Sieg hat für Platz 1 gereicht. Achte beim Herz-König auf Platz 5 auf den Herz-Berater. Er entfernt drei Trümpfe, sodass fünf hohe Karten für fünf Debatten bleiben.',
          ),
          auto: [{ type: 'visit', place: 4 }, hearts],
        },
        {
          say: t(
            'Watch the three clubs and two spades. Each answers a lower card of its own suit. That’s how you can win all five debates without a trump.',
            'Achte auf die drei Kreuz- und zwei Pikkarten. Jede schlägt eine niedrigere Karte derselben Farbe. So kannst du alle fünf Debatten ohne Trumpf gewinnen.',
          ),
          auto: debates('C6', 'C7', 'C8', 'S7', 'S8'),
          stack: nextHand('D1 D2 C6 C7 C8 H6 H7 H8', 'C1 C2 C3 H1 H2 H3'),
        },
        {
          say: t(
            'Five wins! The swap put the King of Diamonds in seat 6. Watch Hearts discard two diamonds and the three clubs win the first three debates.',
            'Fünf Siege! Durch den Tausch sitzt der Karo-König auf Platz 6. Achte darauf, wie Herz zwei Karo abwirft und die drei Kreuzkarten die ersten drei Debatten gewinnen.',
          ),
          auto: [{ type: 'visit', place: 5 }, hearts, ...debates('C6', 'C7', 'C8')],
        },
        {
          say: t(
            'Three more wins needed. Watch your 6, 7 and 8 of Hearts follow suit and beat three lower hearts.',
            'Noch drei Siege fehlen. Schau zu, wie deine Herz-6, Herz-7 und Herz-8 drei niedrigere Herzen schlagen.',
          ),
          auto: debates('H6', 'H7', 'H8'),
          stack: nextHand('S2 C5 C6 C7 C8 D6 D7 D8', 'C1 C2 C3 C4 D1 D2 D3'),
        },
        {
          say: t(
            'Six wins secured the King. Watch Hearts drop the only spade at seat 7. Then four high clubs beat four low ones.',
            'Sechs Siege haben den König überzeugt. Achte auf Platz 7 darauf, wie Herz die einzige Pikkarte abwirft. Dann schlagen vier hohe Kreuzkarten vier niedrige.',
          ),
          auto: [{ type: 'visit', place: 6 }, hearts, ...debates('C5', 'C6', 'C7', 'C8')],
        },
        {
          say: t(
            'Four wins so far. Watch the three high diamonds add three more to reach exactly seven.',
            'Vier Siege hast du schon. Achte darauf, wie die drei hohen Karokarten drei weitere Siege holen. So kommst du genau auf sieben.',
          ),
          auto: debates('D6', 'D7', 'D8'),
          stack: nextHand('C5 C6 C7 C8 H5 H6 H7 H8', 'C1 C2 C3 C4 H1 H2 H3 H4'),
        },
        {
          say: t(
            'Only seats 4 and 8 remain. You need all eight cards for seat 8. Watch your clubs win the first four debates there by matching suit and going higher.',
            'Nur Platz 4 und 8 sind noch offen. Für Platz 8 brauchst du alle acht Karten. Achte darauf, wie deine Kreuzkarten dort vier niedrigere Kreuzkarten schlagen.',
          ),
          auto: [{ type: 'visit', place: 7 }, ...debates('C5', 'C6', 'C7', 'C8')],
        },
        {
          say: t(
            'Four wins, four to go. Watch the hearts do the same, from 5 through 8.',
            'Vier Siege hast du, vier fehlen noch. Achte darauf, wie die Herzen von der 5 bis zur 8 genauso gewinnen.',
          ),
          auto: debates('H5', 'H6', 'H7', 'H8'),
          stack: nextHand('C5 C6 C7 D1 D2 D3 S5 H1', 'C1 C2 C4 D4 D5 D6 D8 C3'),
        },
      ],
    },
    {
      title: t('The last court', 'Der letzte Hof'),
      steps: [
        {
          say: t(
            'The Queen of Diamonds is yours after eight wins. Only seat 4 remains. Watch three high clubs win against lower clubs, then three low diamonds lose to higher ones.',
            'Acht Siege haben die Karo-Dame überzeugt. Nur Platz 4 bleibt. Schau zu, wie drei hohe Kreuzkarten gegen kleinere gewinnen und drei niedrige Karokarten gegen höhere verlieren.',
          ),
          auto: [{ type: 'visit', place: 3 }, ...debates('C5', 'C6', 'C7', 'D1', 'D2', 'D3')],
        },
        {
          say: t(
            'Seven rulers support you. The Queen of Spades in seat 4 wants four wins. With three so far, you need to win just one of the last two debates.',
            'Sieben Herrscher stehen dir bei. Die Pik-Dame auf Platz 4 will vier Siege. Du hast schon drei, also musst du von den letzten zwei Debatten genau eine gewinnen.',
          ),
          look: [ruler(3)],
        },
        { say: t('Two debates are left.', 'Noch zwei Debatten.'), do: LISTEN },
        {
          say: t(
            'No diamonds in your hand. Play the 5 of Spades. It beats the 8 of Diamonds because the Queen made spades trump.',
            'Du hast kein Karo. Spiele die Pik-5. Sie schlägt die Karo-8, weil bei der Pik-Dame Pik Trumpf ist.',
          ),
          do: answer('S5'),
        },
        { say: t('Four! Now lose the last one.', 'Vier! Jetzt verlier die letzte.'), do: LISTEN },
        {
          say: t(
            'Play your ace of Hearts. It can’t beat the 3 of Clubs because hearts are neither the suit asked for nor trump.',
            'Spiele das Herz-Ass. Es verliert gegen die Kreuz-3, weil Herz weder die geforderte Farbe noch Trumpf ist.',
          ),
          do: answer('H1'),
        },
        {
          say: t(
            'Four wins with an empty hand bring you the last kingdom. All eight rulers now support you, so you win!',
            'Vier Siege bei leerer Hand sichern dir das letzte Königreich. Alle acht Herrscher stehen dir bei, also hast du gewonnen!',
          ),
        },
        {
          say: t(
            'Each kingdom is worth 2 points, whatever its seat. Eight give you 16. The King’s help cost 1, so you finish with 15 points.',
            'Jedes Königreich zählt 2 Punkte, egal auf welchem Platz. Acht bringen dir 16. Die Hilfe des Königs hat 1 gekostet, also bleiben 15 Punkte.',
          ),
        },
      ],
    },
  ])
