import { cardsOf, range, type Card } from '#/games/cards'
import { duels, PLAIN_DUEL, type DuelsAction, type DuelsState } from '#/games/duels'
import { spoken, t } from '#/lib/language'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const names = ['You', 'Mia']
const DECK = cardsOf(range(1, 13))
/** The second deck lies on the same table, so its cards have names of their own. */
const rival = (cards: readonly Card[]) => cards.map((card) => ({ ...card, id: `rival-${card.id}` }))
const theirs = (line: string) => ids(line).map((id) => `rival-${id}`)

/** A hand and the cards that come after it. The lesson plays with a few cards less. */
const stacked = (hand: string, next: string, size = 40) => {
  const [held, first] = [deal(hand), deal(next)]
  return { hand: held, deck: [...first, ...without(DECK, held, first)].slice(0, size) }
}
const foes = (hand: string, next: string, size?: number) => {
  const { hand: held, deck } = stacked(hand, next, size)
  return { hand: rival(held), deck: rival(deck) }
}

const RAMPART = '[data-spot="0"]'
const BASH = '[data-spot="1"]'
const MARCH = '[data-spot="2"]'
const BULWARK = '[data-spot="3"]'
const foe = (ability: string) => `[aria-label^="Mia: ${ability}"]`
const YOU = spoken(() => t('button[aria-label^="You:"]', 'button[aria-label^="Du:"]'))
const MIA = spoken(() =>
  t(
    'button[aria-label^="Mia:"][aria-label$="Show abilities"]',
    'button[aria-label^="Mia:"][aria-label$="Fähigkeiten zeigen"]',
  ),
)

function duel(): DuelsState {
  const state = duels.create(1, 2, PLAIN_DUEL)
  Object.assign(
    state.players[0],
    stacked(
      'H4 C4 H9 H12 S6',
      'D6 H2 C8 S3 D2 C6 H7 S8 D11 H5 S5 C3 D8 C2 H6 D10 S9 S4 C12 D3 C9 S10 D9 H3 H8 H13 D5 C5',
    ),
  )
  Object.assign(
    state.players[1],
    foes(
      'S2 S7 D7 C11 D5',
      'C2 H8 D12 S12 H3 D9 D3 H4 C13 C9 H7 S3 H2 D2 H5 C6 D8 S9 H9 D10 C12 H11 S6 S10 C7 H13 D4 S8 D6 S5 H12 D11 C3 H6 D1 S11',
    ),
  )
  return { ...state, turn: 0 }
}

function nemesis(): DuelsState {
  const state = duels.create(1, 2, { rival: 'nemesis', start: 0 })
  Object.assign(state.players[0], stacked('S9 C9 D2 H7 C12', 'D8 S8 C3'), { hero: 'warden' })
  Object.assign(state.players[1], foes('C5 C9 D4 S12 H11', ''), { hero: 'blade' })
  return { ...state, turn: 0, step: 'act', actions: 2 }
}

export const lesson = () =>
  teach<DuelsState, DuelsAction>('duels', [
    {
      title: t('Your hero', 'Dein Held'),
      kit: {
        groups: [
          { name: t('Your deck', 'Dein Deck'), cards: DECK },
          { name: t('Mia’s deck', 'Mias Deck'), cards: rival(DECK) },
        ],
        steps: [
          {
            say: t(
              'Everyone has a whole deck of 52 cards here, without Jokers. Your deck is what you fight with, and it is also your life.',
              'Hier hat jeder ein ganzes Deck aus 52 Karten, ohne Joker. Mit deinem Deck kämpfst du, und es ist zugleich dein Leben.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Mia has the same one. Nobody ever takes a card from the other deck.',
              'Mia hat das gleiche. Niemand nimmt je eine Karte aus dem anderen Deck.',
            ),
            lit: [1],
          },
          {
            say: t(
              'Both are shuffled, and each of you draws five cards. For this lesson a few cards stay in the box, so it does not take too long.',
              'Beide werden gemischt, und jeder zieht fünf Karten. In dieser Lektion bleiben ein paar Karten in der Schachtel, damit es nicht zu lange dauert.',
            ),
          },
        ],
      },
      names,
      start: duel,
      steps: [
        {
          say: t(
            'First you choose a hero. Each one fights in another way. Take the Warden.',
            'Zuerst wählst du einen Helden. Jeder kämpft auf seine Art. Nimm den Wächter.',
          ),
          do: { type: 'pick', hero: 'warden' },
          look: ['[data-hero="warden"]'],
        },
        {
          say: t('Mia takes the Blade.', 'Mia nimmt die Klinge.'),
          auto: [{ type: 'pick', hero: 'blade' }],
        },
        {
          say: t(
            'This is you. The bar shows how many cards you can still lose. Tap it at any time to read what your hero can do.',
            'Das bist du. Der Balken zeigt, wie viele Karten du noch verlieren kannst. Tippe jederzeit darauf, um zu lesen, was dein Held kann.',
          ),
          look: [YOU()],
        },
        {
          say: t(
            'These are your four abilities. Each one needs cards that fit together: one suit, one number, cards in a row, or a full house.',
            'Das sind deine vier Fähigkeiten. Jede braucht Karten, die zusammenpassen: eine Farbe, eine Zahl, eine Reihe oder ein Full House.',
          ),
          look: [RAMPART, BASH, MARCH, BULWARK],
        },
        {
          say: t(
            'Whoever begins has one action. Bash wants cards of one number, and two of them hit for 6. Tap both 4s, then Bash, and use it now.',
            'Wer beginnt, hat eine Aktion. Hieb will Karten mit derselben Zahl, und zwei davon treffen für 6. Tippe beide 4en an, dann Hieb, und setz ihn jetzt ein.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('H4 C4'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'Six cards went from Mia’s deck to her wounds. Once somebody needs a card and has none left, the duel is lost.',
            'Sechs Karten gingen aus Mias Deck zu den Wunden. Wer eine Karte braucht und keine mehr hat, verliert das Duell.',
          ),
          look: [MIA()],
        },
      ],
    },
    {
      title: t('Being hit', 'Getroffen werden'),
      names,
      steps: [
        {
          say: t(
            'You drew back up to five cards. Now Mia has two actions, and the Blade strikes with two 7s.',
            'Du hast wieder auf fünf Karten aufgezogen. Jetzt hat Mia zwei Aktionen, und die Klinge schlägt mit zwei 7en zu.',
          ),
          auto: [{ type: 'add', slot: 1, cardIds: theirs('S7 D7'), fire: true }],
        },
        {
          say: t(
            'You may defend once against every hit. Each hero does it in another way. The Warden stops 1 damage with each card of one suit. Tap the 2 and the Queen.',
            'Gegen jeden Treffer darfst du dich einmal wehren. Der Wächter stoppt mit jeder Karte einer Farbe 1 Schaden, andere Helden anders. Tippe die 2 und die Dame an.',
          ),
          do: { type: 'defend', cardIds: ids('H2 H12') },
        },
        {
          say: t(
            'You stopped 2 of 5, so only 3 cards went to your wounds. But what you defend with is missing in your next turn, so think twice.',
            'Du hast 2 von 5 gestoppt, also gingen nur 3 Karten zu deinen Wunden. Aber was du zum Abwehren nimmst, fehlt dir im nächsten Zug. Überleg es dir gut.',
          ),
          look: [YOU()],
        },
        {
          say: t(
            'With the second action Mia puts a 2 at Cuts and waits. Cards may lie there and grow in number.',
            'Mit der zweiten Aktion legt Mia eine 2 an Schnitte und wartet. Karten dürfen dort liegen und mehr werden.',
          ),
          auto: [{ type: 'add', slot: 0, cardIds: theirs('S2'), fire: false }],
          look: [foe(t('Cuts', 'Schnitte'))],
        },
      ],
    },
    {
      title: t('Waiting for more', 'Abwarten'),
      names,
      steps: [
        {
          say: t(
            'You can do that too. Two 6s hit for 6, but three of them would hit for 11. Put yours at Bash and wait for more.',
            'Das kannst du auch. Zwei 6en treffen für 6, aber drei davon für 11. Leg deine an Hieb und warte auf mehr.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('S6 D6'), fire: false },
          look: [BASH],
        },
        {
          say: t(
            'Some abilities help while cards lie there. At Rampart every hit on you gets 1 weaker. Put the 9 there.',
            'Manche Fähigkeiten helfen, solange Karten dort liegen. Beim Wall wird jeder Treffer gegen dich um 1 schwächer. Leg die 9 dorthin.',
          ),
          do: { type: 'add', slot: 0, cardIds: ids('H9'), fire: false },
          look: [RAMPART],
        },
        {
          say: t(
            'Mia adds a 3 and a 4 to the 2. That makes three in a row.',
            'Mia legt eine 3 und eine 4 zur 2. Das sind drei in einer Reihe.',
          ),
          auto: [{ type: 'add', slot: 0, cardIds: theirs('D3 H4'), fire: true }],
        },
        {
          say: t(
            'Cuts hits for 6, and your Rampart takes one off. Your cards are good, so keep them and take the 5.',
            'Schnitte trifft für 6, und dein Wall nimmt eins weg. Deine Karten sind gut, also behalte sie und nimm die 5.',
          ),
          do: { type: 'defend', cardIds: [] },
        },
      ],
    },
    {
      title: t('Items', 'Gegenstände'),
      names,
      steps: [
        {
          say: t(
            'Now Mia throws a card of clubs at your Bash. One 6 is gone!',
            'Jetzt wirft Mia eine Kreuzkarte auf deinen Hieb. Eine 6 ist weg!',
          ),
          auto: [{ type: 'bomb', cardId: theirs('C11')[0]!, slot: 1, place: 0 }],
          look: [BASH],
        },
        {
          say: t(
            'Every card is also an item, and its suit says which. Clubs are bombs. They destroy a card at an ability, or a random one in the hand.',
            'Jede Karte ist auch ein Gegenstand, und ihre Farbe sagt, welcher. Kreuz sind Bomben. Sie zerstören eine angelegte Karte oder eine zufällige auf der Hand.',
          ),
        },
        {
          say: t(
            'Hearts are potions. They bring your top wound back, and yours is a 6! Tap the 7 of Hearts, then Potion, then Bash. Do not use it yet.',
            'Herz sind Tränke. Sie holen deine oberste Wunde zurück, und das ist eine 6! Tippe die Herz 7 an, dann Trank, dann Hieb. Setz ihn noch nicht ein.',
          ),
          do: { type: 'potion', cardId: ids('H7')[0]!, slot: 1, fire: false },
          look: [BASH],
        },
        {
          say: t(
            'One action is left. Add the third 6. A full ability is always used at once.',
            'Eine Aktion ist übrig. Leg die dritte 6 dazu. Eine volle Fähigkeit wirkt immer sofort.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('C6'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'Eleven damage. Waiting was worth it.',
            'Elf Schaden. Das Warten hat sich gelohnt.',
          ),
          look: [MIA()],
        },
      ],
    },
    {
      title: t('Levels', 'Stufen'),
      names,
      steps: [
        {
          say: t(
            'Mia pays with a 9 and a 5 and reaches level 1. Then a King goes to Smoke.',
            'Mia zahlt mit einer 9 und einer 5 und erreicht Stufe 1. Dann geht ein König an Rauch.',
          ),
          auto: [
            { type: 'level', cardIds: theirs('C9 D5') },
            { type: 'add', slot: 2, cardIds: theirs('C13'), fire: false },
          ],
        },
        {
          say: t(
            'Your first level costs 15. You could also save up for it over several actions. But your 5 and your 10 are enough at once. They leave the game for good.',
            'Deine erste Stufe kostet 15. Darauf könntest du über mehrere Aktionen sparen. Aber deine 5 und deine 10 reichen auf einmal. Sie sind für immer aus dem Spiel.',
          ),
          do: { type: 'level', cardIds: ids('H5 D10') },
        },
        {
          say: t(
            'Now defending always stops 1 more. Each hero has three levels, and what they give lasts for the whole duel.',
            'Jetzt stoppt Abwehren immer 1 mehr. Jeder Held hat drei Stufen, und was sie geben, gilt für das ganze Duell.',
          ),
          look: [YOU()],
        },
        {
          say: t(
            'Diamonds are crystals. Throw away what you do not need and draw up to five cards. Tap the Jack, then Crystal. Keep the rest and only draw.',
            'Karo sind Kristalle. Wirf ab, was du nicht brauchst, und zieh auf fünf Karten auf. Tippe den Buben an, dann Kristall. Behalte den Rest und zieh nur.',
          ),
          do: { type: 'crystal', cardId: ids('D11')[0]!, cardIds: [] },
        },
        {
          say: t(
            'Mia hits with two 7s again. Level 1 made her Knives sharper.',
            'Mia trifft wieder mit zwei 7en. Stufe 1 hat die Messer geschärft.',
          ),
          auto: [{ type: 'add', slot: 1, cardIds: theirs('H7 C7'), fire: true }],
        },
        {
          say: t(
            'Five would get through. Defend with the 3 of Diamonds alone. Thanks to your level it stops 2.',
            'Fünf kämen durch. Wehr dich nur mit der Karo 3. Dank deiner Stufe stoppt sie 2.',
          ),
          do: { type: 'defend', cardIds: ids('D3') },
        },
        {
          say: t('Mia puts a 10 at Cuts.', 'Mia legt eine 10 an Schnitte.'),
          auto: [{ type: 'add', slot: 0, cardIds: theirs('S10'), fire: false }],
        },
      ],
    },
    {
      title: t('The cloak', 'Der Umhang'),
      names,
      steps: [
        {
          say: t(
            'March needs three cards in a row. You have an 8 and a 9. Put them there first.',
            'Marsch braucht drei Karten in einer Reihe. Du hast eine 8 und eine 9. Leg sie zuerst dorthin.',
          ),
          do: { type: 'add', slot: 2, cardIds: ids('S8 S9'), fire: false },
          look: [MARCH],
        },
        {
          say: t(
            'Spades are cloaks. They hide another card, which then counts as whatever you need. Tap the 4, Cloak, the Queen and March, and use it now.',
            'Pik sind Umhänge. Sie verbergen eine andere Karte, die dann als alles zählt. Tippe die 4, Umhang, die Dame und Marsch an, und setz ihn jetzt ein.',
          ),
          do: { type: 'cloak', cardId: ids('S4')[0]!, wildId: ids('C12')[0]!, slot: 2, fire: true },
          look: [MARCH],
        },
        {
          say: t(
            'Mia can defend too. The Blade needs cards in a row for it, and each stops 2.',
            'Mia kann sich auch wehren. Die Klinge braucht dafür Karten in einer Reihe, und jede stoppt 2.',
          ),
          auto: [{ type: 'defend', cardIds: theirs('S3 D4') }],
        },
        {
          say: t(
            'Still three more wounds. Your hand is empty, so you draw five new cards.',
            'Trotzdem drei Wunden mehr. Deine Hand ist leer, also ziehst du fünf neue Karten.',
          ),
          look: [MIA()],
        },
      ],
    },
    {
      title: t('The last hit', 'Der letzte Treffer'),
      names,
      steps: [
        {
          say: t(
            'Mia collects cards for a big hit.',
            'Mia sammelt Karten für einen großen Treffer.',
          ),
          auto: [
            { type: 'add', slot: 1, cardIds: theirs('D6'), fire: false },
            { type: 'add', slot: 3, cardIds: theirs('H13'), fire: false },
          ],
        },
        {
          say: t(
            'But you are faster. Your 9 of Hearts still lies at Rampart, and it takes four of one suit. Add your three hearts.',
            'Aber du bist schneller. Deine Herz 9 liegt noch am Wall, und der nimmt vier von einer Farbe. Leg deine drei Herzen dazu.',
          ),
          do: { type: 'add', slot: 0, cardIds: ids('H3 H8 H13'), fire: true },
          look: [RAMPART],
        },
        {
          say: t(
            'Nine damage, and one of your wounds is healed. Mia’s deck ran out on the way, so the cards she has used became a new one. Wounds do not come back.',
            'Neun Schaden, und eine deiner Wunden ist geheilt. Mias Deck wurde dabei leer, also wurden die benutzten Karten ein neues. Wunden kommen nicht zurück.',
          ),
          look: [MIA()],
        },
        {
          say: t(
            'Five cards are left there. Finish it with your two 5s at Bash.',
            'Fünf Karten sind dort übrig. Beende es mit deinen zwei 5en am Hieb.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('D5 C5'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'Mia needs a sixth card and has none. You win the duel! With no good move you could also have ended your turn early.',
            'Mia braucht eine sechste Karte und hat keine. Du gewinnst das Duell! Hast du mal keinen guten Zug, kannst du auch früher aufhören.',
          ),
        },
      ],
    },
    {
      title: t('The Nemesis', 'Die Nemesis'),
      names: ['You', 'Mia'],
      scene: t(
        'You can also play alone, against a Nemesis. That is the dark side of another hero.',
        'Du kannst auch allein spielen, gegen eine Nemesis. Das ist die dunkle Seite eines anderen Helden.',
      ),
      start: nemesis,
      steps: [
        {
          say: t(
            'The Nemesis has one ability for every suit. It thinks about nothing and always follows the same rules.',
            'Die Nemesis hat für jede Farbe eine Fähigkeit. Sie denkt über nichts nach und folgt immer denselben Regeln.',
          ),
          look: [
            foe(t('Needles', 'Nadeln')),
            foe(t('Glint', 'Funkeln')),
            foe(t('Feint', 'Finte')),
            foe(t('Dusk', 'Nacht')),
          ],
        },
        {
          say: t(
            'You always begin, with two actions. Put your two 9s at Bash and use them now.',
            'Du beginnst immer, mit zwei Aktionen. Leg deine zwei 9en an Hieb und setz ihn jetzt ein.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('S9 C9'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'It showed its hand and defended with a diamond. It always takes the lowest cards that fit, and never more than it needs.',
            'Sie hat ihre Hand gezeigt und sich mit einem Karo gewehrt. Sie nimmt immer die kleinsten Karten, die passen, und nie mehr als nötig.',
          ),
          look: [MIA()],
        },
        {
          say: t(
            'Put the 7 at Rampart, then it is the turn of the Nemesis.',
            'Leg die 7 an den Wall, dann ist die Nemesis dran.',
          ),
          do: { type: 'add', slot: 0, cardIds: ids('H7'), fire: false },
          look: [RAMPART],
        },
        {
          say: t(
            'It lays its whole hand down, each card at its suit. Court cards raise its level instead. Two are enough for the first one.',
            'Sie legt ihre ganze Hand aus, jede Karte zu ihrer Farbe. Bildkarten heben stattdessen ihre Stufe. Für die erste reichen zwei.',
          ),
          auto: [{ type: 'onward' }],
          look: [foe(t('Needles', 'Nadeln'))],
        },
        {
          say: t(
            'Then its abilities work from left to right, if the number of cards is right.',
            'Dann wirken ihre Fähigkeiten von links nach rechts, wenn die Anzahl der Karten stimmt.',
          ),
          auto: [{ type: 'onward' }],
        },
        {
          say: t(
            'Two clubs hit for 4, and your Rampart takes one off. This time defend with the 2 of Diamonds.',
            'Zwei Kreuz treffen für 4, und dein Wall nimmt eins weg. Wehr dich diesmal mit der Karo 2.',
          ),
          do: { type: 'defend', cardIds: ids('D2') },
        },
        {
          say: t(
            'Now you know everything. A stronger Nemesis begins with a level or two. Or play against a friend, or against a computer that thinks like one.',
            'Jetzt weißt du alles. Eine stärkere Nemesis beginnt mit ein oder zwei Stufen. Oder spiel gegen Freunde, oder gegen einen Computer, der wie einer denkt.',
          ),
        },
      ],
    },
  ])
