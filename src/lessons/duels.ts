import { cardsOf, range, type Card } from '#/games/cards'
import { duels, PLAIN_DUEL, type DuelsAction, type DuelsState } from '#/games/duels'
import { spoken, t } from '#/lib/language'

import { deal, ids, without } from './cards'
import { teach } from './lesson'

const DECK = cardsOf(range(1, 13))
/** The second deck lies on the same table, so its cards have names of their own. */
export const rival = (cards: readonly Card[]) =>
  cards.map((card) => ({ ...card, id: `rival-${card.id}` }))
const theirs = (line: string) => ids(line).map((id) => `rival-${id}`)

/** A hand and the cards that come after it. The lesson plays with a few cards less. */
const stacked = (hand: string, next: string) => {
  const [held, first] = [deal(hand), deal(next)]
  return { hand: held, deck: [...first, ...without(DECK, held, first)].slice(0, 40) }
}
const foes = (hand: string, next: string) => {
  const { hand: held, deck } = stacked(hand, next)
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
              'You and your opponent Mia each have a 52-card deck without Jokers. When you take damage, cards move from your deck to your wounds.',
              'Du und deine Gegnerin Mia habt je ein eigenes Deck aus 52 Karten ohne Joker. Wenn du Schaden nimmst, wandern Karten aus deinem Deck zu deinen Wunden.',
            ),
            lit: [0],
          },
          {
            say: t(
              'Mia uses her own cards too. Win by making her need a card when both her deck and her discard pile are empty.',
              'Auch Mia spielt nur mit ihren eigenen Karten. Du gewinnst, sobald sie eine Karte braucht und ihr Deck und ihr Ablagestapel beide leer sind.',
            ),
            lit: [1],
          },
          {
            say: t(
              'Both decks are shuffled. Each of you draws five. For this shorter duel we set aside seven cards each, leaving 40 face down to draw from.',
              'Beide Decks werden gemischt. Ihr zieht je fünf Karten. Für dieses kurze Duell legen wir außerdem je sieben beiseite, also bleiben jeweils 40 zum Nachziehen.',
            ),
          },
        ],
      },
      start: duel,
      steps: [
        {
          say: t(
            'Chance decides who picks first and starts the fight. This time it’s you. Choose the Warden.',
            'Der Zufall entscheidet, wer zuerst einen Helden wählt und den Kampf beginnt. Diesmal bist du es. Wähle den Wächter.',
          ),
          do: { type: 'pick', hero: 'warden' },
          look: ['[data-hero="warden"]'],
        },
        {
          say: t(
            'Mia had to pick a different hero and took the Blade. The Blade attacks and defends in other ways than your Warden.',
            'Mia musste einen anderen Helden wählen und hat die Klinge genommen. Sie greift anders an und wehrt sich anders als dein Wächter.',
          ),
          auto: [{ type: 'pick', hero: 'blade' }],
        },
        {
          say: t(
            'The heart counts deck plus discards, so you have 40 life. The drop counts wounds and the hand shows how many cards you hold. Tap your portrait to read your abilities.',
            'Das Herz zählt Deck und Ablage zusammen, also 40 Leben. Der Tropfen zählt Wunden, die Hand deine Handkarten. Ein Tipp auf dein Bild zeigt deine Fähigkeiten.',
          ),
          look: [YOU()],
        },
        {
          say: t(
            'Each ability needs a different combination. The number beside the swords shows the damage. The number to its left tells you how many cards it takes.',
            'Jede deiner vier Fähigkeiten braucht eine andere Kombination. Die Zahl bei den Schwertern zeigt den Schaden. Die Zahl links davon sagt dir, wie viele Karten du brauchst.',
          ),
          look: [RAMPART, BASH, MARCH, BULWARK],
        },
        {
          say: t(
            'Bulwark needs a full house. That means three cards of one number and two of another, like three 6s and two 4s.',
            'Für das Bollwerk brauchst du ein Full House. Das sind drei Karten einer Zahl und zwei einer anderen, zum Beispiel drei Sechsen und zwei Vieren.',
          ),
          look: [BULWARK],
        },
        {
          say: t(
            'A turn normally gives you two actions. You go first, so you only get one this turn. Adding cards and using the ability right away costs one action in total.',
            'Normalerweise hast du zwei Aktionen. Weil du anfängst, hast du im ersten Zug nur eine. Karten anzulegen und die Fähigkeit sofort einzusetzen kostet zusammen eine Aktion.',
          ),
        },
        {
          say: t(
            'Bash needs matching numbers. Any two deal 6 damage, whatever their value. Tap both 4s, then Bash and Use it now.',
            'Für Hieb brauchst du gleiche Zahlen. Zwei gleiche bringen immer 6 Schaden, egal wie hoch sie sind. Tippe auf beide Vieren, auf Hieb und auf „Jetzt einsetzen“.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('H4 C4'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'Mia could have blocked the hit with cards from her hand, but she didn’t. The Blade needs consecutive numbers for that.',
            'Mia hätte den Treffer mit Handkarten abwehren dürfen, hat es aber nicht getan. Die Klinge braucht dafür aufeinanderfolgende Zahlen.',
          ),
          auto: [{ type: 'defend', cardIds: [] }],
        },
        {
          say: t(
            'Since nothing was blocked, 6 cards became wounds. That leaves Mia 40 − 6 = 34 life.',
            'Ohne Abwehr wurden 6 Karten zu Wunden. Mia bleiben 40 − 6 = 34 Leben.',
          ),
          look: [MIA()],
        },
      ],
    },
    {
      title: t('Being hit', 'Getroffen werden'),
      steps: [
        {
          say: t(
            'Used cards go to your discard pile. At the end of your turn you draw back up to five. You discarded two 4s and drew two, so you still have 40 life.',
            'Benutzte Karten kommen auf die Ablage. Am Zugende ziehst du auf fünf nach. Weil du zwei Vieren abgelegt und zwei Karten gezogen hast, bleiben dir 40 Leben.',
          ),
        },
        {
          say: t(
            'Mia used two 7s at Knives for her first action. Two matching numbers deal 5 damage there, and now they’re coming at you.',
            'Mia hat mit ihrer ersten Aktion zwei Siebenen an Messer eingesetzt. Zwei gleiche Zahlen machen dort 5 Schaden. Der Treffer kommt jetzt auf dich zu.',
          ),
          auto: [{ type: 'add', slot: 1, cardIds: theirs('S7 D7'), fire: true }],
        },
        {
          say: t(
            'You can defend once per hit. The Warden blocks 1 per card, all of one suit. Choose the 2 and Queen of Hearts to block 2.',
            'Pro Treffer darfst du dich einmal wehren. Der Wächter stoppt 1 Schaden pro Karte, alle müssen dieselbe Farbe haben. Wähle Herz-2 und Herz-Dame für 2 Abwehr.',
          ),
          do: { type: 'defend', cardIds: ids('H2 H12') },
        },
        {
          say: t(
            '5 − 2 leaves 3 wounds. Your two hearts went to your discard pile, so your life is 40 + 2 − 3 = 39. You won’t draw replacements until your turn ends.',
            '5 − 2 macht 3 Wunden. Die beiden Herzen kommen auf die Ablage, also hast du 40 + 2 − 3 = 39 Leben. Erst am Ende deines Zugs ziehst du nach.',
          ),
          look: [YOU()],
        },
        {
          say: t(
            'Defending didn’t cost you an action. Mia put a 2 at Cuts with her second action. One card can’t strike yet, so it stays there.',
            'Abwehren kostet dich keine Aktion. Mia hat mit ihrer zweiten Aktion eine 2 an Schnitte gelegt. Eine Karte allein reicht noch nicht, also bleibt sie liegen.',
          ),
          auto: [{ type: 'add', slot: 0, cardIds: theirs('S2'), fire: false }],
          look: [foe(t('Cuts', 'Schnitte'))],
        },
      ],
    },
    {
      title: t('Waiting for more', 'Abwarten'),
      steps: [
        {
          say: t(
            'Mia drew back to five, but you start with the three cards you kept. Put both 6s at Bash and wait. A third 6 would raise the damage from 6 to 11.',
            'Mia hat auf fünf nachgezogen, du beginnst mit deinen drei übrigen Karten. Leg beide Sechsen an Hieb und warte. Eine dritte 6 erhöht den Schaden von 6 auf 11.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('S6 D6'), fire: false },
          look: [BASH],
        },
        {
          say: t(
            'Spend your second action on Rampart. While any card waits there it blocks 1 damage from every hit. Put the 9 there.',
            'Nutze die zweite Aktion für den Wall. Solange dort eine Karte liegt, fängt er bei jedem Treffer 1 Schaden ab. Leg die 9 an.',
          ),
          do: { type: 'add', slot: 0, cardIds: ids('H9'), fire: false },
          look: [RAMPART],
        },
        {
          say: t(
            'Your three cards are waiting at abilities, outside your deck and discard pile. You drew five new cards, so your life dropped from 39 to 34.',
            'Deine drei Karten liegen an Fähigkeiten und zählen deshalb nicht zur Ablage. Du hast fünf Karten nachgezogen. Damit sinkt dein Leben von 39 auf 34.',
          ),
        },
        {
          say: t(
            'Mia extended her 2 into a run of 2, 3, 4. With three consecutive cards, Cuts deals 6 damage, and she drew one extra card.',
            'Mia hat die 2 zur Folge 2, 3, 4 ergänzt. Mit drei aufeinanderfolgenden Karten machen Schnitte 6 Schaden und Mia hat sofort eine Karte gezogen.',
          ),
          auto: [{ type: 'add', slot: 0, cardIds: theirs('D3 H4'), fire: true }],
        },
        {
          say: t(
            'Rampart already blocked 1 of the 6. Keep your cards this time and take the other 5 as wounds.',
            'Der Wall hat schon 1 von 6 Schaden abgefangen. Behalte diesmal deine Karten und steck die übrigen 5 als Wunden ein.',
          ),
          do: { type: 'defend', cardIds: [] },
        },
      ],
    },
    {
      title: t('Items', 'Gegenstände'),
      steps: [
        {
          say: t(
            'You now have 3 + 5 = 8 wounds. Mia used a club as a bomb against Bash. One of your two saved 6s is now in your discard pile.',
            'Jetzt hast du 3 + 5 = 8 Wunden. Mia hat eine Kreuzkarte als Bombe auf Hieb geworfen. Eine deiner beiden Sechsen liegt nun auf der Ablage.',
          ),
          auto: [{ type: 'bomb', cardId: theirs('C11')[0]!, slot: 1, place: 0 }],
          look: [BASH],
        },
        {
          say: t(
            'That 6 counts toward life again. Each suit can be used as an item for one action. A bomb can also hit a random hand card, but it can’t split a run.',
            'Die abgelegte 6 zählt wieder zum Leben. Jede Farbe kannst du für eine Aktion als Gegenstand nutzen. Bomben treffen auch zufällige Handkarten, dürfen aber keine Folge teilen.',
          ),
        },
        {
          say: t(
            'A heart is a potion. It returns your top wound to your hand or an ability. Tap the 7 of Hearts, Potion, Bash and Wait for more.',
            'Herz ist ein Trank. Er holt deine oberste Wunde auf die Hand oder an eine Fähigkeit. Tippe auf Herz-7, Trank, Hieb und „Auf mehr warten“.',
          ),
          do: { type: 'potion', cardId: ids('H7')[0]!, slot: 1, fire: false },
          look: [BASH],
        },
        {
          say: t(
            'The potion brought back a 6, leaving 7 wounds. Add the 6 of Clubs to the two 6s at Bash. Three cards fill Bash, so it fires immediately.',
            'Der Trank hat eine 6 zurückgeholt, also bleiben 7 Wunden. Leg die Kreuz-6 zu den beiden Sechsen an Hieb. Damit ist Hieb voll und wird sofort eingesetzt.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('C6'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'Three equal cards deal 11 damage. Mia blocked nothing again.',
            'Drei gleiche Karten machen 11 Schaden. Mia hat wieder nichts abgewehrt.',
          ),
          auto: [{ type: 'defend', cardIds: [] }],
        },
        {
          say: t(
            'Mia took the whole hit, so she now has 6 + 11 = 17 wounds. Your three 6s went to your discard pile.',
            'Mia hat den ganzen Treffer eingesteckt und hat jetzt 6 + 11 = 17 Wunden. Deine drei Sechsen sind auf der Ablage.',
          ),
          look: [MIA()],
        },
      ],
    },
    {
      title: t('Levels', 'Stufen'),
      steps: [
        {
          say: t(
            [
              'Mia paid a 9 and a 5 for level 1. The Blade needs 14.',
              'With her second action she put a King at Smoke.',
            ],
            [
              'Mia hat mit 9 und 5 Stufe 1 bezahlt. Die Klinge braucht dafür 14.',
              'Mit der zweiten Aktion hat sie einen König an Rauch gelegt.',
            ],
          ),
          auto: [
            { type: 'level', cardIds: theirs('C9 D5') },
            { type: 'add', slot: 2, cardIds: theirs('C13'), fire: false },
          ],
        },
        {
          say: t(
            'Your Warden needs 15 for level 1. You can save over several actions or pay in one go. Select the 5 and 10 and reach level 1.',
            'Dein Wächter braucht 15 für Stufe 1. Du kannst über mehrere Aktionen sparen oder auf einmal zahlen. Wähle die 5 und die 10 und erreiche Stufe 1.',
          ),
          do: { type: 'level', cardIds: ids('H5 D10') },
        },
        {
          say: t(
            'Cards spent on levels leave the game. Each hero has three levels with lasting benefits. Yours adds 1 whenever you defend with cards.',
            'Karten für eine Stufe verlassen das Spiel. Jeder Held hat drei Stufen mit dauerhaften Vorteilen. Deine gibt dir 1 mehr Abwehr, wenn du dich mit Karten wehrst.',
          ),
          look: [YOU()],
        },
        {
          say: t(
            'A diamond is a crystal. Discard any number of other cards and draw back to five. Tap the Jack of Diamonds, Crystal and Only draw to keep the 8 and 9.',
            'Karo ist ein Kristall. Wirf beliebig viele weitere Karten ab und zieh auf fünf nach. Tippe auf Karo-Bube, Kristall und „Nur ziehen“, um die 8 und 9 zu behalten.',
          ),
          do: { type: 'crystal', cardId: ids('D11')[0]!, cardIds: [] },
        },
        {
          say: t(
            'You kept two cards and drew three. Mia used another pair at Knives. Her level adds 1 to the usual 5, so this hit deals 6.',
            'Du hast zwei Karten behalten und drei gezogen. Mia hat wieder zwei gleiche Karten an Messer eingesetzt. Ihre Stufe erhöht den Schaden von 5 auf 6.',
          ),
          auto: [{ type: 'add', slot: 1, cardIds: theirs('H7 C7'), fire: true }],
        },
        {
          say: t(
            'Rampart reduced 6 to 5. Defend with the 3 of Diamonds. It blocks 1 plus 1 for your level, leaving 3 wounds from this hit.',
            'Der Wall hat aus 6 Schaden 5 gemacht. Wehre mit der Karo-3 ab. Sie stoppt 1 plus 1 für deine Stufe, also bleiben 3 neue Wunden.',
          ),
          do: { type: 'defend', cardIds: ids('D3') },
        },
        {
          say: t(
            'That brings your wounds to 10. Mia used her last action to start another run at Cuts with a 10. Alone it can’t hurt you.',
            'Jetzt hast du 10 Wunden. Mia hat mit ihrer letzten Aktion eine 10 an Schnitte gelegt und so eine neue Folge begonnen. Allein schadet sie dir noch nicht.',
          ),
          auto: [{ type: 'add', slot: 0, cardIds: theirs('S10'), fire: false }],
        },
      ],
    },
    {
      title: t('The cloak', 'Der Umhang'),
      steps: [
        {
          say: t(
            'March needs at least three consecutive numbers. An ace can go next to a 2 or King. Start your run by putting the 8 and 9 at March.',
            'Für Marsch brauchst du mindestens drei aufeinanderfolgende Zahlen. Ein Ass passt neben die 2 oder den König. Leg die 8 und die 9 an Marsch.',
          ),
          do: { type: 'add', slot: 2, cardIds: ids('S8 S9'), fire: false },
          look: [MARCH],
        },
        {
          say: t(
            'A spade is a cloak. It hides a card so it can fill any gap, like a 10 after your 9. Tap the 4, Cloak, the Queen, March and Use it now.',
            'Pik ist ein Umhang. Er verdeckt eine Karte, die dann etwa als 10 auf deine 9 folgen kann. Tippe auf die 4, Umhang, Dame, Marsch und „Jetzt einsetzen“.',
          ),
          do: { type: 'cloak', cardId: ids('S4')[0]!, wildId: ids('C12')[0]!, slot: 2, fire: true },
          look: [MARCH],
        },
        {
          say: t(
            'Three cards at March deal 7. Mia defended with a 3 and a 4. Her Blade blocks 2 for each card in the run.',
            'Drei Karten an Marsch machen 7 Schaden. Mia hat mit 3 und 4 abgewehrt. Ihre Klinge stoppt 2 Schaden pro Karte in der Folge.',
          ),
          auto: [{ type: 'defend', cardIds: theirs('S3 D4') }],
        },
        {
          say: t(
            'Mia blocked 4, leaving 7 − 4 = 3 new wounds. Your last action is now over. Your empty hand refills with five cards.',
            'Mia hat 4 abgewehrt, also bleiben 7 − 4 = 3 neue Wunden. Damit endet deine letzte Aktion. Weil deine Hand leer war, hast du fünf Karten nachgezogen.',
          ),
          look: [MIA()],
        },
      ],
    },
    {
      title: t('The last hit', 'Der letzte Treffer'),
      steps: [
        {
          say: t(
            [
              'Mia put a 6 at Knives.',
              'Then a King went to Dance. Neither can strike yet. She drew four cards, two for her defence and two for these.',
            ],
            [
              'Mia hat eine 6 an Messer gelegt.',
              'Dann kam ein König an Tanz. Für einen Angriff fehlen noch Karten. Mia hat vier nachgezogen, zwei für die Abwehr und zwei für diese.',
            ],
          ),
          auto: [
            { type: 'add', slot: 1, cardIds: theirs('D6'), fire: false },
            { type: 'add', slot: 3, cardIds: theirs('H13'), fire: false },
          ],
        },
        {
          say: t(
            'Your 9 of Hearts is still at Rampart. Four cards of one suit deal 9 damage and heal a wound. Add your three hearts.',
            'Deine Herz-9 liegt noch am Wall. Vier Karten derselben Farbe machen 9 Schaden und heilen eine Wunde. Leg deine drei Herzen dazu.',
          ),
          do: { type: 'add', slot: 0, cardIds: ids('H3 H8 H13'), fire: true },
          look: [RAMPART],
        },
        {
          say: t(
            'Your wound has healed already. Mia blocked none of the 9 damage.',
            'Deine Wunde ist schon geheilt. Mia hat von den 9 Schaden nichts abgewehrt.',
          ),
          auto: [{ type: 'defend', cardIds: [] }],
        },
        {
          say: t(
            'Your top wound moved to your discard pile, leaving 9 wounds. The four hearts went there too. With Rampart empty, its protection ends.',
            'Die oberste Wunde liegt jetzt auf der Ablage. Dir bleiben 9 Wunden. Auch die vier Herzen sind abgelegt, also schützt dich der leere Wall nicht mehr.',
          ),
        },
        {
          say: t(
            'Mia took 9 damage, leaving 14 − 9 = 5 life. When her deck ran out during the hit, her discards were shuffled into a new deck. Wounds stay out.',
            'Mia hat 9 Schaden genommen, also bleiben 14 − 9 = 5 Leben. Als ihr Deck dabei leer wurde, kam die Ablage neu gemischt als Deck zurück. Wunden bleiben draußen.',
          ),
          look: [MIA()],
        },
        {
          say: t(
            'In a regular duel you can end your turn early. Here you can win with your last action. Use both 5s at Bash for 6 damage against Mia’s 5 life.',
            'Normalerweise darfst du deinen Zug früher beenden. Hier kannst du mit der letzten Aktion gewinnen. Setz beide Fünfen an Hieb ein, für 6 Schaden gegen Mias 5 Leben.',
          ),
          do: { type: 'add', slot: 1, cardIds: ids('D5 C5'), fire: true },
          look: [BASH],
        },
        {
          say: t(
            'Mia had 5 life against 6 damage. Only a block could have saved her, and she had none.',
            'Mia hatte 5 Leben gegen 6 Schaden. Nur eine Abwehr hätte sie noch gerettet, und die hatte sie nicht.',
          ),
          auto: [{ type: 'defend', cardIds: [] }],
        },
        {
          say: t(
            'Mia took five wounds. For the sixth, both deck and discard pile were empty. You win!',
            'Mia hat fünf Wunden genommen. Für die sechste waren Deck und Ablage leer. Du gewinnst!',
          ),
        },
        {
          say: t(
            'On your own you can duel the computer, which plays like Mia. Or take the Nemesis, an automaton with fixed steps. It has a lesson of its own.',
            'Allein kannst du dich mit dem Computer duellieren, der wie Mia spielt. Oder mit der Nemesis, einem Automaten mit festem Ablauf. Sie hat eine eigene Lektion.',
          ),
        },
      ],
    },
  ])
