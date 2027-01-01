import { cardsOf, joker, range } from '#/games/cards'
import type { RegicideAction, RegicideState } from '#/games/regicide'
import { spoken, t } from '#/lib/language'

import { deal, ids, one, without } from './cards'
import { teach } from './lesson'

interface Table extends Partial<
  Omit<RegicideState, 'hands' | 'enemy' | 'castle' | 'tavern' | 'discard'>
> {
  enemy: string
  castle: string
  hands: string[]
  /** The next cards of the tavern. */
  next: string
}
function table({ enemy, castle, hands, next, ...more }: Table) {
  return (): RegicideState => {
    const [own, first] = [hands.map(deal), deal(next)]
    const jesters = hands.length > 2 ? [joker(1)] : []
    const played = (more.played ?? []).flatMap(({ cards }) => cards)
    const all = [...cardsOf(range(1, 10)), ...jesters]
    const nobody = own.map(() => null)
    return {
      v: 1,
      rng: 3,
      hands: own,
      tavern: [...first, ...without(all, ...own, first, played)],
      castle: deal(castle),
      discard: [],
      enemy: one(enemy),
      damage: 0,
      played: [],
      immunityCancelled: false,
      turn: 0,
      phase: 'play',
      yielded: own.map(() => false),
      jestersUsed: 0,
      signals: nobody,
      events: [],
      ...more,
    }
  }
}
const attack = (cards: string): RegicideAction => ({ type: 'attack', cardIds: ids(cards) })
const suffer = (cards: string): RegicideAction => ({ type: 'suffer', cardIds: ids(cards) })
const ENEMY = spoken(() => t('[aria-label="Enemy"]', '[aria-label="Gegner"]'))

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
              'We play with one ordinary deck of 52 cards and two Jokers.',
              'Wir spielen mit einem normalen Deck aus 52 Karten und zwei Jokern.',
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
      start: table({
        enemy: 'D11',
        castle: 'C11 D12 S13',
        hands: ['S6 C7 H4 D3 C2 H9 S2 D8'],
        next: 'S10 C8 C3 H3 S3 C1 S5 D6 H1 S1 D10 H10 C10 C9 H8 D7 H5 D4',
      }),
      steps: [
        {
          say: t(
            'Your first enemy steps out of the castle. A whole game has twelve of them, this lesson only four: two Jacks, a Queen and a King.',
            'Dein erster Gegner tritt aus dem Schloss. Im ganzen Spiel sind es zwölf, in dieser Lektion nur vier: zwei Buben, eine Dame und ein König.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'Each turn you play a card. Its number is your attack, and its suit has a power. Spades weaken the enemy’s hits. Play the 6.',
            'In jedem Zug spielst du eine Karte. Ihre Zahl ist dein Angriff, und ihre Farbe hat eine Kraft. Pik schwächt die Schläge des Gegners. Spiel die 6.',
          ),
          do: attack('S6'),
        },
        {
          say: t(
            'The Jack still stands and hits back for 10. Your 6 protects you, so 4 are left. Discard cards worth 4 or more.',
            'Der Bube steht noch und schlägt mit 10 zurück. Deine 6 schützt dich, also bleiben 4. Wirf Karten ab, die zusammen mindestens 4 zählen.',
          ),
          do: suffer('H4'),
        },
        {
          say: t(
            'Your shield stays until this Jack falls. Now clubs: they do double damage.',
            'Dein Schutz bleibt, bis dieser Bube fällt. Jetzt Kreuz: Das macht doppelten Schaden.',
          ),
          do: attack('C7'),
        },
        {
          say: t(
            '6 and 14 make 20, exactly his health. An exact hit brings him to your side: he now lies on top of the tavern, your draw pile.',
            '6 und 14 sind 20, genau so viel, wie er Leben hat. Ein genauer Treffer holt ihn auf deine Seite: Er liegt jetzt oben auf der Taverne, deinem Nachziehstapel.',
          ),
        },
        {
          say: t(
            'Whoever defeats a royal takes no hit and plays again. If you hit harder than needed, the royal goes to the discard pile instead.',
            'Wer einen Adligen besiegt, wird nicht getroffen und ist gleich noch einmal dran. War der Treffer höher als nötig, kommt der Adlige auf den Ablagestapel.',
          ),
        },
      ],
    },
    {
      title: t('Fresh cards', 'Frische Karten'),
      steps: [
        {
          say: t(
            'You are running out of cards. A diamond draws as many as its number says, until you hold 8.',
            'Dir gehen die Karten aus. Mit Karo ziehst du so viele nach, wie die Zahl sagt, bis du 8 auf der Hand hast.',
          ),
          do: attack('D8'),
        },
        {
          say: t(
            'There he is, the Jack you won over. The new one hits for the full 10. Pay with the 10 of Spades.',
            'Da ist er, der Bube, den du gewonnen hast. Der neue schlägt mit vollen 10 zu. Bezahl mit der Pik 10.',
          ),
          do: suffer('S10'),
        },
        {
          say: t(
            'Hearts bring discarded cards back: up to nine of them go under the tavern. If it runs dry, you can draw nothing.',
            'Herz holt abgelegte Karten zurück: Bis zu neun kommen unter die Taverne. Ist sie leer, kannst du nichts mehr ziehen.',
          ),
          do: attack('H9'),
        },
        {
          say: t(
            'He hits again. The 8 and the 2 are just enough.',
            'Er schlägt wieder zu. Die 8 und die 2 reichen gerade so.',
          ),
          do: suffer('C8 C2'),
        },
        {
          say: t(
            'This is the Jack of Clubs, so your clubs do no double damage. An enemy ignores the power of its own suit, but the damage itself still counts.',
            'Das ist der Kreuz-Bube, also macht dein Kreuz keinen doppelten Schaden. Gegen die Kraft der eigenen Farbe ist jeder Gegner immun, der Schaden zählt aber trotzdem.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'In your hand a Jack is worth 10, a Queen 15 and a King 20. Play your Jack.',
            'Auf deiner Hand zählt ein Bube 10, eine Dame 15 und ein König 20. Spiel deinen Buben.',
          ),
          do: attack('D11'),
        },
        {
          say: t(
            'He fell, and with his suit your Jack drew new cards on top. On to the next one.',
            'Er ist gefallen, und die Farbe deines Buben hat dir noch neue Karten gebracht. Auf zum Nächsten.',
          ),
        },
      ],
    },
    {
      title: t('Two at once', 'Zwei auf einmal'),
      steps: [
        {
          say: t(
            'A Queen has 30 health and hits for 15. A King has 40 and hits for 20. For that you need more than one card.',
            'Eine Dame hat 30 Leben und schlägt mit 15 zu. Ein König hat 40 und schlägt mit 20 zu. Dafür brauchst du mehr als eine Karte.',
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
            'Each suit worked with the whole 9: double damage, up to nine cards back, nine less for you to take. Pay the other 6.',
            'Jede Farbe wirkt mit der ganzen 9: doppelter Schaden, bis zu neun Karten zurück und 9 weniger gegen dich. Bezahl die übrigen 6.',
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
            'With the ace that is 6, doubled because your companion is a club. That makes exactly 30. The Queen is yours.',
            'Mit dem Ass sind es 6, verdoppelt, weil dein Gefährte Kreuz ist. Zusammen genau 30. Die Dame gehört dir.',
          ),
        },
      ],
    },
    {
      title: t('A tight spot', 'In der Klemme'),
      steps: [
        {
          say: t(
            'The last one is the King of Spades. Your spades cannot protect you from him, and he hits for 20.',
            'Der letzte ist der Pik-König. Dein Pik schützt dich nicht vor ihm, und er schlägt mit 20 zu.',
          ),
          look: [ENEMY()],
        },
        {
          say: t(
            'You only have two cards. Draw three with your diamond.',
            'Du hast nur noch zwei Karten. Zieh mit deinem Karo drei neue.',
          ),
          do: attack('D3'),
        },
        {
          say: t(
            'You need 20, and your whole hand is worth 19! If you cannot pay, you lose. But alone you have two Jesters: tap Jester, then Use it.',
            'Du brauchst 20, und deine ganze Hand zählt 19! Kannst du nicht zahlen, verlierst du. Aber allein hast du zwei Narren: Tippe auf Narr, dann auf Einsetzen.',
          ),
          do: { type: 'refill' },
        },
        {
          say: t(
            'A Jester throws your hand away and gives you eight new cards. Now you can pay.',
            'Ein Narr wirft deine Hand ab und gibt dir acht neue Karten. Jetzt kannst du zahlen.',
          ),
          do: suffer('D10 H10'),
        },
        {
          say: t(
            'Hit him with your strongest club. That makes 20.',
            'Triff ihn mit deinem stärksten Kreuz. Das sind 20.',
          ),
          do: attack('C10'),
        },
        {
          say: t(
            'He hits once more. Keep the 9 of Clubs.',
            'Er schlägt noch einmal zu. Behalte die Kreuz 9.',
          ),
          do: suffer('H8 D7 H5'),
        },
        { say: t('And now finish him.', 'Und jetzt gib ihm den Rest.'), do: attack('C9') },
        {
          say: t(
            'The castle is free! Winning without a Jester is gold, with one silver, with two bronze. You can also use one before you attack.',
            'Das Schloss ist frei! Ohne Narren gewinnst du Gold, mit einem Silber, mit zweien Bronze. Einen Narren darfst du auch vor dem Angriff einsetzen.',
          ),
        },
      ],
    },
    {
      title: t('Together', 'Zusammen'),
      scene: t(
        'With friends some things are different. We clear the table, and two of them sit down.',
        'Mit Freunden ist manches anders. Wir räumen den Tisch ab, und zwei setzen sich dazu.',
      ),
      names: ['You', 'Mia', 'Ben'],
      start: table({
        enemy: 'S11',
        castle: 'H11 D12 C13',
        hands: ['D5 H10 S8 C2 C4', 'H2 S10 C3 D2', 'J H7 S3 D6 C5'],
        next: 'C9 D7 S2 H5 D4',
      }),
      steps: [
        {
          say: t(
            'You all fight the same castle, one after the other. Two players hold 7 cards, three 6 and four 5.',
            'Ihr kämpft alle gegen dasselbe Schloss, reihum. Zu zweit habt ihr 7 Karten auf der Hand, zu dritt 6 und zu viert 5.',
          ),
        },
        {
          say: t(
            'Never tell each other which cards you hold. Diamonds now feed everyone: from you on, all draw in turn. Play the 5.',
            'Verratet euch nie, welche Karten ihr habt. Karo hilft jetzt allen: Ihr zieht reihum, du zuerst. Spiel die 5.',
          ),
          do: attack('D5'),
        },
        {
          say: t(
            'Whoever attacked takes the hit alone. Pay with the 10 of Hearts.',
            'Wer angreift, wird allein getroffen. Bezahl mit der Herz 10.',
          ),
          do: suffer('H10'),
        },
        {
          say: t(
            'Mia has no good attack and yields: no attack, only the hit. Mia pays it.',
            'Mia hat keinen guten Angriff und passt: kein Angriff, nur der Schlag. Mia bezahlt ihn.',
          ),
          auto: [{ type: 'yield' }, suffer('S10')],
        },
        {
          say: t(
            'You may not yield if everyone else did so on their last turn. Ben plays a Jester. With three or more players they are in the deck.',
            'Du darfst nicht passen, wenn alle anderen gerade gepasst haben. Ben spielt einen Narren. Zu dritt oder viert stecken sie im Deck.',
          ),
          auto: [attack('J')],
        },
        {
          say: t(
            'A Jester breaks the immunity of the enemy, and there is no hit. Then Ben chooses who goes next. You could now signal: I have a good play.',
            'Ein Narr bricht die Immunität des Gegners, und sein Schlag fällt aus. Dann bestimmt Ben, wer weitermacht. Du dürftest jetzt andeuten: Ich habe einen guten Zug.',
          ),
          auto: [{ type: 'chooseNext', player: 0 }],
        },
        {
          say: t(
            'Ben picked you. Before, your spades did nothing against the Jack of Spades. Now they work.',
            'Ben hat dich gewählt. Vorher war dein Pik gegen den Pik-Buben machtlos. Jetzt wirkt es.',
          ),
          do: attack('S8'),
        },
        {
          say: t('Only 2 are left of his hit.', 'Von seinem Schlag sind nur 2 übrig.'),
          do: suffer('C2'),
        },
        {
          say: t(
            'If one of you cannot pay, all of you lose. So keep an eye on how many cards the others hold.',
            'Kann einer von euch nicht zahlen, verlieren alle. Behaltet also im Blick, wie viele Karten die anderen haben.',
          ),
        },
      ],
    },
  ])
