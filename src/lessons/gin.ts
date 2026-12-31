import { cardsOf, range } from '#/games/cards'
import { gin, type GinAction, type GinState } from '#/games/gin'
import { ginForAll, type GinTeamsState } from '#/games/gin-teams'
import { spoken, t } from '#/lib/language'

import { deal, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']

/** A new hand: yours, Mia's, the open card and the cards that come next. */
function hand(mine: string, theirs: string, open: string, next: string) {
  const [a, b, pile, first] = [deal(mine), deal(theirs), deal(open), deal(next)]
  return {
    cards: [a, b],
    pile,
    stock: [...first, ...without(cardsOf(range(1, 13)), a, b, pile, first)],
  }
}
const OPEN = spoken(() => t('[aria-label^="Open card"]', '[aria-label^="Offene Karte"]'))
const HIDDEN = spoken(() => t('[aria-label^="Hidden cards"]', '[aria-label^="Verdeckte Karten"]'))
const both = [{ type: 'refuse' }, { type: 'refuse' }] as const

/** Two hands beside each other, both shortly before a knock. You sit at the first one. */
function teams(): GinTeamsState | GinState {
  const state = ginForAll.create(1, 4, { mode: 'classic' })
  if (!('teams' in state)) return state
  const near = (turn: number, cards: ReturnType<typeof hand>): GinState => ({
    ...gin.create(1, 2, { mode: 'classic' }),
    dealer: 1 - turn,
    turn,
    step: 'discard',
    ...cards,
  })
  return {
    ...state,
    scores: [61, 74],
    tables: [
      {
        at: [0, 1],
        hand: near(
          0,
          hand('H4 H5 H6 C9 D9 S9 C2 D2 S2 S1 H13', 'D10 D11 D12 C4 D4 S4 S13 C6 H8 C13', 'D7', ''),
        ),
      },
      {
        at: [2, 3],
        hand: near(
          1,
          hand('S8 S9 S10 C2 D2 H2 D5 S5 H1 C1', 'C5 C6 C7 D3 H3 S3 H10 H11 H12 D1 S12', 'D13', ''),
        ),
      },
    ],
  }
}

/** A short match over three hands, and then two tables for the variants. */
export const lesson = () =>
  teach<GinState | GinTeamsState, GinAction>('gin', [
    {
      title: t('Sets and runs', 'Sätze und Folgen'),
      kit: {
        groups: [{ name: t('The deck', 'Das Deck'), cards: cardsOf(range(1, 13)) }],
        steps: [
          {
            say: t(
              'We play with one ordinary deck of 52 cards, without Jokers. Every card is in the game.',
              'Wir spielen mit einem normalen Deck aus 52 Karten, ohne Joker. Jede Karte ist dabei.',
            ),
          },
          {
            say: t(
              'All cards are shuffled, and each of you gets ten. One more card is turned open, and the other 31 are the hidden pile.',
              'Alle Karten werden gemischt, und jeder bekommt zehn. Eine weitere wird aufgedeckt, die anderen 31 sind der verdeckte Stapel.',
            ),
          },
        ],
      },
      names,
      start: () => ({
        ...gin.create(1, 2, { mode: 'classic' }),
        dealer: 1,
        turn: 0,
        ...hand(
          'H4 H5 H6 C9 D9 S9 C2 S3 D7 S12',
          'D10 D11 D12 C4 D4 S4 S13 C6 H8 C13',
          'H7',
          'D5 D1',
        ),
      }),
      steps: [
        {
          say: t(
            'Here are the hidden pile and the open card. Your ten cards are below, and Mia holds ten that you cannot see.',
            'Hier sind der verdeckte Stapel und die offene Karte. Deine zehn Karten liegen unten, und Mia hat zehn, die du nicht siehst.',
          ),
          look: [HIDDEN(), OPEN()],
        },
        {
          say: t(
            'Turn your ten cards into melds. A run is three or more in a row of one suit, like your hearts. The coloured bar marks it.',
            'Mach aus deinen zehn Karten Meldungen. Eine Folge sind drei oder mehr in einer Farbe hintereinander, wie dein Herz. Der farbige Balken zeigt sie.',
          ),
          look: ['[data-card="hearts-4"]', '[data-card="hearts-5"]', '[data-card="hearts-6"]'],
        },
        {
          say: t(
            'A set is three or four cards of the same number, like your Nines. A card can only be in one meld.',
            'Ein Satz sind drei oder vier Karten mit derselben Zahl, wie deine Neunen. Eine Karte gehört immer nur zu einer Meldung.',
          ),
          look: ['[data-card="clubs-9"]', '[data-card="diamonds-9"]', '[data-card="spades-9"]'],
        },
        {
          say: t(
            'All the rest is deadwood: 22 now. An ace is always low and counts 1, court cards count 10. You want as little of it as possible.',
            'Alles andere sind Restpunkte: jetzt 22. Ein Ass ist immer niedrig und zählt 1, Bube, Dame und König zählen 10. Davon willst du so wenig wie möglich.',
          ),
        },
        {
          say: t(
            'A hand begins with one open card, and you may take it first. The 7 of Hearts makes your run longer. Take it.',
            'Eine Hand beginnt mit einer offenen Karte, und du darfst sie zuerst nehmen. Die Herz 7 macht deine Folge länger. Nimm sie.',
          ),
          do: { type: 'take' },
          look: [OPEN()],
        },
        {
          say: t(
            'Then you always throw one card away, but never the open card you just took. The Queen costs you the most.',
            'Danach wirfst du immer eine Karte ab, aber nie die offene, die du gerade genommen hast. Die Dame kostet dich am meisten.',
          ),
          do: { type: 'discard', cardId: 'spades-12' },
        },
        {
          say: t(
            'Mia draws a hidden card and throws a King away.',
            'Mia zieht eine verdeckte Karte und wirft einen König ab.',
          ),
          auto: [{ type: 'draw' }, { type: 'discard', cardId: 'clubs-13' }],
        },
        {
          say: t(
            'Each turn you choose: the open card or a hidden one. That King is no use to you, so draw a hidden card.',
            'In jedem Zug wählst du: die offene Karte oder eine verdeckte. Der König nützt dir nichts, also zieh eine verdeckte.',
          ),
          do: { type: 'draw' },
          look: [HIDDEN()],
        },
      ],
    },
    {
      title: t('Knocking', 'Klopfen'),
      names,
      steps: [
        {
          say: t(
            'An ace, only 1 deadwood. Without the 7 of Diamonds you have 6 left. With 10 or less you may end the hand.',
            'Ein Ass, nur 1 Restpunkt. Ohne die Karo 7 bleiben dir 6. Mit 10 oder weniger darfst du die Hand beenden.',
          ),
        },
        {
          say: t(
            'That is called knocking. Choose the 7 of Diamonds and knock with it.',
            'Das heißt klopfen. Wähle die Karo 7 und klopf mit ihr.',
          ),
          do: { type: 'knock', cardId: 'diamonds-7' },
        },
        {
          say: t(
            'Both hands lie open. Mia may add cards to your melds, so the 8 of Hearts joins your run and does not count.',
            'Beide Hände liegen offen. Mia darf an deine Meldungen anlegen, also kommt die Herz 8 an deine Folge und zählt nicht.',
          ),
        },
        {
          say: t(
            'Mia has 21 deadwood left and you have 6. You get the difference, 15 points.',
            'Mia hat noch 21 Restpunkte und du 6. Du bekommst den Unterschied, 15 Punkte.',
          ),
        },
        {
          say: t(
            'The first with 100 points wins. On to the next hand.',
            'Wer zuerst 100 Punkte hat, gewinnt. Auf zur nächsten Hand.',
          ),
          do: { type: 'next' },
        },
        {
          say: t(
            'New cards. Whoever won the last hand deals, and the other one begins.',
            'Neue Karten. Wer die letzte Hand gewonnen hat, gibt, und der andere beginnt.',
          ),
          auto: [{ type: 'next' }],
          stack: (state) => ({
            ...state,
            ...hand(
              'S5 S6 S7 H11 D11 C11 C9 D2 C2 H1',
              'C6 C7 C8 D3 H3 S3 S1 D1 H4 D13',
              'S13',
              'C5',
            ),
          }),
        },
      ],
    },
    {
      title: t('Undercut', 'Unterboten'),
      names,
      steps: [
        {
          say: t(
            'Mia may take the open King first, but does not want it.',
            'Mia darf den offenen König zuerst nehmen, will ihn aber nicht.',
          ),
          auto: [{ type: 'refuse' }],
        },
        {
          say: t(
            'It is no use to you either. Leave it.',
            'Dir nützt er auch nichts. Lass ihn liegen.',
          ),
          do: { type: 'refuse' },
        },
        {
          say: t(
            'Nobody took it, so Mia has to draw a hidden card. And Mia knocks at once! That is a risk.',
            'Keiner wollte ihn, also muss Mia eine verdeckte Karte ziehen. Und Mia klopft sofort! Das ist gewagt.',
          ),
          auto: [{ type: 'draw' }, { type: 'knock', cardId: 'diamonds-13' }],
        },
        {
          say: t(
            'Mia knocked with 6. Your 9 of Clubs fits the run of clubs, so you may lay it there. Only 5 deadwood is left to you.',
            'Mia hat mit 6 geklopft. Deine Kreuz 9 passt an die Kreuz-Folge, also darfst du sie dort anlegen. Dir bleiben nur 5 Restpunkte.',
          ),
        },
        {
          say: t(
            'You have as little as Mia or less: an undercut. You get the difference and 10 points on top.',
            'Du hast so wenig wie Mia oder weniger: unterboten. Du bekommst den Unterschied und 10 Punkte dazu.',
          ),
        },
        {
          say: t('You lead with 26. Next hand.', 'Du führst mit 26. Nächste Hand.'),
          do: { type: 'next' },
        },
        {
          say: t('You are dealt a wonderful hand.', 'Du bekommst eine wunderbare Hand.'),
          auto: [{ type: 'next' }],
          stack: (state) => ({
            ...state,
            ...hand(
              'H4 H5 H6 H7 C9 D9 S9 C1 C2 S12',
              'S10 S11 S3 C4 D4 S4 D13 C6 H8 D7',
              'D8',
              'C12 C3',
            ),
          }),
        },
      ],
    },
    {
      title: t('Gin', 'Gin'),
      names,
      steps: [
        {
          say: t(
            'Nobody wants the open card, so Mia draws and throws a Queen away.',
            'Keiner will die offene Karte, also zieht Mia und wirft eine Dame ab.',
          ),
          auto: [...both, { type: 'draw' }, { type: 'discard', cardId: 'clubs-12' }],
        },
        {
          say: t(
            'Without the Queen you have only 3 deadwood, so knocking is close. But one more club would even finish everything. Draw.',
            'Ohne die Dame hast du nur 3 Restpunkte, du könntest also bald klopfen. Aber mit einem Kreuz mehr würde sogar alles aufgehen. Zieh.',
          ),
          do: { type: 'draw' },
          look: [HIDDEN()],
        },
        {
          say: t(
            'The 3 of Clubs! Without the Queen every card is in a meld. That is gin. End the hand with her.',
            'Die Kreuz 3! Ohne die Dame steckt jede Karte in einer Meldung. Das ist Gin. Beende die Hand mit ihr.',
          ),
          do: { type: 'knock', cardId: 'spades-12' },
        },
        {
          say: t(
            'For gin you get all their deadwood, here 54, and 20 points on top. Nothing can be added to your melds.',
            'Für Gin bekommst du alle Restpunkte der anderen Seite, hier 54, und 20 Punkte dazu. An deine Meldungen darf niemand anlegen.',
          ),
        },
        {
          say: t(
            'That makes 100, and you win the match. The winner gets 100 more, or 200 if the other has nothing. Each hand you won adds 20.',
            'Das macht 100, und du gewinnst die Partie. Dafür gibt es noch 100, oder 200, wenn die andere Seite nichts hat. Jede gewonnene Hand gibt 20.',
          ),
        },
      ],
    },
    {
      title: t('Oklahoma', 'Oklahoma'),
      names,
      scene: t(
        'There is a variant with a changing limit. We deal a new match for it.',
        'Es gibt eine Variante mit wechselnder Grenze. Dafür geben wir eine neue Partie.',
      ),
      start: () => ({
        ...gin.create(1, 2, { mode: 'oklahoma' }),
        dealer: 1,
        turn: 0,
        limit: 6,
        double: true,
        ...hand(
          'H4 H5 H9 C9 D2 S10 C2 S3 D7 S12',
          'S11 S13 C4 D4 S4 D13 C6 H8 C13 D10',
          'S6',
          'D9',
        ),
      }),
      steps: [
        {
          say: t(
            'This is Oklahoma. The first open card sets the limit: in this hand you need 6 deadwood or less to knock.',
            'Das ist Oklahoma. Die erste offene Karte setzt die Grenze: In dieser Hand darfst du nur mit 6 oder weniger Restpunkten klopfen.',
          ),
          look: [OPEN()],
        },
        {
          say: t(
            'And because that card is a spade, this hand counts double. You play to 150.',
            'Und weil diese Karte Pik ist, zählt die Hand doppelt. Gespielt wird bis 150.',
          ),
        },
        {
          say: t(
            'All the rest stays the same. Leave the 6.',
            'Alles andere bleibt gleich. Lass die 6 liegen.',
          ),
          do: { type: 'refuse' },
        },
        {
          say: t('Mia does not want it either.', 'Mia will sie auch nicht.'),
          auto: [{ type: 'refuse' }],
        },
        {
          say: t(
            'So you have to draw a hidden card, and the hand goes on as always.',
            'Also musst du eine verdeckte Karte ziehen, und die Hand läuft weiter wie immer.',
          ),
          do: { type: 'draw' },
          look: [HIDDEN()],
        },
        {
          say: t(
            'If only two hidden cards are left and nobody has knocked, the hand does not count.',
            'Sind nur noch zwei verdeckte Karten da und keiner hat geklopft, zählt die Hand nicht.',
          ),
        },
        {
          say: t(
            'With three players, two play and one waits. Whoever loses the hand waits next.',
            'Zu dritt spielen zwei, und einer wartet. Wer die Hand verliert, wartet als Nächstes.',
          ),
        },
      ],
    },
    {
      title: t('In teams', 'In Teams'),
      names: ['You', 'Mia', 'Ben', 'Kim'],
      scene: t(
        'Four can play too, in two teams. Ben and Kim sit down, and we join them in the middle of a deal.',
        'Es geht auch zu viert, in zwei Teams. Ben und Kim setzen sich dazu, und wir steigen mitten in einer Runde ein.',
      ),
      start: teams,
      steps: [
        {
          say: t(
            'Partners sit across from each other: you and Ben play against Mia and Kim. Their points and yours stand up here.',
            'Partner sitzen sich gegenüber: Du und Ben spielt gegen Mia und Kim. Eure Punkte und ihre stehen hier oben.',
          ),
          look: ['[data-pile="seat-0"]', '[data-pile="seat-1"]'],
        },
        {
          say: t(
            'Everyone plays a hand of their own, so we need two decks. You play against Mia now, and this line shows how Ben is doing against Kim.',
            'Jeder spielt seine eigene Hand, also brauchen wir zwei Decks. Du spielst jetzt gegen Mia, und diese Zeile zeigt, wie es bei Ben gegen Kim steht.',
          ),
          look: ['[data-across]'],
        },
        {
          say: t(
            'Only the ace is left over when the King goes. Knock with him.',
            'Wenn der König geht, bleibt nur das Ass übrig. Klopf mit ihm.',
          ),
          do: { type: 'knock', cardId: 'hearts-13' },
        },
        {
          say: t(
            'Your hand is over, but the deal is not. Now Kim knocks against Ben.',
            'Deine Hand ist vorbei, die Runde aber noch nicht. Jetzt klopft Kim gegen Ben.',
          ),
          auto: [{ type: 'knock', cardId: 'spades-12' }],
        },
        {
          say: t(
            'Each team has won a hand, so the better one gets the difference. If you had both won, all points would be yours.',
            'Jedes Team hat eine Hand gewonnen, also bekommt das bessere den Unterschied. Hättet ihr beide gewonnen, wären alle Punkte eure.',
          ),
        },
        {
          say: t(
            'With the next deal the opponents change: you play Kim, and Ben plays Mia. The first team with 125 points wins.',
            'In der nächsten Runde wechseln die Gegner: Du spielst gegen Kim und Ben gegen Mia. Das erste Team mit 125 Punkten gewinnt.',
          ),
        },
      ],
    },
  ])
