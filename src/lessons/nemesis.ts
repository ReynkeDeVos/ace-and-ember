import { cardsOf, range } from '#/games/cards'
import { duels, type DuelsAction, type DuelsState } from '#/games/duels'
import { spoken, t } from '#/lib/language'

import { deal, ids, without } from './cards'
import { rival } from './duels'
import { teach } from './lesson'

const DECK = cardsOf(range(1, 13))
/** A short duel: she has fewer cards to lose than you. */
const [MINE, HERS] = [40, 28]
const stacked = (size: number, hand: string, next: string) => {
  const [held, first] = [deal(hand), deal(next)]
  return {
    hand: held,
    deck: [...first, ...without(DECK, held, first)].slice(0, size - held.length),
  }
}

const BASH = '[data-spot="1"]'
const RAMPART = '[data-spot="0"]'
const at = (ability: string) => `[aria-label^="Nemesis: ${ability}"]`
const NEEDLES = spoken(() => at(t('Needles', 'Nadeln')))
const GLINT = spoken(() => at(t('Glint', 'Funkeln')))
const FEINT = spoken(() => at(t('Feint', 'Finte')))
const DUSK = spoken(() => at(t('Dusk', 'Nacht')))
const HER = spoken(() =>
  t(
    'button[aria-label^="Nemesis:"][aria-label$="Show abilities"]',
    'button[aria-label^="Nemesis:"][aria-label$="Fähigkeiten zeigen"]',
  ),
)
const ONWARD: DuelsAction = { type: 'onward' }

function duel(): DuelsState {
  const state = duels.create(1, 2, { rival: 'nemesis', start: 0 })
  Object.assign(
    state.players[0],
    stacked(MINE, 'H6 S6 D4 D9 C8', 'S5 H5 D12 C3 H2 S10 H7 S7 D7 C2 D3 S12 H9 C10 S2'),
  )
  const hers = stacked(
    HERS,
    'D3 D10 C7 S9 H12',
    'C2 H3 S5 D7 D12 C9 H2 S7 C13 C6 S4 H5 H8 D6 C4 H9 S2 D2 S13 D5 C11 H7 S3',
  )
  Object.assign(state.players[1], { hand: rival(hers.hand), deck: rival(hers.deck) })
  // With these dice Feint leaves the three 7s alone.
  return { ...state, rng: 7919 }
}

/** How the automaton of the solo rules plays. Whoever opens it knows the duel already. */
export const lesson = () =>
  teach<DuelsState, DuelsAction>('duels', [
    {
      title: t('An automaton', 'Ein Automat'),
      topic: 'nemesis',
      names: ['You', 'Nemesis'],
      kit: {
        groups: [
          { name: t('Your deck', 'Dein Deck'), cards: DECK },
          { name: t('The Nemesis’ deck', 'Das Deck der Nemesis'), cards: rival(DECK) },
        ],
        steps: [
          {
            say: t(
              'The Nemesis is an automaton. Nobody decides for it, not even the computer. Fixed steps from the rulebook say what it does with its cards.',
              'Die Nemesis ist ein Automat. Niemand entscheidet für sie, auch nicht der Computer. Feste Schritte aus der Spielregel sagen, was sie mit ihren Karten macht.',
            ),
            lit: [1],
          },
          {
            say: t(
              'So you can work out what it will do. This lesson shows you how. If you don’t know 52 Duels yet, take the lesson about the base game first.',
              'Darum kannst du ausrechnen, was sie tun wird. Wie das geht, zeigt diese Lektion. Kennst du 52 Duels noch nicht, mach zuerst die Lektion zum Basisspiel.',
            ),
          },
          {
            say: t(
              'Both decks are shuffled and you each get five cards. In this short duel you play with 40 cards and the Nemesis with 28.',
              'Beide Decks werden gemischt, und jede Seite bekommt fünf Karten. In diesem kurzen Duell spielst du mit 40 Karten und die Nemesis mit 28.',
            ),
          },
        ],
      },
      start: duel,
      steps: [
        {
          say: t(
            'First choose your own hero. Take the Warden.',
            'Wähle zuerst deine eigene Figur. Nimm den Wächter.',
          ),
          do: { type: 'pick', hero: 'warden' },
          look: ['[data-hero="warden"]'],
        },
        {
          say: t(
            'You also choose who you fight. Every hero has a dark side with abilities of its own. Take the Blade.',
            'Du suchst dir auch aus, gegen wen du kämpfst. Jede Figur hat eine dunkle Seite mit eigenen Fähigkeiten. Nimm die Klinge.',
          ),
          do: { type: 'pick', hero: 'blade' },
          look: ['[data-hero="blade"]'],
        },
        {
          say: t(
            'The Nemesis needs no pairs and no runs. Each of its abilities belongs to one suit. Only the number of cards counts there.',
            'Die Nemesis braucht keine Paare und keine Folgen. Jede ihrer Fähigkeiten gehört zu einer Farbe. Dort zählt nur, wie viele Karten liegen.',
          ),
          look: [NEEDLES(), GLINT(), FEINT(), DUSK()],
        },
        {
          say: t(
            'Tap its portrait at any time to see how many cards each ability needs and what it does.',
            'Tippe jederzeit auf ihr Bild. Dort steht, wie viele Karten jede Fähigkeit braucht und was sie bewirkt.',
          ),
          look: [HER()],
        },
      ],
    },
    {
      title: t('How it defends', 'So wehrt sie sich'),
      topic: 'nemesis',
      names: ['You', 'Nemesis'],
      steps: [
        {
          say: t(
            'Against the Nemesis you always begin, and with two actions. Put both 6s at Bash and use it for 6 damage.',
            'Gegen die Nemesis beginnst immer du, und zwar mit zwei Aktionen. Leg beide Sechsen an Hieb und setz ihn für 6 Schaden ein.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('H6 S6'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'Now it had to show its hand. This Nemesis defends with diamonds, and each one stops 1. It used both, so 6 − 2 = 4 wounds are left.',
            'Jetzt musste sie ihre Hand zeigen. Diese Nemesis wehrt sich mit Karo, jede Karte stoppt 1. Sie hat beide genutzt, also bleiben 6 − 2 = 4 Wunden.',
          ),
          look: [HER()],
        },
        {
          say: t(
            'It always defends when it can. It starts with the lowest card that fits and stops as soon as the hit is blocked.',
            'Sie wehrt sich immer, wenn sie kann. Dabei beginnt sie mit der niedrigsten passenden Karte und hört auf, sobald der Treffer abgewehrt ist.',
          ),
        },
        {
          say: t(
            'Its hand stays open until its turn ends. You see no diamond there, so the next hit lands in full. Use your two diamonds at Rampart.',
            'Ihre Hand bleibt offen, bis ihr Zug vorbei ist. Du siehst dort kein Karo mehr, also trifft der nächste Angriff voll. Setz deine zwei Karos am Wall ein.',
          ),
          do: { type: 'add', slot: 0, cardIds: ids('D4 D9'), fire: true },
          look: [RAMPART],
        },
      ],
    },
    {
      title: t('Its turn', 'Ihr Zug'),
      topic: 'nemesis',
      names: ['You', 'Nemesis'],
      steps: [
        {
          say: t(
            'Now it is its turn. First it laid down its whole hand. Every number card went to the ability of its suit, every court card to its level.',
            'Jetzt ist sie dran. Zuerst hat sie ihre ganze Hand ausgelegt: jede Zahlenkarte an die Fähigkeit ihrer Farbe, jede Bildkarte zu ihrer Stufe.',
          ),
          auto: [ONWARD],
          look: [HER()],
        },
        {
          say: t(
            'The club lies at Needles, the spade at Dusk. The Queen counts for its level. It needs two court cards for the first one.',
            'Das Kreuz liegt an Nadeln, das Pik an Nacht. Die Dame zählt für ihre Stufe. Für die erste braucht sie zwei Bildkarten.',
          ),
          look: [NEEDLES(), DUSK()],
        },
        {
          say: t(
            'Now it goes through its abilities once, from left to right. Each one works if enough cards lie there. Needles attacks you now, because one is enough.',
            'Jetzt geht sie ihre Fähigkeiten einmal von links nach rechts durch. Jede wirkt, wenn dort genug Karten liegen. Nadeln greift dich jetzt an, denn dort reicht eine.',
          ),
          auto: [ONWARD],
          look: [NEEDLES()],
        },
        {
          say: t(
            'You defend as always. But 2 damage is little, and you will need your cards. Take the hit.',
            'Du wehrst dich wie immer. 2 Schaden sind aber wenig, und deine Karten brauchst du noch. Steck den Treffer ein.',
          ),
          do: { type: 'defend', cardIds: [] },
        },
        {
          say: t(
            'Dusk needs two cards, so its spade stays there and waits. At the end of its turn the Nemesis draws five new cards, face down.',
            'Nacht braucht zwei Karten, also bleibt das Pik dort liegen und wartet. Am Ende ihres Zugs zieht die Nemesis fünf neue Karten, verdeckt.',
          ),
          look: [DUSK()],
        },
      ],
    },
    {
      title: t('Think ahead', 'Vorausdenken'),
      topic: 'nemesis',
      names: ['You', 'Nemesis'],
      steps: [
        {
          say: t(
            'One more spade and Dusk hits for 6. So take the waiting card away. Use your 8 of Clubs as a bomb on Dusk.',
            'Noch ein Pik, und Nacht trifft für 6. Nimm ihr die wartende Karte weg: Nutze deine Kreuz-8 als Bombe auf Nacht.',
          ),
          do: { type: 'bomb', cardId: ids('C8')[0]!, slot: 3, place: 0 },
          look: [DUSK()],
        },
        {
          say: t('Now use both 5s at Bash.', 'Setz jetzt beide Fünfen an Hieb ein.'),
          do: { type: 'add', slot: 1, cardIds: ids('S5 H5'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'It shows its new hand, and there is no diamond in it. So all 6 damage becomes wounds. Now you also know what will come next.',
            'Sie zeigt ihre neue Hand, und darin ist kein Karo. Also werden alle 6 Schaden zu Wunden. Jetzt weißt du auch, was als Nächstes kommt.',
          ),
          look: [HER()],
        },
        {
          say: t(
            'It laid down its hand. The King is its second court card, so it reached level 1. A club sets off Needles, and two hearts set off Feint.',
            'Sie hat ihre Hand ausgelegt. Der König ist ihre zweite Bildkarte, also hat sie Stufe 1 erreicht. Kreuz löst Nadeln aus und zwei Herzen lösen Finte aus.',
          ),
          auto: [ONWARD],
          look: [HER()],
        },
        {
          say: t(
            'Without your bomb, two spades would lie at Dusk now. From left to right, Needles comes first and attacks you now.',
            'Ohne deine Bombe lägen jetzt zwei Pik an Nacht. Von links nach rechts ist zuerst Nadeln dran und greift dich jetzt an.',
          ),
          auto: [ONWARD],
          look: [NEEDLES(), DUSK()],
        },
        {
          say: t(
            'Keep your three 7s together. Take the 2 damage.',
            'Halte deine drei Siebenen zusammen. Steck die 2 Schaden ein.',
          ),
          do: { type: 'defend', cardIds: [] },
        },
        {
          say: t(
            'Then came Feint. It knocked a random card out of your hand and now hits for 3.',
            'Danach kam Finte. Sie hat dir eine zufällige Karte aus der Hand geschlagen und trifft jetzt für 3.',
          ),
          auto: [ONWARD],
          look: [FEINT()],
        },
        {
          say: t(
            'Stop 1 of it with the card that is not a 7.',
            'Wehre 1 davon mit der Karte ab, die keine Sieben ist.',
          ),
          do: { type: 'defend', cardIds: ids('C3') },
        },
      ],
    },
    {
      title: t('Levels and the end', 'Stufen und Schluss'),
      topic: 'nemesis',
      names: ['You', 'Nemesis'],
      steps: [
        {
          say: t(
            'Level 1 costs two court cards, level 2 and level 3 cost three more each. Every level makes this Nemesis stronger. Its sheet tells you how.',
            'Stufe 1 kostet zwei Bildkarten, Stufe 2 und 3 kosten je drei weitere. Jede Stufe macht sie stärker. Wie, steht auf ihrem Blatt.',
          ),
          look: [HER()],
        },
        {
          say: t(
            'With level 3 reached, court cards go to the ability of their suit like all others.',
            'Hat sie Stufe 3 erreicht, kommen auch Bildkarten an die Fähigkeit ihrer Farbe, wie alle anderen.',
          ),
        },
        {
          say: t(
            'It has 6 life left. Even with two diamonds it could not stop 11 damage. Use all three 7s at Bash.',
            'Sie hat noch 6 Leben. Selbst mit ein paar Karos kann sie 11 Schaden nicht aufhalten. Setz alle drei Siebenen an Hieb ein.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('H7 S7 D7'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'The Nemesis needs a card and has none left. You win!',
            'Die Nemesis braucht eine Karte und hat keine mehr. Du gewinnst!',
          ),
        },
        {
          say: t(
            'Too easy? Under Variants you can let it start with two, five or eight court cards, so on level 1, 2 or 3.',
            'Zu leicht? Unter „Varianten“ lässt du sie mit zwei, fünf oder acht Bildkarten starten, also auf Stufe 1, 2 oder 3.',
          ),
        },
      ],
    },
  ])
