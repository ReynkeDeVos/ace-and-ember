import { joker, range, type AnySuit } from '#/games/cards'
import {
  card,
  deckOf,
  type InfernoAction,
  type InfernoCard,
  type InfernoState,
} from '#/games/inferno'
import { spoken, t } from '#/lib/language'

import { teach } from './lesson'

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

function table(enemy: string, castle: string, hands: string[], next: string) {
  return (): InfernoState => {
    const [own, first] = [hands.map(deal), deal(next)]
    const helpers = hands.length === 1 ? HELPERS : []
    return {
      v: 1,
      rng: 3,
      hands: own,
      tavern: [...first, ...without(...own, first, helpers)],
      castle: deal(castle),
      discard: [],
      banished: [],
      enemy: deal(enemy)[0]!,
      damage: 0,
      zone: [],
      played: [],
      forming: null,
      seen: [],
      jester: null,
      turn: 0,
      phase: 'play',
      waiting: [],
      yielded: own.map(() => false),
      helpers,
      jestersUsed: 0,
      events: [],
    }
  }
}
const attack = (cards: string): InfernoAction => ({ type: 'attack', cardIds: ids(cards) })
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
              'This game has five suits. Stars join the four that you know. That makes 65 cards, and two Jokers.',
              'Dieses Spiel hat fünf Farben. Zu den vier bekannten kommen Sterne dazu. Das sind 65 Karten, und zwei Joker.',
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
      start: table(
        'H11',
        'D11 M11 C12',
        ['S6 C7 H4 M4 D8 S2 C3 D9'],
        'H9 C5 S9 C9 C1 S5 H5 H1 H2 M6 D4 H10 D7 S1 D2 H6 C10 M9',
      ),
      steps: [
        {
          say: t(
            'Your first enemy steps out of the fire. A whole game has fifteen of them, this lesson only four.',
            'Dein erster Gegner tritt aus dem Feuer. Im ganzen Spiel sind es fünfzehn, in dieser Lektion nur vier.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'Each turn you play a card. Its number is your attack, and its suit has a power. Spades weaken the enemy’s hits. Play the 6.',
            'In jedem Zug spielst du eine Karte. Ihre Zahl ist dein Angriff, ihre Farbe hat eine Kraft. Pik schwächt die Schläge des Gegners. Spiel die 6.',
          ),
          do: attack('S6'),
        },
        {
          say: t(
            'The Jack still stands and hits back for 10. Your 6 protects you, so 4 are left. Pay with the 4 of Hearts.',
            'Der Bube steht noch und schlägt mit 10 zurück. Deine 6 schützt dich, also bleiben 4. Bezahl mit der Herz 4.',
          ),
          do: suffer('H4'),
        },
        {
          say: t(
            'Here is the fire. At the end of a turn the enemy takes the card that was discarded last. Now he hits 4 harder, until he falls.',
            'Das ist das Feuer. Am Ende des Zugs bekommt der Gegner die Karte, die zuletzt abgelegt wurde. Jetzt trifft er um 4 härter, bis er fällt.',
          ),
          look: [ZONE],
        },
        {
          say: t(
            'So be quick. Clubs do double damage: 7 becomes 14, exactly what he has left.',
            'Also beeil dich. Kreuz macht doppelten Schaden: Aus 7 werden 14, genau so viel, wie er noch hat.',
          ),
          do: attack('C7'),
        },
        {
          say: t(
            'An exact hit brings him to your side: he lies on top of the tavern now. If you hit harder than needed, he goes to the discard pile instead.',
            'Ein genauer Treffer holt ihn auf deine Seite: Er liegt jetzt oben auf der Taverne. War der Treffer höher als nötig, kommt er auf den Ablagestapel.',
          ),
        },
        {
          say: t(
            'Whoever defeats a royal takes no hit and plays again. All cards that were played, and the flames, are discarded.',
            'Wer einen Adligen besiegt, wird nicht getroffen und ist gleich noch einmal dran. Die gespielten Karten und die Flammen werden abgelegt.',
          ),
        },
      ],
    },
    {
      title: t('Mages', 'Magier'),
      steps: [
        {
          say: t(
            'Stars are mages. A mage looks at as many cards of the tavern as its number, and one of them joins the attack. Play the 4.',
            'Sterne sind Magier. Ein Magier sieht so viele Karten der Taverne an, wie seine Zahl sagt, und eine davon greift mit an. Spiel die 4.',
          ),
          do: attack('M4'),
        },
        {
          say: t(
            'There he is, the Jack you won over. In your hands he counts 10, a Queen 15 and a King 20. Take him.',
            'Da ist er, der Bube, den du gewonnen hast. Bei dir zählt er 10, eine Dame 15 und ein König 20. Nimm ihn.',
          ),
          do: choose('H11'),
        },
        {
          say: t(
            'The other three were discarded. But hearts bring cards back: up to 14, as much as the whole attack. So everything is in the tavern again.',
            'Die anderen drei wurden abgelegt. Aber Herz holt Karten zurück: bis zu 14, so viel wie der ganze Angriff. Also ist alles wieder in der Taverne.',
          ),
        },
        {
          say: t(
            'You have to pay 10. The order matters, because the last card feeds the enemy. So first the 8, then the 2.',
            'Du musst 10 bezahlen. Die Reihenfolge ist wichtig, denn die letzte Karte geht an den Gegner. Also erst die 8, dann die 2.',
          ),
          do: suffer('D8 S2'),
          ordered: true,
        },
        {
          say: t(
            'Just 2 more for him. You may never discard a card more than you need. 6 are left, so the 3 of Clubs is exact.',
            'Nur 2 mehr für ihn. Du darfst nie eine Karte mehr abwerfen, als du brauchst. Er hat noch 6, also trifft die Kreuz 3 genau.',
          ),
          do: attack('C3'),
          stack: onTop('D11 C9 C1 S5 H5 H1 H2 M6'),
        },
        {
          say: t(
            'An attack with a mage costs something: its cards are banished and never come back. So the 4 and the Jack of Hearts are gone for good.',
            'Ein Angriff mit einem Magier kostet etwas: Seine Karten sind verbannt und kommen nie zurück. Die 4 und der Herz-Bube sind also für immer weg.',
          ),
        },
      ],
    },
    {
      title: t('The Jack of Stars', 'Der Stern-Bube'),
      steps: [
        {
          say: t(
            'The royal of stars has 10 more health. Like every enemy, it is immune to the power of its own suit. The damage still counts.',
            'Der Stern hat 10 Leben mehr. Wie jeder Gegner ist er immun gegen die Kraft seiner eigenen Farbe. Der Schaden zählt trotzdem.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'You have one card left. A diamond draws as many as its number says, until you hold 8.',
            'Du hast nur noch eine Karte. Mit Karo ziehst du so viele nach, wie die Zahl sagt, bis du 8 auf der Hand hast.',
          ),
          do: attack('D9'),
        },
        {
          say: t(
            'Pay 10 again. An ace counts only 1, so it is good food for the enemy. First the 9 of Clubs, then the ace.',
            'Bezahl wieder 10. Ein Ass zählt nur 1, also ist es gutes Futter für den Gegner. Erst die Kreuz 9, dann das Ass.',
          ),
          do: suffer('C9 C1'),
          ordered: true,
        },
        {
          say: t(
            'But this enemy is special. A royal of stars is also immune to every suit in its flames. Now your clubs have no power either.',
            'Aber dieser Gegner ist besonders. Ein Stern ist auch gegen jede Farbe in seinen Flammen immun. Jetzt wirkt auch dein Kreuz nicht mehr.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'You can play cards of the same number together, if they add up to 12 at most. Each suit then works with the whole sum. Play both Fives.',
            'Karten mit derselben Zahl kannst du zusammen spielen, wenn sie höchstens 12 ergeben. Jede Farbe wirkt dann mit der ganzen Summe. Spiel beide Fünfen.',
          ),
          do: attack('S5 H5'),
        },
        {
          say: t(
            'Of his 11 only 1 is left. The 2 of Hearts is enough.',
            'Von seinen 11 bleibt nur 1 übrig. Die Herz 2 reicht.',
          ),
          do: suffer('H2'),
          stack: onTop('H4 S6 H10 D7 S1 D2 H6'),
        },
        {
          say: t(
            'He has 11 left. An ace joins any one other card and adds 1 and its suit. Play your Jack with the ace.',
            'Er hat noch 11. Ein Ass begleitet genau eine andere Karte und gibt ihr 1 und seine Farbe dazu. Spiel deinen Buben mit dem Ass.',
          ),
          do: attack('D11 H1'),
        },
        {
          say: t(
            'Exactly! And the diamond of your Jack filled your hand on top.',
            'Genau getroffen! Und das Karo deines Buben hat dir noch die Hand gefüllt.',
          ),
        },
      ],
    },
    {
      title: t('Help in the fire', 'Hilfe im Feuer'),
      steps: [
        {
          say: t(
            'Your last enemy: the Queen has 30 health and hits for 15. A King has 40 and hits for 20.',
            'Dein letzter Gegner: Die Dame hat 30 Leben und schlägt mit 15 zu. Ein König hat 40 und schlägt mit 20 zu.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'These are your helpers. Each one joins an attack once, if you play a card of the same number. Take your 4 with the 4 of Spades.',
            'Das sind deine Helfer. Jeder greift einmal mit an, wenn du eine Karte mit derselben Zahl spielst. Nimm deine 4 und dazu die Pik 4.',
          ),
          do: attack('H4 S4'),
          look: [HELP()],
        },
        {
          say: t(
            'The helper protects you with 8, so 7 are left. Your 7 of Diamonds is exactly enough.',
            'Der Helfer schützt dich mit 8, also bleiben 7. Deine Karo 7 reicht genau.',
          ),
          do: suffer('D7'),
        },
        {
          say: t(
            'The Queen is immune to clubs, but a Jester does not care. He attacks with 8 as any suit you like. Tap a Jester and choose clubs.',
            'Die Dame ist immun gegen Kreuz, aber einem Narren ist das egal. Er greift mit 8 als Farbe deiner Wahl an. Tippe auf einen Narren und wähle Kreuz.',
          ),
          do: { type: 'jester', as: 'clubs' },
          look: ['[data-jester="any"]', '[data-jester="clubs"]'],
        },
        {
          say: t(
            'That was 16 damage. But the flames are high, and she hits for 14. Pay with the 10, then the 6 of Hearts.',
            'Das waren 16 Schaden. Aber die Flammen sind hoch, und sie schlägt mit 14 zu. Bezahl mit der 10 und dann mit der Herz 6.',
          ),
          do: suffer('H10 H6'),
          ordered: true,
        },
        {
          say: t(
            'With a full hand you can also play dead: you discard all of it. That is always enough, whatever the cards are worth.',
            'Mit voller Hand kannst du dich auch tot stellen: Du legst alles ab. Das genügt immer, egal wie viel die Karten wert sind.',
          ),
        },
        {
          say: t('6 are left. Finish her.', 'Noch 6. Gib ihr den Rest.'),
          do: attack('S6'),
        },
        {
          say: t(
            'The fire is out! Winning without a Jester is gold, with one silver, with two bronze.',
            'Das Feuer ist aus! Ohne Narren gewinnst du Gold, mit einem Silber, mit zweien Bronze.',
          ),
        },
      ],
    },
    {
      title: t('Together', 'Zusammen'),
      scene: t(
        'With friends there are no helpers, but you help each other. We clear the table, and two of them sit down.',
        'Mit Freunden gibt es keine Helfer, dafür helft ihr euch gegenseitig. Wir räumen den Tisch ab, und zwei setzen sich dazu.',
      ),
      names: ['You', 'Mia', 'Ben'],
      start: table(
        'S11',
        'H11 D12 C13',
        ['H4 S8 D7 C3 C9 C2', 'D4 C6 H7 S3 M2 D10', 'J H8 M9 D6 C5 S10'],
        'M7 H5 D9 C10',
      ),
      steps: [
        {
          say: t(
            'Two players hold up to 7 cards, three 6 and four 5. One Jester is shuffled into the tavern. Never tell each other which cards you hold.',
            'Zu zweit habt ihr bis zu 7 Karten, zu dritt 6, zu viert 5. Ein Narr ist in die Taverne gemischt. Verratet euch nie, welche Karten ihr habt.',
          ),
        },
        { say: t('You begin. Play the 4.', 'Du fängst an. Spiel die 4.'), do: attack('H4') },
        {
          say: t(
            'Your attack waits for the others. Whoever has the same number may add it, up to 12 together. Mia adds a 4.',
            'Dein Angriff wartet auf die anderen. Wer dieselbe Zahl hat, darf sie dazulegen, zusammen bis 12. Mia legt eine 4 dazu.',
          ),
          auto: [{ type: 'join', cardIds: ids('D4') }],
        },
        {
          say: t(
            'Now it is 8, and the diamond draws for everyone: you first, then in turn. But only you take the hit. First the 7, then the 3.',
            'Jetzt sind es 8, und das Karo zieht für alle: erst du, dann reihum. Getroffen wirst aber nur du. Erst die 7, dann die 3.',
          ),
          do: suffer('D7 C3'),
          ordered: true,
        },
        {
          say: t(
            'Mia yields: no attack, only the hit. That is allowed unless all others yielded on their last turn. Mia pays.',
            'Mia passt: kein Angriff, nur der Schlag. Das geht, außer alle anderen haben zuletzt gepasst. Mia bezahlt.',
          ),
          auto: [{ type: 'yield' }, suffer('H7 C6')],
        },
        {
          say: t(
            'Ben plays the Jester. Now one of you takes it and attacks at once. Nobody is hit in between.',
            'Ben spielt den Narren. Jetzt nimmt ihn einer von euch und greift sofort an. Dazwischen wird niemand getroffen.',
          ),
          auto: [attack('J')],
        },
        {
          say: t(
            'You have a good attack for it, so take the Jester.',
            'Du hast einen guten Angriff dafür, also nimm den Narren.',
          ),
          do: { type: 'claim' },
        },
        {
          say: t(
            'The Jack of Spades is immune to spades. But not now, because the Jester attacks with you. Play the 8.',
            'Der Pik-Bube ist immun gegen Pik. Aber jetzt nicht, denn der Narr greift mit an. Spiel die 8.',
          ),
          do: attack('S8'),
        },
        {
          say: t(
            'Your shield works, and it stays until he falls. 11 are left for you to pay. First the 9, then the 2.',
            'Dein Schutz wirkt, und er bleibt, bis er fällt. Für dich bleiben 11 zu bezahlen. Erst die 9, dann die 2.',
          ),
          do: suffer('C9 C2'),
          ordered: true,
        },
        {
          say: t(
            'If one of you cannot pay, all of you lose. So look at how many cards the others hold, and how high the flames are.',
            'Kann einer von euch nicht zahlen, verlieren alle. Achtet also darauf, wie viele Karten die anderen haben und wie hoch die Flammen sind.',
          ),
        },
      ],
    },
  ])
