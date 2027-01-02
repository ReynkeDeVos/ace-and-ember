import { cardsOf, joker, range } from '#/games/cards'
import { crown, PLAIN_CROWN, type CrownAction, type CrownState, type Zone } from '#/games/crown'
import { t } from '#/lib/language'

import { deal } from './cards'
import { teach } from './lesson'

const place = (cardId: string, zone: Zone): CrownAction => ({
  type: 'place',
  cardId,
  zone,
})

/** A move of the player: the card glows by itself, then its place. */
const put = (cardId: string, zone: Zone) => ({
  do: place(cardId, zone),
  look: [`[data-spot="${zone}"]:enabled`],
})

export const lesson = () =>
  teach<CrownState, CrownAction>('crown', [
    {
      title: t('A round', 'Eine Runde'),
      kit: {
        groups: [
          { name: t('Your house', 'Dein Haus'), cards: cardsOf([11, 12, 13], ['hearts']) },
          { name: t('Mia’s house', 'Mias Haus'), cards: cardsOf([11, 12, 13], ['spades']) },
          {
            name: t('In the box', 'In der Schachtel'),
            cards: cardsOf([11, 12, 13], ['clubs', 'diamonds']),
            out: true,
          },
          { name: t('The deck', 'Das Deck'), cards: cardsOf(range(1, 10)) },
          { name: t('Jester', 'Narr'), cards: [joker()] },
        ],
        steps: [
          {
            say: t(
              'You need 52 cards and one Joker, called the Jester. Defeat your opponent Mia’s King before you lose yours.',
              'Du brauchst 52 Karten und einen Joker, den Narren. Besiege den König deiner Gegnerin Mia, bevor du deinen eigenen verlierst.',
            ),
          },
          {
            say: t(
              'Each of you leads the Jack, Queen and King of one suit. You get hearts and Mia gets spades. The other six stay in the box.',
              'Ihr führt beide Bube, Dame und König einer Farbe. Du bekommst Herz und Mia Pik. Die anderen sechs bleiben in der Schachtel.',
            ),
            lit: [0, 1, 2],
          },
          {
            say: t(
              'The cards from ace to 10 are shuffled into one deck for both of you. Each draws three to begin with.',
              'Die Karten von Ass bis 10 werden zu einem Deck für euch beide gemischt. Am Anfang zieht ihr je drei.',
            ),
            lit: [3],
          },
          {
            say: t(
              'Each Jack stands in front, with the Queen and the King waiting behind him. The other 34 cards lie between you as a closed draw pile.',
              'Vor jedem steht sein Bube, Dame und König warten dahinter. Die übrigen 34 Karten liegen als verdeckter Nachziehstapel bereit.',
            ),
            lit: [0, 1, 3],
          },
        ],
      },
      start: () => {
        const state = crown.create(1, 2, PLAIN_CROWN)
        return {
          ...state,
          rng: 207,
          jester: 1,
          turn: 1,
          players: [
            { ...state.players[0], suit: 'hearts', hand: deal('C7 S5 H3') },
            { ...state.players[1], suit: 'spades', hand: deal('C4 S6 D6') },
          ],
          deck: deal(
            'C8 D10 H10 H7 D3 D4 C5 C9 S3 S2 S8 S9 H1 S1 D8 C2 C6 H4 D1 D2 S4 H9 D7 H8 C3 S10 H2 D9 S7 C1 C10 H5 H6 D5',
          ),
        }
      },
      steps: [
        {
          say: t(
            'Both Jacks start with 3 health. A fallen Jack gives way to the Queen with 4, then the King with 5. The Jester decides who starts when hands are equal.',
            'Beide Buben starten mit 3 Leben. Fällt ein Bube, folgt die Dame mit 4, dann der König mit 5. Bei gleich vielen Handkarten entscheidet der Narr, wer beginnt.',
          ),
        },
        {
          say: t(
            'You each have three cards. The first Jester goes to one of you at random. Mia got it, so Mia starts. Take turns placing one card face down.',
            'Ihr habt je drei Karten. Das Los hat Mia den ersten Narren zugeteilt, also fängt Mia an. Ihr legt abwechselnd je eine Karte verdeckt aus.',
          ),
        },
        {
          say: t(
            'Mia put a card in attack. You can see the spot, but the card stays secret until the fight.',
            'Mia hat eine Karte in den Angriff gelegt. Du siehst den Platz, die Karte bleibt aber bis zum Kampf geheim.',
          ),
          auto: [place('clubs-4', 'attack')],
        },
        {
          say: t(
            'Now it’s your turn. A club in attack becomes a weapon. Tap the 7 of Clubs, then Attack. That gives your Jack 7 attack.',
            'Jetzt bist du dran. Kreuz im Angriff wird zur Waffe. Tippe auf die Kreuz-7 und dann auf „Angriff“. Damit hat dein Bube 7 Angriff.',
          ),
          ...put('clubs-7', 'attack'),
        },
        {
          say: t(
            'With two cards each, it was Mia’s turn again after you. This card went into defence.',
            'Ihr hattet je zwei Karten, also war nach dir wieder Mia dran. Diese Karte liegt in der Abwehr.',
          ),
          auto: [place('spades-6', 'defense')],
        },
        {
          say: t(
            'Put your 5 of Spades in defence too. Spades there become armour worth their number.',
            'Leg auch deine Pik-5 in die Abwehr. Dort wird Pik zur Rüstung und schützt dich mit seiner Zahl.',
          ),
          ...put('spades-5', 'defense'),
        },
        {
          say: t(
            'Everyone places all cards but one. You each discarded that last card, and then the hidden cards turned over.',
            'Jede Seite legt alle Karten bis auf eine aus. Diese letzte habt ihr beide abgeworfen, und dann wurden die verdeckten Karten aufgedeckt.',
          ),
        },
        {
          say: t(
            'An attack must beat the defence to cost 1 health. Your 7 beat Mia’s 6, leaving the Jack with 2 health. Mia’s 4 couldn’t get past your 5.',
            'Nur ein Angriff über der Abwehr kostet 1 Leben. Deine 7 schlägt Mias 6, also bleiben Mias Buben 2 Leben. Deine 5 hält Mias 4 auf.',
          ),
        },
        {
          say: t(
            'Weapons and armour stay. Each round you draw your royal’s starting health in cards, even when hurt. Both Jacks draw three again.',
            'Waffen und Rüstung bleiben. Jede Runde zieht ihr so viele Karten, wie eure Figur anfangs Leben hatte. Auch der verletzte Bube zieht wieder drei.',
          ),
        },
      ],
    },
    {
      title: t('Hearts and diamonds', 'Herz und Karo'),
      steps: [
        {
          say: t(
            'Your hands are equal again, so the Jester changes sides. This time you start the round.',
            'Ihr habt wieder gleich viele Karten, also wechselt der Narr die Seite. Diesmal eröffnest du die Runde.',
          ),
        },
        {
          say: t(
            'Hearts add their value for one round, twice that if a weapon or armour there matches. Put the 7 of Hearts with your 7 of Clubs in attack.',
            'Herz zählt eine Runde lang dazu, bei gleicher Zahl im Stapel sogar doppelt. Leg die Herz-7 zur Kreuz-7 in den Angriff.',
          ),
          ...put('hearts-7', 'attack'),
        },
        {
          say: t(
            'Your attack is now 7 + 14 = 21. Mia put a card in attack too.',
            'Dein Angriff zählt jetzt 7 + 14 = 21. Mia hat auch eine Karte in den Angriff gelegt.',
          ),
          auto: [place('clubs-8', 'attack')],
        },
        {
          say: t(
            'Add the 3 of Diamonds to attack. It adds 1 damage if you hit, or 2 if a weapon matches. You have a 7, so this one adds 1.',
            'Leg die Karo-3 in den Angriff. Sie bringt beim Treffer 1 Schaden extra, bei gleicher Zahl auf einer Waffe sogar 2. Deine Waffe ist eine 7, also kommt 1 dazu.',
          ),
          ...put('diamonds-3', 'attack'),
        },
        {
          say: t(
            'Mia put the last card in defence. Then all cards were turned over, and this is how the fight ended.',
            'Mia hat die letzte Karte in die Abwehr gelegt. Dann wurde alles aufgedeckt, und so ging der Kampf aus.',
          ),
          auto: [place('diamonds-10', 'defense')],
        },
        {
          say: t(
            'Your 21 beat Mia’s 6. The hit cost 1 health and the diamond cost 1 more. That took the Jack’s last 2 health.',
            'Deine 21 schlagen Mias 6. Der Treffer kostet 1 Leben und das Karo noch 1. Damit verliert Mias Bube seine letzten 2 Leben.',
          ),
        },
        {
          say: t(
            'When a royal falls, its weapons and armour go to the discard pile. Mia’s Queen starts fresh with 4 health and draws four cards.',
            'Fällt eine Figur, kommen ihre Waffen und Rüstungen auf die Ablage. Mias Dame beginnt mit 4 Leben und zieht vier Karten.',
          ),
        },
        {
          say: t(
            'Why does Mia have five cards? A diamond in defence draws one extra card when hit, two for a match. Mia’s 10 didn’t match the 6, so that’s 4 + 1.',
            'Warum hat Mia fünf Karten? Karo in der Abwehr bringt bei einem Treffer eine Karte extra, bei gleicher Zahl zwei. 10 und 6 passen nicht zusammen, also sind es 4 + 1.',
          ),
        },
        {
          say: t(
            'A stack counts its highest card plus 1 per card below it. Mia’s 8 over the 4 gave 9 attack against your 5. Your Jack lost 1 health and has 2 left.',
            'Ein Stapel zählt die höchste Karte plus 1 für jede darunter. Mias 8 auf der 4 ergab 9 Angriff gegen deine 5. Dein Bube verliert 1 Leben und hat noch 2.',
          ),
        },
      ],
    },
    {
      title: t('Stacks', 'Stapel'),
      steps: [
        {
          say: t(
            [
              'The bigger hand plays first. Mia had five cards and put one in attack.',
              'Mia set another one aside for later.',
            ],
            [
              'Wer mehr Karten hat, legt zuerst. Mia hatte fünf und hat eine in den Angriff gelegt.',
              'Eine weitere hat Mia für später beiseitegelegt.',
            ],
          ),
          auto: [place('clubs-5', 'attack'), place('hearts-1', 'corruption')],
        },
        {
          say: t(
            'You both have three, so it’s your turn after Mia. Put the 9 of Clubs on your 7. That’s 9 + 1 = 10 attack.',
            'Jetzt habt ihr je drei Karten, also bist du nach Mia dran. Leg die Kreuz-9 auf die 7. Das ergibt 9 + 1 = 10 Angriff.',
          ),
          ...put('clubs-9', 'attack'),
        },
        {
          say: t(
            'Mia had three cards to your two and put one in defence, the first armour for the new Queen.',
            'Mia hatte drei Karten, du zwei. Mia hat eine davon in die Abwehr gelegt, die erste für die neue Dame.',
          ),
          auto: [place('spades-8', 'defense')],
        },
        {
          say: t(
            'A lower card breaks all higher cards in its stack. The 3 of Spades would break your 5 in defence. Bluff by putting it in attack instead.',
            'Eine kleinere Karte zerbricht alle höheren Karten im Stapel. Die Pik-3 würde in der Abwehr deine 5 zerbrechen. Bluffe und leg sie in den Angriff.',
          ),
          ...put('spades-3', 'attack'),
        },
        {
          say: t(
            'Mia added another card to defence, and everything was turned over. Compare your weapons with Mia’s new armour.',
            'Mia hat noch eine Karte in die Abwehr gelegt, dann wurde alles aufgedeckt. Vergleiche deine Waffen mit Mias neuer Rüstung.',
          ),
          auto: [place('spades-9', 'defense')],
        },
        {
          say: t(
            'Spades add nothing in attack. Mia couldn’t see your bluff. Your 10 tied Mia’s armour of 9 + 1 = 10, so the Queen is safe.',
            'Pik bringt im Angriff nichts. Mia konnte deinen Bluff nicht sehen. Deine 10 und Mias Rüstung von 9 + 1 = 10 sind gleich stark. Die Dame bleibt unversehrt.',
          ),
        },
        {
          say: t(
            'And Mia’s 5 was not stronger than your 5. Nobody was hurt.',
            'Und Mias 5 war nicht stärker als deine 5. Niemand wurde verletzt.',
          ),
        },
      ],
    },
    {
      title: t('Spells', 'Zauber'),
      steps: [
        {
          say: t(
            'The Queen draws four to your Jack’s three. Mia used that extra turn to put a card in attack.',
            'Die Dame zieht vier Karten, dein Bube drei. Mia hat die zusätzliche Karte in den Angriff gelegt.',
          ),
          auto: [place('hearts-4', 'attack')],
        },
        {
          say: t(
            'Place the 8 of Diamonds as a spell. After the fight it breaks any enemy gear showing 8 and then the lowest piece left.',
            'Leg die Karo-8 als Zauber aus. Nach dem Kampf zerbricht sie alle gegnerischen Waffen und Rüstungen mit der Zahl 8 und dann noch die kleinste übrige Karte.',
          ),
          ...put('diamonds-8', 'spell'),
        },
        {
          say: t(
            'Mia had more cards again and set a second one aside for later. The count in Corruption shows it.',
            'Mia hatte wieder mehr Karten und hat eine zweite für später beiseitegelegt. Das siehst du an der Zahl bei „Verderbnis“.',
          ),
          auto: [place('diamonds-1', 'corruption')],
        },
        {
          say: t(
            'Cast the 2 of Clubs as a spell. It moves your entire defence to attack this round, giving you 10 + 5 = 15 attack but no protection.',
            'Wirke die Kreuz-2 als Zauber. Sie verschiebt diese Runde deine ganze Abwehr in den Angriff. Du hast dann 10 + 5 = 15 Angriff, aber keinen Schutz.',
          ),
          ...put('clubs-2', 'spell'),
        },
        {
          say: t(
            'Mia set a third card aside. Here you see how the fight ended and which cards your diamond broke after it.',
            'Mia hat eine dritte Karte beiseitegelegt. Hier siehst du, wie der Kampf ausging und welche Karten dein Karo danach zerbrochen hat.',
          ),
          auto: [place('diamonds-2', 'corruption')],
        },
        {
          say: t(
            'Your 15 beat 10. Mia’s 5 plus the 4 of Hearts made 9 against 0. Both lost 1 health, leaving your Jack with 1 and the Queen with 3.',
            'Deine 15 schlagen die 10. Mias 5 und die Herz-4 ergeben 9 gegen 0. Beide verlieren 1 Leben. Deinem Buben bleibt 1, der Dame bleiben 3.',
          ),
        },
        {
          say: t(
            'Heart and diamond spells act after the fight. Your 8 of Diamonds broke the matching 8 of Spades, then the lowest card left, the 5 of Clubs. Only the 9 remains.',
            'Herz- und Karo-Zauber wirken nach dem Kampf. Die Karo-8 zerbricht die passende Pik-8 und dann die niedrigste übrige Karte, die Kreuz-5. Nur die 9 bleibt.',
          ),
        },
        {
          say: t(
            'Spades do the opposite of clubs: your attack joins your defence. But cast a club and a spade in one round, and both drop to 0.',
            'Pik ist das Gegenteil von Kreuz: Dein Angriff zählt zur Abwehr dazu. Wirkst du aber Kreuz und Pik in einer Runde, fällt beides auf 0.',
          ),
        },
        {
          say: t(
            'A spell works only if it’s the only spell of that suit you cast this round. Two clubs as spells would cancel each other.',
            'Ein Zauber wirkt nur, wenn du in dieser Runde genau einen Zauber der Farbe spielst. Zwei Kreuzzauber würden sich gegenseitig aufheben.',
          ),
        },
      ],
    },
    {
      title: t('Corruption', 'Verderbnis'),
      steps: [
        {
          say: t(
            'Mia again had four cards to your three. Mia put one in attack to replace the broken weapon.',
            'Mia hatte wieder vier Karten, du drei. Als Ersatz für die zerbrochene Waffe liegt jetzt eine neue Karte in Mias Angriff.',
          ),
          auto: [place('clubs-3', 'attack')],
        },
        {
          say: t(
            'Corruption is where you save cards for a later round. Mia has three saved. Put your 7 of Diamonds there.',
            'In der Verderbnis sammelst du Karten für eine spätere Runde. Mia hat dort schon drei. Leg deine Karo-7 in deine Verderbnis.',
          ),
          ...put('diamonds-7', 'corruption'),
        },
        {
          say: t(
            'Mia added a card to defence. The three saved cards stay put until the Queen has four, her starting health. Your Jack only needs three.',
            'Mia hat die Abwehr verstärkt. Die drei gesparten Karten bleiben liegen, bis die Dame vier hat, so viele wie anfangs Leben. Dein Bube braucht nur drei.',
          ),
          auto: [place('spades-10', 'defense')],
        },
        {
          say: t(
            'A heart spell adds one card from the deck to Corruption, plus one per matching enemy stack. Cast the 9 to match Mia’s armour.',
            'Ein Herzzauber legt eine Karte vom Deck in deine Verderbnis und eine weitere pro gegnerischem Stapel mit gleicher Zahl. Spiel die Herz-9 passend zu Mias Rüstung.',
          ),
          ...put('hearts-9', 'spell'),
        },
        {
          say: t(
            'Mia put one more card in attack, and everything was turned over. Compare both defences, then count your cards after the spell.',
            'Mia hat noch eine Karte in den Angriff gelegt, dann wurde alles aufgedeckt. Vergleiche beide Abwehrwerte und zähl danach deine Karten.',
          ),
          auto: [place('hearts-2', 'attack')],
        },
        {
          say: t(
            'Your 10 couldn’t beat Mia’s 10 + 1 = 11 armour. Mia’s 3 plus the 2 of Hearts tied your 5. Both royals kept their health.',
            'Deine 10 kommt gegen Mias Rüstung von 10 + 1 = 11 nicht durch. Mias 3 und die Herz-2 kommen nur auf deine 5. Beide behalten ihre Leben.',
          ),
        },
        {
          say: t(
            'Your spell added two cards because of Mia’s 9. With your saved 7 that makes three, enough to corrupt the Jack. All three join the usual three, giving you six.',
            'Wegen Mias 9 holt der Zauber zwei Karten. Mit deiner 7 sind es drei, genug für die Verderbnis des Buben. Alle drei kommen zu den drei neuen Karten. Du hast sechs.',
          ),
        },
        {
          say: t(
            'The deck ran out during the deal, so the discards were shuffled into a new deck. This round your corrupt Jack must leave two cards unused and can’t save any more.',
            'Beim Austeilen ging das Deck aus. Die gemischte Ablage ist jetzt das neue Deck. Dein verdorbener Bube muss diese Runde zwei Karten übrig lassen und darf keine sparen.',
          ),
        },
      ],
    },
    {
      title: t('A strong round', 'Eine starke Runde'),
      steps: [
        {
          say: t(
            'You hold six cards to Mia’s four. Place the 10 of Clubs on the 7 and 9 for 10 + 2 = 12 attack.',
            'Du hast sechs Karten, Mia vier. Leg die Kreuz-10 auf die 7 und die 9. So kommst du auf 10 + 2 = 12 Angriff.',
          ),
          ...put('clubs-10', 'attack'),
        },
        {
          say: t(
            'You still have five to Mia’s four, so play again. Put the 7 of Diamonds with your 7 of Clubs for 2 extra damage if you hit.',
            'Du hast immer noch fünf Karten und Mia vier, also bist du wieder dran. Leg die Karo-7 zur Kreuz-7 für 2 Schaden extra, falls du triffst.',
          ),
          ...put('diamonds-7', 'attack'),
        },
        {
          say: t(
            'With four cards each, it was Mia’s turn after you. Mia put a card in attack.',
            'Ihr hattet beide vier Karten, also war nach dir Mia dran. Mia hat eine Karte in den Angriff gelegt.',
          ),
          auto: [place('hearts-4', 'attack')],
        },
        {
          say: t(
            'Protect your Jack’s last life. Put the 7 of Spades on the 5 for 7 + 1 = 8 defence.',
            'Schütze das letzte Leben deines Buben. Leg die Pik-7 auf die 5 für 7 + 1 = 8 Abwehr.',
          ),
          ...put('spades-7', 'defense'),
        },
        {
          say: t(
            'Now you had three cards each, so it was Mia’s turn again. There is a second card in Mia’s attack.',
            'Jetzt hattet ihr je drei Karten, also war wieder Mia dran. In Mias Angriff liegt nun eine zweite Karte.',
          ),
          auto: [place('diamonds-3', 'attack')],
        },
        {
          say: t(
            'Add the 5 of Hearts to defence. It matches your 5 of Spades, so you get 8 + 10 = 18. Your last two cards must go because of Corruption.',
            'Leg die Herz-5 in die Abwehr. Sie passt zur Pik-5, also kommst du auf 8 + 10 = 18. Wegen der Verderbnis musst du die letzten beiden Karten abwerfen.',
          ),
          ...put('hearts-5', 'defense'),
        },
        {
          say: t(
            'Mia saved a fourth card, but the fight came first. The Queen fell, and the King needs five saved cards.',
            'Mia hat die vierte Karte beiseitegelegt, aber zuerst wurde gekämpft. Die Dame ist gefallen, und der König braucht fünf gesparte Karten.',
          ),
          auto: [place('diamonds-5', 'corruption')],
        },
        {
          say: t(
            'Your 12 beat 11. The matching diamond added 2 to the hit, costing the Queen all 3 remaining health. Mia’s 3 + 4 = 7 failed against 18, so Mia’s diamond did nothing.',
            'Deine 12 schlägt die 11. Das passende Karo erhöht den Schaden von 1 auf 3. Die Dame fällt. Mias 3 + 4 = 7 scheitert an deiner 18, also wirkt Mias Karo nicht.',
          ),
        },
        {
          say: t(
            'The King takes over with 5 health and no equipment. Mia keeps the four saved cards. Your Jack’s corruption has ended, so you draw three as usual.',
            'Der König übernimmt mit 5 Leben und ohne Ausrüstung. Mia behält die vier gesparten Karten. Die Verderbnis deines Buben ist vorbei. Du ziehst wieder drei.',
          ),
        },
      ],
    },
    {
      title: t('The last King', 'Der letzte König'),
      steps: [
        {
          say: t(
            [
              'With the King Mia had five cards to your three, so Mia placed one in attack.',
              'Mia still had more, so a second one went into defence.',
            ],
            [
              'Mit dem König hatte Mia fünf Karten, du drei. Darum hat Mia zuerst eine in den Angriff gelegt.',
              'Mia hatte immer noch mehr, also kam noch eine in die Abwehr.',
            ],
          ),
          auto: [place('clubs-5', 'attack'), place('spades-1', 'defense')],
        },
        {
          say: t(
            'Mia placed twice, so it’s your turn at three cards each. Put the 9 of Diamonds in attack. It matches your 9 of Clubs for 2 extra damage.',
            'Jetzt habt ihr je drei Karten und nach Mia bist du dran. Leg die Karo-9 in den Angriff. Sie passt zur Kreuz-9 und bringt beim Treffer 2 Schaden extra.',
          ),
          ...put('diamonds-9', 'attack'),
        },
        {
          say: t(
            'Mia added another card to defence. Your weapons alone already give you 10 + 2 = 12 attack.',
            'Mia hat noch eine Karte in die Abwehr gelegt. Du hast allein durch deine Waffen schon 10 + 2 = 12 Angriff.',
          ),
          auto: [place('spades-2', 'defense')],
        },
        {
          say: t(
            'The 10 of Diamonds also matches a weapon. Add it to the attack. If you get through, that’s 1 + 2 + 2 = 5 damage, enough to beat a King.',
            'Auch die Karo-10 passt zu einer Waffe. Leg sie in den Angriff. Kommst du durch, sind das 1 + 2 + 2 = 5 Schaden, genug für einen König.',
          ),
          ...put('diamonds-10', 'attack'),
        },
        {
          say: t(
            'Mia put the last card in attack, and everything was turned over. A single hit could have brought down your Jack.',
            'Mia hat die letzte Karte in den Angriff gelegt, dann wurde alles aufgedeckt. Schon ein Treffer hätte deinen Buben zu Fall gebracht.',
          ),
          auto: [place('diamonds-6', 'attack')],
        },
        {
          say: t(
            'Mia’s 5 couldn’t beat your 8 defence, so the diamond did nothing. Your 12 beat the armour of 2 + 1 = 3. Both your diamonds worked!',
            'Mias 5 kam nicht durch deine Abwehr von 8, also wirkte Mias Karo nicht. Deine 12 schlug die Rüstung von 2 + 1 = 3. Beide Karos wirkten!',
          ),
        },
        {
          say: t(
            'The King lost all 5 health in one hit. You win! If both Kings fall in the same round, the duel ends in a draw.',
            'Der König hat alle 5 Leben auf einmal verloren. Du gewinnst! Fallen beide Könige in derselben Runde, endet das Duell unentschieden.',
          ),
        },
        {
          say: t(
            'For later there is the rule “Stand aside”. While your royal is lower than Mia’s, it may step down between rounds. You draw 2 cards for each health it still has.',
            'Für später gibt es die Regel „Zur Seite treten“. Ist deine Figur niedriger als Mias, darf sie nach einer Runde abtreten. Du ziehst 2 Karten für jedes Leben, das sie noch hat.',
          ),
        },
      ],
    },
  ])
