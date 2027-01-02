import { TARGET } from '#/games/collapsi'
import { BANNER_POWERS, HERO_POWERS, ROLES } from '#/games/duel52'
import { spoken, t } from '#/lib/language'

import { CardRules, Part, SuitRule } from './rules-parts'

const RANKS = spoken(() => [
  t('Ace', 'Ass'),
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  t('Jack', 'Bube'),
  t('Queen', 'Dame'),
  t('King', 'König'),
])
const listed = (rules: Record<number, string>) =>
  RANKS().map((name, i) => [name, rules[i + 1] ?? ''] as const)

export function Duel52Rules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Win two of the three lanes. Once the draw pile is empty, you win a lane if it has no enemy cards and the other side has no cards in hand.',
            'Gewinne zwei der drei Bahnen. Sobald der Nachziehstapel leer ist, gewinnst du eine Bahn, wenn dort keine gegnerische Karte mehr liegt und die andere Seite keine Handkarten mehr hat.',
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            'Draw a card, then use three actions. With two players the very first turn has only two.',
            'Zieh eine Karte, dann nutze drei Aktionen. Zu zweit hat der allererste Zug nur zwei.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Play</strong> a card face down into a lane.
            </>,
            <>
              <strong>Ausspielen:</strong> eine Karte verdeckt in eine Bahn.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Turn over</strong> one of your cards. Its power works at once.
            </>,
            <>
              <strong>Aufdecken:</strong> eine deiner Karten. Ihre Kraft wirkt sofort.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Attack</strong> with an open card. It hits a card in the same lane for one
              damage. Each card attacks once per turn.
            </>,
            <>
              <strong>Angreifen</strong> mit einer offenen Karte. Sie trifft eine Karte in derselben
              Bahn für einen Schaden. Jede Karte greift einmal pro Zug an.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Pair up</strong> two open cards of the same number in a lane. They attack as
              one, for a single action and two damage. Two Tens deal two damage to the card you tap
              first, and one to the next.
            </>,
            <>
              <strong>Paar bilden:</strong> zwei offene Karten derselben Zahl in einer Bahn. Sie
              greifen gemeinsam an, für eine einzige Aktion und zwei Schaden. Zwei Zehnen machen
              zwei Schaden an der Karte, die du zuerst antippst, und einen an der nächsten.
            </>,
          )}
        </p>
        <p>
          {t(
            'You have to use all your actions if you can. Only with heroes, bannermen or forts you may end your turn early.',
            'Du musst alle deine Aktionen nutzen, wenn du kannst. Nur mit Helden, Bannerträgern oder Festungen darfst du deinen Zug früher beenden.',
          )}
        </p>
      </Part>
      <Part title={t('Health', 'Leben')}>
        <p>
          {t(
            'Every card dies at two damage. An open Jack takes three.',
            'Jede Karte fällt bei zwei Schaden. Ein offener Bube hält drei aus.',
          )}
        </p>
        <p>
          {t(
            'The cards that lie in the lanes from the start sleep. They can only act and be attacked when the draw pile is empty. Nobody knows what they are.',
            'Die Karten, die von Anfang an in den Bahnen liegen, schlafen. Sie können erst handeln und angegriffen werden, wenn der Nachziehstapel leer ist. Niemand weiß, welche es sind.',
          )}
        </p>
      </Part>
      <Part title={t('Powers', 'Kräfte')}>
        <CardRules
          rules={RANKS().map((name, i) => {
            const role = ROLES()[i + 1]!
            return [name, `${role.name}. ${role.power}`] as const
          })}
        />
      </Part>
      <Part title={t('Length', 'Länge')}>
        <p>
          {t(
            'Quick games leave 16 cards out, standard games 10. The long game plays the whole deck. Heroes and bannermen bring their own number.',
            'Im kurzen Spiel bleiben 16 Karten draußen, im normalen 10. Das lange Spiel nutzt das ganze Deck. Helden und Bannerträger bringen ihre eigene Zahl mit.',
          )}
        </p>
      </Part>
      <Part title={t('Alone', 'Allein')}>
        <p>
          {t(
            'You bet on one side and then play both as well as you can. Threes and Fours are vampires: they heal one damage when their attack kills.',
            'Du wettest auf eine Seite und spielst dann beide, so gut du kannst. Dreien und Vieren sind Vampire. Besiegt ihr Angriff eine Karte, heilen sie einen Schadenspunkt.',
          )}
        </p>
      </Part>
      <Part title={t('Three players', 'Zu dritt')}>
        <p>
          {t(
            'Everyone for themselves in four lanes, without sleeping cards. You hold a lane while you are alone in it. Once the draw pile is empty, whoever holds two lanes wins at once.',
            'Ihr spielt alle gegeneinander in vier Bahnen, ohne schlafende Karten. Du hältst eine Bahn, solange du dort allein bist. Ist der Nachziehstapel leer, gewinnt sofort, wer zwei Bahnen hält.',
          )}
        </p>
        <p>
          {t(
            'You use the whole deck and begin with six cards each. The first turn has one action, the second has two. An open Jack has to fall before either of the others can attack another card in its lane, and a Ten may hit one card of each.',
            'Ihr spielt mit dem ganzen Deck und beginnt mit je sechs Karten. Der erste Zug hat eine Aktion, der zweite zwei. Ein offener Bube muss fallen, bevor die beiden anderen in seiner Bahn eine andere Karte angreifen dürfen, und eine Zehn darf auf beiden Seiten je eine Karte treffen.',
          )}
        </p>
      </Part>
      <Part title={t('Four players', 'Zu viert')}>
        <p>
          {t(
            'Two against two, partners sit across from each other. Partners share the lanes, but nobody may look at cards that lie face down, not even at their own.',
            'Zwei gegen zwei. Im Team sitzt ihr euch gegenüber und teilt euch die Bahnen. Niemand darf verdeckte Karten ansehen, auch nicht die eigenen.',
          )}
        </p>
        <p>
          {t(
            'You use the whole deck and begin with six cards each. The first turn has one action, the second and the third have two.',
            'Ihr spielt mit dem ganzen Deck und beginnt mit je sechs Karten. Der erste Zug hat eine Aktion, der zweite und der dritte haben zwei.',
          )}
        </p>
      </Part>
      <Part title={t('Tournament', 'Turnier')}>
        <p>
          {t(
            'Four players can also play a cup of normal duels for two. Two duels run at the same time, and then the winners meet in the final. A draw is played again.',
            'Zu viert könnt ihr auch einen Pokal aus normalen Duellen zu zweit spielen. Zwei Duelle laufen gleichzeitig. Wer gewinnt, kommt ins Finale. Ein Unentschieden wird wiederholt.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Long cup:</strong> only a second loss puts you out. The losers play on among
              themselves, and the best of them comes back into the final. If the other one loses
              there for the first time, one last duel decides.
            </>,
            <>
              <strong>Langer Pokal:</strong> Erst nach zwei Niederlagen scheidest du aus. Alle mit
              einer Niederlage spielen untereinander um den zweiten Finalplatz. Verliert die bisher
              ungeschlagene Seite im Finale, entscheidet ein letztes Duell.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Heroes', 'Helden')}>
        <p>
          {t(
            'Each side has an open hero beside the lanes. Mages cast once per turn, without an action, while there are cards to draw. Warriors enter a lane once, also without an action, and have to when the draw pile is empty.',
            'Jede Seite hat einen offenen Helden neben den Bahnen. Magier wirken einmal pro Zug ohne Aktion, solange es Karten zu ziehen gibt. Krieger kommen einmal in eine Bahn, ebenfalls ohne Aktion, und müssen es, wenn der Nachziehstapel leer ist.',
          )}
        </p>
        <CardRules rules={listed(HERO_POWERS())} />
      </Part>
      <Part title={t('Bannermen', 'Bannerträger')}>
        <p>
          {t(
            'Before the game each side shows two hand cards and takes a card of the same number out of the deck. That banner makes all its cards of this number stronger.',
            'Vor dem Spiel zeigt jede Seite zwei Handkarten und nimmt jeweils eine Karte derselben Zahl aus dem Deck. Dieses Banner macht alle ihre Karten dieser Zahl stärker.',
          )}
        </p>
        <CardRules rules={listed(BANNER_POWERS())} />
      </Part>
      <Part title={t('Forts', 'Festungen')}>
        <p>
          {t(
            'When a side ends its turn with three open cards in a lane, the other side gets a fort there: one more sleeping card, once per lane.',
            'Beendet eine Seite ihren Zug mit drei offenen Karten in einer Bahn, bekommt die andere dort eine Festung: eine weitere schlafende Karte, einmal pro Bahn.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Duel 52 and its expansion Heroes & Bannermen are games by Judd Madden and Nina Riddell.',
            'Duel 52 und seine Erweiterung Heroes & Bannermen sind Spiele von Judd Madden und Nina Riddell.',
          )}
        </p>
      </Part>
    </>
  )
}

export function CuttleRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Collect cards worth 21 points in front of you. Whoever gets there first wins at once.',
            'Sammle vor dir Karten im Wert von 21 Punkten. Wer das zuerst schafft, gewinnt sofort.',
          )}
        </p>
        <p>
          {t(
            'Each King lowers your goal: to 14, then 10, 5 and 0.',
            'Jeder König senkt dein Ziel: auf 14, dann 10, 5 und 0.',
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>{t('Do exactly one thing:', 'Tu genau eines davon:')}</p>
        <p>
          {t(
            <>
              <strong>Draw</strong> a card. With more than eight at the end of your turn, throw one
              away.
            </>,
            <>
              <strong>Ziehen:</strong> eine Karte. Hast du am Ende deines Zugs mehr als acht, wirfst
              du eine ab.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Points:</strong> play an Ace to 10 for its number.
            </>,
            <>
              <strong>Punkte:</strong> Spiele ein Ass bis eine 10 für ihre Zahl.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Scuttle:</strong> throw a number card at an enemy’s points of a lower number.
              Both go to the scrap pile. Equal numbers compare suits: spades, hearts, diamonds,
              clubs.
            </>,
            <>
              <strong>Versenken:</strong> Wirf eine Zahlenkarte auf gegnerische Punkte mit kleinerer
              Zahl. Beide kommen auf den Ablagestapel. Bei gleicher Zahl entscheidet die Farbe: Pik,
              Herz, Karo, Kreuz.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Spell:</strong> play a card for its one time effect.
            </>,
            <>
              <strong>Zauber:</strong> Spiele eine Karte für ihre einmalige Wirkung.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Lasting card:</strong> play a royal or an Eight that stays.
            </>,
            <>
              <strong>Bleibende Karte:</strong> Spiele eine Bildkarte oder eine Acht, die liegen
              bleibt.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Spells', 'Zauber')}>
        <CardRules
          rules={[
            [
              t('Ace', 'Ass'),
              t('Scraps all points on the table.', 'Vernichtet alle Punkte auf dem Tisch.'),
            ],
            [
              '2',
              t(
                'Scraps one lasting card. Or: stops a spell, at any time.',
                'Vernichtet eine bleibende Karte. Oder: stoppt einen Zauber, jederzeit.',
              ),
            ],
            [
              '3',
              t(
                'Take a card of your choice from the scrap pile, but not another Three.',
                'Nimm eine beliebige Karte vom Ablagestapel, aber keine andere Drei.',
              ),
            ],
            [
              '4',
              t(
                'An enemy shows you three hand cards, and you scrap two of them.',
                'Jemand von der Gegenseite zeigt dir drei Handkarten. Du vernichtest zwei davon.',
              ),
            ],
            [
              '5',
              t('Throw one card away, then draw three.', 'Wirf eine Karte ab, dann zieh drei.'),
            ],
            [
              '6',
              t(
                'Scraps all lasting cards on the table.',
                'Vernichtet alle bleibenden Karten auf dem Tisch.',
              ),
            ],
            [
              '7',
              t(
                'Turn over the top two cards and play one of them at once.',
                'Decke die obersten zwei Karten auf und spiele eine davon sofort.',
              ),
            ],
            [
              '9',
              t(
                'Puts one enemy card back on top of the deck.',
                'Legt eine gegnerische Karte zurück oben aufs Deck.',
              ),
            ],
          ]}
        />
        <p>
          {t(
            'A Two can be stopped by another Two. Nobody can throw a Two at somebody who has a Queen on the table.',
            'Eine Zwei kann von einer anderen Zwei gestoppt werden. Gegen jemanden mit einer Dame auf dem Tisch kann niemand eine Zwei werfen.',
          )}
        </p>
        <p>
          {t(
            'Where a thief lies on a card, a Two or a Nine can take the thief alone, and the stolen card goes back. Or it takes the card below with everything on it. Points are safe from a Two.',
            'Liegt ein Dieb auf einer Karte, kann eine Zwei oder Neun nur den Dieb treffen, dann geht die gestohlene Karte zurück. Oder sie trifft die Karte darunter mit allem, was auf ihr liegt. Punkte sind vor einer Zwei sicher.',
          )}
        </p>
      </Part>
      <Part title={t('Lasting cards', 'Bleibende Karten')}>
        <CardRules
          rules={[
            [
              '8',
              t(
                'Glasses: you see the enemy’s hand. An Eight can be points instead.',
                'Brille: Du siehst die gegnerische Hand. Eine Acht kann stattdessen auch Punkte bringen.',
              ),
            ],
            [
              t('Jack', 'Bube'),
              t(
                'Steals a point card as long as the Jack lies on it.',
                'Stiehlt eine Punktekarte, solange der Bube darauf liegt.',
              ),
            ],
            [
              t('Queen', 'Dame'),
              t(
                'Protects your other cards from everything that aims at one card. Two Queens protect each other.',
                'Schützt deine anderen Karten vor allem, was auf eine einzelne Karte zielt. Zwei Damen schützen sich gegenseitig.',
              ),
            ],
            [t('King', 'König'), t('Lowers your goal.', 'Senkt dein Ziel.')],
            [
              'Joker',
              t(
                'Steals a lasting card. Two players decide before the game whether the two Jokers join.',
                'Stiehlt eine bleibende Karte. Zu zweit entscheidet ihr vor dem Spiel, ob die zwei Joker mitspielen.',
              ),
            ],
          ]}
        />
        <p>
          {t(
            'Scuttling, the Ace and the Six get past a Queen.',
            'Versenken, das Ass und die Sechs kommen an einer Dame vorbei.',
          )}
        </p>
      </Part>
      <Part title={t('Empty deck', 'Leeres Deck')}>
        <p>
          {t(
            'Then a draw becomes a pass. Three passes in a row end the game in a draw. With two players both hands are open from then on.',
            'Dann wird aus dem Ziehen ein Passen. Dreimal Passen hintereinander beendet das Spiel unentschieden. Zu zweit liegen ab dann beide Hände offen.',
          )}
        </p>
      </Part>
      <Part title={t('Three or four players', 'Zu dritt oder viert')}>
        <p>
          {t(
            'Two Jokers join the deck. You keep at most seven cards at the end of your turn. The first to throw a Two decides, in the order of seats.',
            'Zwei Joker kommen ins Deck. Am Ende deines Zugs behältst du höchstens sieben Karten. Wer zuerst eine Zwei wirft, entscheidet sich in der Sitzreihenfolge.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Three:</strong> everyone for themselves. The goal is 14, with Kings 9, 5 and
              0.
            </>,
            <>
              <strong>Zu dritt:</strong> alle gegeneinander. Das Ziel ist 14, mit Königen 9, 5 und
              0.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Four:</strong> partners sit across from each other. You win together, but one
              of you has to reach 21 alone. A stolen card may go to any player. When an enemy plays
              a lasting card, a Nine sends it back to their hand.
            </>,
            <>
              <strong>Zu viert:</strong> Im Team sitzt ihr euch gegenüber. Ihr gewinnt gemeinsam,
              aber eine Person muss allein 21 Punkte erreichen. Eine gestohlene Karte darf an jede
              Person am Tisch gehen. Spielt die Gegenseite eine bleibende Karte, schickt eine Neun
              sie zurück auf die Hand.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Match and tournament', 'Partie und Turnier')}>
        <p>
          {t(
            <>
              <strong>Match:</strong> two players play on until one of them has won two games. You
              take turns in going first, and a draw does not count.
            </>,
            <>
              <strong>Partie:</strong> Zu zweit spielt ihr, bis jemand zwei Spiele gewonnen hat. Ihr
              beginnt abwechselnd, und ein Unentschieden zählt nicht.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Cup:</strong> four players play normal duels for two. Two duels run at the
              same time, and then the winners meet in the final. A draw is played again.
            </>,
            <>
              <strong>Pokal:</strong> Zu viert spielt ihr normale Duelle zu zweit. Zwei Duelle
              laufen gleichzeitig. Wer gewinnt, kommt ins Finale. Ein Unentschieden wird wiederholt.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Long cup:</strong> only a second loss puts you out. The losers play on among
              themselves, and the best of them comes back into the final. If the other one loses
              there for the first time, one last duel decides.
            </>,
            <>
              <strong>Langer Pokal:</strong> Erst nach zwei Niederlagen scheidest du aus. Alle mit
              einer Niederlage spielen untereinander um den zweiten Finalplatz. Verliert die bisher
              ungeschlagene Seite im Finale, entscheidet ein letztes Duell.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Cuttle is a traditional game from the 1970s and older than most card battle games. These are the rules of cuttle.cards.',
            'Cuttle ist ein überliefertes Spiel aus den 1970ern und älter als die meisten Sammelkartenspiele. Das hier sind die Regeln von cuttle.cards.',
          )}
        </p>
      </Part>
    </>
  )
}

export function CrownRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'You lead one royal house: first its Jack, then its Queen, then its King. Whoever loses the King loses the duel. If both fall together, it is a draw.',
            'Du führst ein Königshaus: zuerst seinen Buben, dann seine Dame, dann seinen König. Wer den König verliert, verliert das Duell. Fallen beide gleichzeitig, ist es unentschieden.',
          )}
        </p>
      </Part>
      <Part title={t('A round', 'Eine Runde')}>
        <p>
          {t(
            'Whoever holds more cards places one, face down. With equal hands you take turns, and the Jester shows who begins. One card is left over, and it is thrown away.',
            'Wer mehr Karten hält, legt eine verdeckt aus. Bei gleich vielen wechselt ihr euch ab, und der Narr zeigt, wer beginnt. Ihr werft beide eure letzte Karte ab.',
          )}
        </p>
        <p>
          {t('Then everything is turned over at once.', 'Dann wird alles gleichzeitig aufgedeckt.')}
        </p>
      </Part>
      <Part title={t('Attack and defence', 'Angriff und Abwehr')}>
        <SuitRule suit="clubs">
          {t(
            'in attack: weapons. They stay. A stack counts its highest card plus one for each card below. A lower card breaks the higher ones.',
            'im Angriff: Waffen. Sie bleiben. Ein Stapel zählt seine höchste Karte plus eins für jede Karte darunter. Eine kleinere Karte zerbricht die höheren.',
          )}
        </SuitRule>
        <SuitRule suit="spades">
          {t(
            'in defence: armour. It works like weapons.',
            'in der Abwehr: Rüstung. Sie funktioniert wie Waffen.',
          )}
        </SuitRule>
        <SuitRule suit="hearts">
          {t(
            'add their number for this round, and count twice if that number lies in the stack.',
            'zählt mit seiner Zahl für diese Runde, und doppelt, wenn diese Zahl im Stapel liegt.',
          )}
        </SuitRule>
        <SuitRule suit="diamonds">
          {t(
            'in attack: one more damage if you hit. In defence: draw a card if you are hit. Twice if the number lies in the stack.',
            'im Angriff: ein Schaden mehr, wenn du triffst. In der Abwehr: Zieh eine Karte, wenn du getroffen wirst. Beides doppelt, wenn die Zahl im Stapel liegt.',
          )}
        </SuitRule>
        <p>
          {t(
            'If an attack is stronger than the defence against it, the royal loses one health. Jack has 3, Queen 4 and King 5.',
            'Ist ein Angriff stärker als die Abwehr dagegen, verliert die Figur ein Leben. Der Bube hat 3, die Dame 4 und der König 5.',
          )}
        </p>
      </Part>
      <Part title={t('Spells', 'Zauber')}>
        <p>
          {t(
            'A spell works only if you cast one of its suit in a round. Clubs and spades together drop your attack and your defence to 0.',
            'Ein Zauber wirkt nur, wenn du in einer Runde nur einen seiner Farbe wirkst. Kreuz und Pik zusammen setzen deinen Angriff und deine Abwehr auf 0.',
          )}
        </p>
        <SuitRule suit="clubs">
          {t(
            'your defence joins your attack, and no defence is left.',
            'Deine Abwehr zählt zu deinem Angriff dazu, und du hast keine Abwehr mehr.',
          )}
        </SuitRule>
        <SuitRule suit="spades">
          {t(
            'your attack joins your defence, and no attack is left.',
            'Dein Angriff zählt zu deiner Abwehr dazu, und du hast keinen Angriff mehr.',
          )}
        </SuitRule>
        <SuitRule suit="hearts">
          {t(
            'a card from the deck goes into your corruption, plus one for each enemy stack that has this number.',
            'Eine Karte vom Deck kommt in deine Verderbnis, plus eine für jeden gegnerischen Stapel mit dieser Zahl.',
          )}
        </SuitRule>
        <SuitRule suit="diamonds">
          {t(
            'first breaks all enemy equipment with this number, then the lowest card that is left. Between a weapon and armour with the same number the armour breaks.',
            'Zerbricht erst alle gegnerische Ausrüstung mit dieser Zahl, dann die niedrigste, die noch übrig ist. Bei gleicher Zahl zerbricht die Rüstung vor der Waffe.',
          )}
        </SuitRule>
      </Part>
      <Part title={t('Corruption', 'Verderbnis')}>
        <p>
          {t(
            'Cards you put aside here wait. Once you have as many as your royal has health at the start, all of them come to your hand. In that round you throw two cards away instead of one, and you cannot put a card there yourself.',
            'Karten, die du hier beiseitelegst, warten. Sind es so viele, wie deine Figur am Anfang Leben hat, kommen alle auf deine Hand. In dieser Runde wirfst du zwei Karten ab statt einer und kannst selbst keine dorthin legen.',
          )}
        </p>
      </Part>
      <Part title={t('A royal falls', 'Eine Figur fällt')}>
        <p>
          {t(
            'Its weapons and armour are gone and the next one steps in with full health. At the start of a round you draw 3, 4 or 5 cards, as many as your royal has health at the start.',
            'Ihre Waffen und ihre Rüstung sind weg, und die nächste kommt mit vollem Leben. Zu Beginn einer Runde ziehst du 3, 4 oder 5 Karten, so viele, wie deine Figur am Anfang Leben hat.',
          )}
        </p>
      </Part>
      <Part title={t('Stand aside', 'Zur Seite treten')}>
        <p>
          {t(
            'A rule for experts that you switch on before the duel. After a round, while the other side has the higher royal, yours may stand aside. You draw 2 cards for each health it still has. Then it falls with its weapons and armour, and the next one steps in.',
            'Eine Regel für Geübte, die du vor dem Duell einschaltest. Hat die andere Seite nach einer Runde die höhere Figur, darf deine zur Seite treten. Du ziehst 2 Karten für jedes Leben, das sie noch hat. Dann fällt sie samt Waffen und Rüstung, und die nächste kommt.',
          )}
        </p>
        <p>
          {t(
            'The usual cards of the round come on top. A Jack against a King may do this twice: first the Jack, then the Queen.',
            'Die üblichen Karten der Runde kommen noch dazu. Steht dein Bube einem König gegenüber, geht das zweimal: erst der Bube, dann die Dame.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Regicide: Crown Duels is a game by Badgers From Mars.',
            'Regicide: Crown Duels ist ein Spiel von Badgers From Mars.',
          )}
        </p>
      </Part>
    </>
  )
}

export function GinRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Collect melds, cards that belong together. What is left over is deadwood, and you want as little as possible.',
            'Sammle Kombinationen, also Karten, die zusammengehören. Was übrig bleibt, zählt Restpunkte, und davon willst du so wenige wie möglich.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Set:</strong> three or four cards of the same number. <strong>Run:</strong>{' '}
              three or more in a row of one suit. The Ace is always low.
            </>,
            <>
              <strong>Satz:</strong> drei oder vier Karten derselben Zahl. <strong>Folge:</strong>{' '}
              drei oder mehr hintereinander in einer Farbe. Das Ass ist immer niedrig.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            'Take the open card or draw a hidden one. Then throw one away, but not the open card you took.',
            'Nimm die offene Karte oder zieh eine verdeckte. Dann wirf eine ab, aber nicht die offene, die du gerade genommen hast.',
          )}
        </p>
        <p>
          {t(
            'At the very start each player may take the first open card or leave it. If both leave it, the first one draws.',
            'Zu Beginn dürft ihr beide die erste offene Karte nehmen oder liegen lassen. Verzichtet ihr beide, zieht die Person, die angefangen hat.',
          )}
        </p>
      </Part>
      <Part title={t('Knocking', 'Klopfen')}>
        <p>
          {t(
            'With 10 or less deadwood you may knock when you throw a card away. Ace counts 1, court cards 10. The other player may add cards to your melds.',
            'Mit höchstens 10 Restpunkten darfst du klopfen, wenn du eine Karte abwirfst. Das Ass zählt 1, Bildkarten 10. Die andere Seite darf Karten an deine Kombinationen anlegen.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Knock:</strong> you get the difference in deadwood.
            </>,
            <>
              <strong>Klopfen:</strong> Du bekommst die Differenz der Restpunkte.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Gin:</strong> no deadwood at all. You get all of theirs plus 20, and nothing
              can be added.
            </>,
            <>
              <strong>Gin:</strong> gar keine Restpunkte. Du bekommst alle von der anderen Seite
              plus 20, und nichts darf angelegt werden.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Undercut:</strong> they have as little as you or less. They get the difference
              plus 10.
            </>,
            <>
              <strong>Unterboten:</strong> Die andere Seite hat höchstens so viele wie du. Sie
              bekommt die Differenz plus 10.
            </>,
          )}
        </p>
        <p>
          {t(
            'With two hidden cards left and no knock, the hand does not count.',
            'Sind nur noch zwei verdeckte Karten da und niemand hat geklopft, zählt die Runde nicht.',
          )}
        </p>
      </Part>
      <Part title={t('Winning', 'Gewinnen')}>
        <p>
          {t(
            'The game ends at 100 points. The winner gets 100 more, or 200 if the others have nothing. Each hand you won adds 20.',
            'Das Spiel endet bei 100 Punkten. Wer gewinnt, bekommt 100 Punkte dazu, bei null Punkten auf der Gegenseite sogar 200. Jede gewonnene Runde bringt 20 dazu.',
          )}
        </p>
      </Part>
      <Part title={t('Variants', 'Varianten')}>
        <p>
          {t(
            'The rules above are the standard game. You can add these variants before you deal, with two or three players. Teams have rules of their own.',
            'Bis hierhin steht das Standardspiel. Diese Varianten kannst du vor dem Austeilen dazunehmen, zu zweit oder zu dritt. Im Team gelten eigene Regeln.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Oklahoma:</strong> the first open card sets the limit for knocking. If it is a
              spade, the hand counts double. You play to 150. If you like, an Ace asks for gin, and
              an undercut counts as two hands won, a gin as three, for a spade even as three and
              five.
            </>,
            <>
              <strong>Oklahoma:</strong> Die erste offene Karte setzt die Grenze zum Klopfen. Ist
              sie Pik, zählt die Runde doppelt. Gespielt wird bis 150. Auf Wunsch verlangt ein Ass
              einen Gin. Auf Wunsch zählt Unterbieten wie zwei gewonnene Runden und ein Gin wie
              drei, bei Pik sogar wie drei und fünf.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Bonus points:</strong> 25 for gin and 20 for an undercut, or 25 for gin,
              undercut and every hand you won.
            </>,
            <>
              <strong>Bonuspunkte:</strong> 25 für Gin und 20 fürs Unterbieten, oder je 25 für Gin,
              Unterbieten und jede gewonnene Runde.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Who deals (two players):</strong> normally the winner of a hand deals the
              next. It can also be the loser, or you take turns.
            </>,
            <>
              <strong>Wer gibt (zu zweit):</strong> Normalerweise gibt, wer die Runde gewonnen hat.
              Es kann auch die andere Seite sein, oder ihr wechselt euch ab.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Begin with eleven (not in Oklahoma):</strong> no card is turned over. Whoever
              begins gets eleven cards and discards one.
            </>,
            <>
              <strong>Start mit elf Karten (nicht bei Oklahoma):</strong> Es gibt keine offene
              Karte. Wer beginnt, bekommt elf Karten und wirft eine ab.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Throw it back:</strong> you may discard the open card you just took. The other
              player may then only take it to knock.
            </>,
            <>
              <strong>Zurückwerfen:</strong> Du darfst die offene Karte, die du gerade genommen
              hast, wieder abwerfen. Die andere Seite darf sie dann nur nehmen, um zu klopfen.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Last chance:</strong> with two hidden cards left, the last discard may still
              be taken to knock at once.
            </>,
            <>
              <strong>Letzte Chance:</strong> Sind nur noch zwei verdeckte Karten da, darf die
              letzte Ablage noch genommen werden, um sofort zu klopfen.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Shutout:</strong> if the others have no points at all, the whole score of the
              winner doubles, not only the 100 for the game.
            </>,
            <>
              <strong>Zu null:</strong> Haben die anderen gar keine Punkte, verdoppelt sich die
              ganze Siegsumme, nicht nur die 100 für das Spiel.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Three players', 'Zu dritt')}>
        <p>
          {t(
            'Two play, one waits and deals. Whoever loses the hand has to wait next.',
            'Zwei spielen, die dritte Person gibt und setzt aus. Wer die Runde verliert, setzt als Nächstes aus.',
          )}
        </p>
      </Part>
      <Part title={t('Four players', 'Zu viert')}>
        <p>
          {t(
            'Two teams, and partners sit across from each other. Everyone plays a hand of their own against one of the other team, both hands at the same time. The opponents change with every deal.',
            'Im Team sitzt ihr euch gegenüber. Ihr spielt gleichzeitig je eine Hand gegen das andere Team. Die Paarungen wechseln mit jeder Runde.',
          )}
        </p>
        <p>
          {t(
            'If both partners win, their team gets the points of both. If each team wins a hand, the better one gets the difference. The first team with 125 points wins.',
            'Gewinnt ein Team beide Hände, bekommt es die Punkte aus beiden. Gewinnt jedes Team eine Hand, bekommt das bessere die Differenz. Das erste Team mit 125 Punkten gewinnt.',
          )}
        </p>
        <p>
          {t(
            'After a knock, the game always adds cards to melds for you in the best way, so partners need not discuss it.',
            'Nach dem Klopfen legt das Spiel für euch bestmöglich an. Ihr müsst euch im Team nicht beraten.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Gin Rummy goes back to Elwood T. Baker, New York, 1909. Rules after pagat.com.',
            'Gin Rummy geht auf Elwood T. Baker zurück, New York, 1909. Regeln nach pagat.com.',
          )}
        </p>
      </Part>
    </>
  )
}

export function CollapsiRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t('Be the last one who can still move.', 'Du gewinnst, wenn nur du noch ziehen kannst.')}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            'Walk exactly as many steps as the number you stand on, up, down, left or right. You may turn corners.',
            'Geh genau so viele Schritte, wie auf deinem Stein steht, nach oben, unten, links oder rechts. Du darfst abbiegen.',
          )}
        </p>
        <p>
          {t(
            'Over the edge you come back on the other side. You may step on each stone only once in a move. The one you start from already counts, so you can’t come back to it.',
            'Über den Rand kommst du auf der anderen Seite wieder heraus. Jeden Stein darfst du pro Zug nur einmal betreten. Auch dein Startstein zählt schon mit, du kommst also nicht auf ihn zurück.',
          )}
        </p>
        <p>
          {t(
            'You may walk over a stone with another player on it, but not stop there.',
            'Über den Stein einer anderen Figur darfst du laufen, aber nicht darauf stehen bleiben.',
          )}
        </p>
        <p>
          {t(
            'The stone you left collapses. From then on it blocks the way.',
            'Der Stein, den du verlassen hast, stürzt ein. Von da an versperrt er den Weg.',
          )}
        </p>
        <p>
          {t(
            'Tap the pawn of somebody else to see where it could go now.',
            'Tippe auf eine andere Figur, dann siehst du, wohin sie jetzt gehen könnte.',
          )}
        </p>
        <p>
          {t(
            'You begin on a Jack, which counts as 1. Against the computer, chance decides who goes first. With friends you take turns.',
            'Du beginnst auf einem Buben, der als 1 zählt. Gegen den Computer entscheidet der Zufall, wer anfängt. Mit Freunden wechselt ihr euch ab.',
          )}
        </p>
      </Part>
      <Part title={t('Boards', 'Bretter')}>
        <p>
          {t(
            <>
              <strong>Small:</strong> 4 × 4, for two players.
            </>,
            <>
              <strong>Klein:</strong> 4 × 4, für zwei Personen.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Big:</strong> 6 × 6, for two to four.
            </>,
            <>
              <strong>Groß:</strong> 6 × 6, für zwei bis vier.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Variants', 'Varianten')}>
        <p>
          {t(
            <>
              <strong>Sliding stones:</strong> after your move, slide the row or column you stand in
              by one.
            </>,
            <>
              <strong>Rutschende Steine:</strong> Nach deinem Zug schiebst du die Reihe oder Spalte,
              in der du stehst, um eins.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Free start:</strong> all Jacks collapse, and everyone chooses a stone to begin
              on.
            </>,
            <>
              <strong>Freier Start:</strong> Alle Buben stürzen ein. Danach wählen alle ihren
              Startstein.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Match:</strong> two players count the stones still standing after each round,
              and the first with {TARGET} points wins. Three or four play one round for each player.
              The first one out gets nothing, the next one point, and so on.
            </>,
            <>
              <strong>Partie:</strong> Zu zweit zählt ihr nach jeder Runde die Steine, die noch
              stehen, und wer zuerst {TARGET} Punkte hat, gewinnt. Zu dritt oder viert spielt ihr
              eine Runde pro Person. Wer zuerst ausscheidet, bekommt nichts. Danach gibt es einen
              Punkt, dann zwei und so weiter.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Collapsi is a game by Mark S. Ball, from Riffle Shuffle & Roll.',
            'Collapsi ist ein Spiel von Mark S. Ball von Riffle Shuffle & Roll.',
          )}
        </p>
      </Part>
    </>
  )
}

export function DuelsRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Everyone has a hero and a deck of 52 cards. The deck is your life. Every hit moves its top cards to your wounds. Once you need a card and have none left, you lose.',
            'Beide Seiten haben je einen Helden und ein Deck aus 52 Karten. Das Deck ist dein Leben. Jeder Treffer legt seine obersten Karten zu deinen Wunden. Brauchst du eine Karte und hast keine mehr, verlierst du.',
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            'Two actions, and whoever begins has only one in the first turn. Then you draw back up to five cards.',
            'Zwei Aktionen, und wer beginnt, hat im ersten Zug nur eine. Danach ziehst du wieder auf fünf Karten auf.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Lay cards</strong> at one of your four abilities. They must fit together
              there: one suit, one number, in a row or a full house. An ace is next to a King or a
              2.
            </>,
            <>
              <strong>Karten anlegen</strong> an eine deiner vier Fähigkeiten. Sie müssen dort
              zusammenpassen: eine Farbe, eine Zahl, eine Folge oder ein Full House. Ein Ass liegt
              neben einem König oder einer 2.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Use</strong> the ability at once if the number of its cards is right, or wait
              and add more in another action. A full ability has to be used. Its cards are thrown
              away.
            </>,
            <>
              <strong>Einsetzen:</strong> Nutze die Fähigkeit sofort, wenn die Zahl ihrer Karten
              stimmt, oder warte und lege mit einer weiteren Aktion mehr dazu. Eine volle Fähigkeit
              musst du einsetzen. Ihre Karten werden abgeworfen.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Save for a level:</strong> lay any cards beside it, in one action or in
              several. Once they add up to the number on your sheet, you reach it. An ace counts 1,
              a Jack 11, a Queen 12 and a King 13. The cards leave the game, and what you get lasts
              for the whole duel.
            </>,
            <>
              <strong>Für eine Stufe sparen:</strong> Leg beliebige Karten zur Seite, in einer
              Aktion oder in mehreren. Ergeben sie zusammen die Zahl auf deinem Bogen, erreichst du
              sie. Ein Ass zählt 1, ein Bube 11, eine Dame 12 und ein König 13. Die Karten verlassen
              das Spiel, und was du bekommst, gilt für das ganze Duell.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Throw an item:</strong> any card, for what its suit does.
            </>,
            <>
              <strong>Gegenstand werfen:</strong> eine beliebige Karte, für die Wirkung ihrer Farbe.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Items', 'Gegenstände')}>
        <SuitRule suit="clubs">
          {t(
            'a bomb. Destroys a card at an ability of the other side, or a random one in their hand. It cannot break a row.',
            'eine Bombe. Zerstört eine Karte an einer gegnerischen Fähigkeit oder eine zufällige auf der gegnerischen Hand. Eine Folge kann sie nicht unterbrechen.',
          )}
        </SuitRule>
        <SuitRule suit="spades">
          {t(
            'a cloak. Another card goes to an ability face down and counts as whatever you need.',
            'ein Umhang. Eine andere Karte kommt verdeckt an eine Fähigkeit und zählt als das, was du brauchst.',
          )}
        </SuitRule>
        <SuitRule suit="hearts">
          {t(
            'a potion. Your top wound comes back into your hand or straight to an ability.',
            'ein Trank. Deine oberste Wunde kommt zurück auf die Hand oder direkt an eine Fähigkeit.',
          )}
        </SuitRule>
        <SuitRule suit="diamonds">
          {t(
            'a crystal. Throw away as many cards as you like and fill your hand again.',
            'ein Kristall. Wirf so viele Karten ab, wie du willst, und füll deine Hand wieder auf.',
          )}
        </SuitRule>
      </Part>
      <Part title={t('Being hit', 'Getroffen werden')}>
        <p>
          {t(
            'You can defend once against each hit, with the cards that your hero needs for it. What they do not stop goes from your deck to your wounds. An empty deck is made again from the cards you have used.',
            'Gegen jeden Treffer kannst du dich einmal wehren, mit den Karten, die dein Held dafür braucht. Was sie nicht stoppen, geht von deinem Deck zu deinen Wunden. Ein leeres Deck entsteht neu aus den Karten, die du benutzt hast.',
          )}
        </p>
        <p>
          {t(
            'Healing puts your top wounds back among the cards you have used, so they can be drawn again.',
            'Heilen legt deine obersten Wunden zu den benutzten Karten zurück. So kannst du sie wieder ziehen.',
          )}
        </p>
      </Part>
      <Part title={t('Against the Nemesis', 'Gegen die Nemesis')}>
        <p>
          {t(
            'The Nemesis is an automaton for playing alone. It decides nothing and always follows these steps.',
            'Die Nemesis ist ein Automat für das Spiel allein. Sie entscheidet nichts und folgt immer diesen Schritten.',
          )}
        </p>
        <p>
          {t(
            'The Nemesis has an ability for every suit. It shows its hand and lays every card down at once. Then its abilities work from left to right, if the number of cards is right.',
            'Die Nemesis hat für jede Farbe eine Fähigkeit. Sie zeigt ihre Hand und legt alle Karten auf einmal an. Dann wirken ihre Fähigkeiten von links nach rechts, wenn die Anzahl der Karten stimmt.',
          )}
        </p>
        <p>
          {t(
            'Its court cards wait for a new level: two for the first one, then three each. It defends with its lowest cards and never uses more than it needs.',
            'Ihre Bildkarten warten auf eine neue Stufe: zwei für die erste, danach je drei. Sie wehrt sich mit ihren niedrigsten Karten und nutzt nie mehr, als sie braucht.',
          )}
        </p>
        <p>
          {t(
            'You always begin, with two actions. A stronger Nemesis starts with two, five or eight court cards, so with one, two or all three levels.',
            'Du beginnst immer, mit zwei Aktionen. Eine stärkere Nemesis startet mit zwei, fünf oder acht Bildkarten, also mit einer, zwei oder allen drei Stufen.',
          )}
        </p>
      </Part>
      <Part title={t('About the heroes', 'Über die Helden')}>
        <p>
          {t(
            <>
              The rules are by Matthew Dunstan and Rory Muldoon. The six heroes here are our own.
              The original ones are printed sheets that you can buy from{' '}
              <a
                href="https://www.postmarkgames.com/52-duels"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center font-bold underline decoration-paper/50 underline-offset-4 hover:decoration-current"
              >
                Postmark Games
              </a>
              .
            </>,
            <>
              Die Regeln sind von Matthew Dunstan und Rory Muldoon. Die sechs Helden hier sind
              unsere eigenen. Die Originale bekommst du als Druckbögen bei{' '}
              <a
                href="https://www.postmarkgames.com/52-duels"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center font-bold underline decoration-paper/50 underline-offset-4 hover:decoration-current"
              >
                Postmark Games
              </a>
              .
            </>,
          )}
        </p>
      </Part>
    </>
  )
}
