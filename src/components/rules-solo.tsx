import { t } from '#/lib/language'

import { Part, SuitRule } from './rules-parts'

export function CaptureRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Bring all four aces and all twelve court cards to your side, until no beast is left at all. If one of these sixteen is lost for good, the hunt is over.',
            'Bring alle vier Asse und alle zwölf Bildkarten auf deine Seite, bis kein Wesen mehr übrig ist. Geht eine dieser sechzehn endgültig verloren, ist die Jagd vorbei.',
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            <>
              <strong>Throw away:</strong> discard as many cards as you like, then refill your hand
              to four. Your first hand is already full.
            </>,
            <>
              <strong>Abwerfen:</strong> Leg beliebig viele Handkarten ab. Füll deine Hand wieder
              auf vier Karten auf. Deine erste Hand ist schon voll.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Act:</strong> choose one of the three moves below. Then the row moves up and
              fills again.
            </>,
            <>
              <strong>Handeln:</strong> Wähle einen der drei Züge unten. Danach rückt die Reihe auf
              und füllt sich wieder.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Capture', 'Fangen')}>
        <p>
          {t(
            'Spend cards of the beast’s own suit that add up to its strength or more. The beast and your cards go to your discard pile, so it fights for you later.',
            'Gib Karten in der Farbe des Wesens aus, die zusammen mindestens so stark sind wie es. Das Wesen und deine Karten kommen auf deinen Ablagestapel, also kämpft es später für dich.',
          )}
        </p>
        <p>
          {t(
            'Numbers count as printed, Jack 11, Queen 12, King 13 and Ace 14.',
            'Zahlenkarten zählen ihren aufgedruckten Wert, Buben 11, Damen 12, Könige 13 und Asse 14.',
          )}
        </p>
        <p>
          {t(
            'A Joker counts as much as your best card of that suit in hand. Without such a card it is worth nothing.',
            'Ein Joker zählt so viel wie deine beste Handkarte in dieser Farbe. Ohne eine solche Karte ist er nichts wert.',
          )}
        </p>
      </Part>
      <Part title={t('Yield', 'Ziehen lassen')}>
        <p>
          {t(
            'Give one card from your hand to the beast in front. Both are lost for good. If either is an ace or a court card, you lose the game.',
            'Gib eine Handkarte an das vorderste Wesen. Beide sind endgültig verloren. Ist eine davon ein Ass oder eine Bildkarte, verlierst du das Spiel.',
          )}
        </p>
      </Part>
      <Part title={t('Drive away', 'Vertreiben')}>
        <p>
          {t(
            'Lose two hand cards for good, and any beast of the row goes back under its pile. Aces and court cards cannot be given.',
            'Opfere endgültig zwei Handkarten, und ein beliebiges Wesen der Reihe kommt wieder unter den Stapel. Asse und Bildkarten kannst du nicht opfern.',
          )}
        </p>
      </Part>
      <Part title={t('Your deck', 'Dein Deck')}>
        <p>
          {t(
            'You begin with every 2, 3 and 4 and two Jokers. When your deck is empty, your discard pile is shuffled and becomes the new one.',
            'Du beginnst mit allen 2, 3 und 4 und zwei Jokern. Ist dein Deck leer, wird dein Ablagestapel gemischt und bildet das neue.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Card Capture is a game by Lucas Gentry, 2018.',
            'Card Capture ist ein Spiel von Lucas Gentry, 2018.',
          )}
        </p>
      </Part>
    </>
  )
}

export function EmissaryRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Win the support of eight rulers. The first one wants exactly one won debate, the second two, and so on up to eight. You choose the order.',
            'Gewinne die Unterstützung von acht Herrschern. Der erste will genau eine gewonnene Debatte, der zweite zwei, und so weiter bis acht. Die Reihenfolge wählst du.',
          )}
        </p>
      </Part>
      <Part title={t('A visit', 'Ein Besuch')}>
        <p>
          {t(
            'Look at your eight cards and choose a court. The suit of its ruler is trump. You debate until your hand is empty.',
            'Sieh dir deine acht Karten an und wähle einen Hof. Die Farbe seines Herrschers ist Trumpf. Ihr debattiert, bis deine Hand leer ist.',
          )}
        </p>
        <p>
          {t(
            'If you have won exactly as many debates as the ruler wants, you get their support, and eight new cards. One too many or too few ends the journey.',
            'Hast du genau so viele Debatten gewonnen, wie der Herrscher will, steht er dir bei, und du bekommst acht neue Karten. Eine zu viel oder zu wenig beendet die Reise.',
          )}
        </p>
      </Part>
      <Part title={t('A debate', 'Eine Debatte')}>
        <p>
          {t(
            'The top card of the deck is the topic. Answer with a card of the same suit if you can.',
            'Die oberste Karte des Decks ist das Thema. Antworte mit einer Karte derselben Farbe, wenn du kannst.',
          )}
        </p>
        <p>
          {t(
            'A higher card of the same suit wins. A trump wins against every other suit. Anything else loses. Cards run from Ace, the lowest, to 8.',
            'Eine höhere Karte derselben Farbe gewinnt. Ein Trumpf gewinnt gegen jede andere Farbe. Alles andere verliert. Die Karten gehen vom Ass, der niedrigsten, bis zur 8.',
          )}
        </p>
      </Part>
      <Part title={t('Your advisors', 'Deine Berater')}>
        <p>
          {t(
            'Between two debates each advisor helps once per court:',
            'Zwischen zwei Debatten hilft jeder Berater einmal pro Hof:',
          )}
        </p>
        <SuitRule suit="clubs">
          {t(
            'draw one card for each club in your hand.',
            'Zieh für jedes Kreuz auf deiner Hand eine Karte.',
          )}
        </SuitRule>
        <SuitRule suit="diamonds">
          {t('draw two cards, then throw two away.', 'Zieh zwei Karten, dann wirf zwei ab.')}
        </SuitRule>
        <SuitRule suit="hearts">
          {t('throw away every trump in your hand.', 'Wirf jeden Trumpf aus deiner Hand ab.')}
        </SuitRule>
        <SuitRule suit="spades">
          {t(
            'swap this ruler with one you have not visited. The number of the seat stays.',
            'Tausche diesen Herrscher gegen einen, den du noch nicht besucht hast. Die Zahl des Platzes bleibt.',
          )}
        </SuitRule>
        <p>
          {t(
            'More cards in your hand also mean more debates.',
            'Mehr Karten auf der Hand bedeuten auch mehr Debatten.',
          )}
        </p>
      </Part>
      <Part title={t('Rulers who support you', 'Herrscher, die dir beistehen')}>
        <p>
          {t(
            'Each of them can use the power of their own suit for you, but only once in the whole game.',
            'Jeder von ihnen kann die Kraft seiner Farbe für dich einsetzen, aber nur einmal im ganzen Spiel.',
          )}
        </p>
      </Part>
      <Part title={t('Score', 'Punkte')}>
        <p>
          {t(
            'Two points for each kingdom, minus one for each ruler you have asked for help.',
            'Zwei Punkte für jedes Königreich, minus einen für jeden Herrscher, den du um Hilfe gebeten hast.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'The Emissary is a game by Wilhelm Su, from his Isaludo collection.',
            'The Emissary ist ein Spiel von Wilhelm Su aus seiner Isaludo-Sammlung.',
          )}
        </p>
      </Part>
    </>
  )
}

export function TreasureRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Dig out all thirteen diamonds and come back to the surface. You have thirteen spades to do it.',
            'Grabe alle dreizehn Karokarten aus und komm wieder an die Oberfläche. Dafür hast du dreizehn Spaten.',
          )}
        </p>
      </Part>
      <Part title={t('The ground', 'Der Boden')}>
        <p>
          {t(
            'The first row is open. The first two rows hold only soil and rock. Diamonds and the two traps hide from the third row down, but never a trap in the two lowest corners.',
            'Die erste Reihe liegt offen. In den ersten zwei Reihen gibt es nur Erde und Fels. Ab der dritten Reihe liegen die Karokarten und die zwei Fallen, in den beiden untersten Ecken aber nie eine Falle.',
          )}
        </p>
        <SuitRule suit="clubs">
          {t('soil. Clearing it is free.', 'Erde. Wegräumen kostet nichts.')}
        </SuitRule>
        <SuitRule suit="hearts">
          {t(
            'rock. Clearing it costs a spade, and so does turning it over.',
            'Fels. Wegräumen kostet einen Spaten, und ihn aufzudecken auch.',
          )}
        </SuitRule>
        <SuitRule suit="diamonds">
          {t(
            'treasure. Taking it is free. 10 and court cards are worth 10 points, all others 5.',
            'Schätze. Nehmen kostet nichts. Die 10 und die Bildkarten sind 10 Punkte wert, alle anderen 5.',
          )}
        </SuitRule>
        <p>
          {t(
            <>
              <strong>Joker:</strong> a trap. It can never be cleared.
            </>,
            <>
              <strong>Joker:</strong> eine Falle. Sie lässt sich nie wegräumen.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Your moves', 'Deine Züge')}>
        <p>
          {t(
            'You reach every card beside your tunnel or right below the surface.',
            'Du erreichst jede Karte neben deinem Gang oder direkt unter der Oberfläche.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Turn over</strong> a closed card. A rock costs a spade at once, and without
              one you lose. A trap ends the dig.
            </>,
            <>
              <strong>Aufdecken:</strong> eine verdeckte Karte. Ein Fels kostet sofort einen Spaten,
              und ohne Spaten verlierst du. Eine Falle beendet die Grabung.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Clear</strong> an open card and take it with you.
            </>,
            <>
              <strong>Wegräumen:</strong> eine offene Karte, die du mitnimmst.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Probe</strong> for a spade: look at the next two cards in a straight line from
              your tunnel. Rocks you find this way cost nothing yet, and a trap does not go off
              unless two places beside it are already cleared.
            </>,
            <>
              <strong>Sondieren</strong> für einen Spaten: Sieh dir von deinem Gang aus die nächsten
              zwei Karten in gerader Linie an. Fels, den du so findest, kostet noch nichts, und eine
              Falle löst nur aus, wenn neben ihr schon zwei Stellen frei sind.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Fill</strong> for a spade: put the soil you cleared last back into a cleared
              place, or the last rock if you have no soil. If that cuts your tunnel, you choose the
              side you stay on.
            </>,
            <>
              <strong>Zuschütten</strong> für einen Spaten: Lege die zuletzt weggeräumte Erde zurück
              an eine freie Stelle, oder den letzten Fels, wenn du keine Erde hast. Trennt das
              deinen Gang, wählst du die Seite, auf der du bleibst.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Trade</strong> diamonds worth 15 points or more for one spade. They still
              count as found.
            </>,
            <>
              <strong>Tauschen:</strong> Karokarten im Wert von mindestens 15 Punkten gegen einen
              Spaten. Sie zählen weiter als gefunden.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Traps', 'Fallen')}>
        <p>
          {t(
            'An open trap goes off as soon as two places beside it are cleared. Above, below, left and right count, the surface does not.',
            'Eine offene Falle löst aus, sobald zwei Stellen neben ihr frei sind. Oben, unten, links und rechts zählen, die Oberfläche nicht.',
          )}
        </p>
      </Part>
      <Part title={t('Captain’s Skull', 'Der Schädel des Kapitäns')}>
        <p>
          {t(
            'The harder game: the Jack of Hearts becomes the skull, buried below the second row. Clear it like a rock before you leave.',
            'Das schwerere Spiel: Der Herz-Bube wird zum Schädel, vergraben unter der zweiten Reihe. Räume ihn wie einen Fels weg, bevor du gehst.',
          )}
        </p>
      </Part>
      <Part title={t('Score', 'Punkte')}>
        <p>
          {t(
            '100 for coming home, plus the diamonds you still hold, plus 2 for each spade left, minus 15 for each diamond you did not find. The original only knows winning and losing, the score is our own.',
            '100 für die Heimkehr, plus die Karokarten, die du noch hast, plus 2 für jeden übrigen Spaten, minus 15 für jede Karokarte, die du nicht gefunden hast. Im Original gibt es nur Sieg oder Niederlage, die Punkte sind von uns.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Treasure, in Spades is a game by D. Teuber, 2026.',
            'Treasure, in Spades ist ein Spiel von D. Teuber, 2026.',
          )}
        </p>
      </Part>
    </>
  )
}

export function DeadRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Twelve zombies stand around your cabin of nine piles. Beat all of them before your cards run out.',
            'Zwölf Zombies stehen um deine Hütte aus neun Stapeln. Besiege sie alle, bevor dir die Karten ausgehen.',
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            <>
              <strong>Turn over</strong> a zombie, as long as one is face down.
            </>,
            <>
              <strong>Aufdecken:</strong> einen Zombie, solange noch einer verdeckt liegt.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Draw</strong> a card and play it on one of the nine piles. If it fits nowhere,
              or no card is left, you lose.
            </>,
            <>
              <strong>Ziehen:</strong> eine Karte, die du auf einen der neun Stapel spielst. Passt
              sie nirgends, oder ist keine Karte mehr da, verlierst du.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('What fits', 'Was passt')}>
        <p>
          {t(
            'On the same colour, red or black, the card has to be lower. On the other colour it has to be higher. An equal number fits on both.',
            'Rot auf Rot und Schwarz auf Schwarz muss die Karte kleiner sein. Rot auf Schwarz oder umgekehrt muss sie größer sein. Eine gleiche Zahl passt immer.',
          )}
        </p>
        <p>
          {t(
            'A Joker fits everywhere, and everything fits on a Joker.',
            'Ein Joker passt überall, und auf einen Joker passt alles.',
          )}
        </p>
      </Part>
      <Part title={t('Fighting', 'Kämpfen')}>
        <p>
          {t(
            'The pile you play on may stand right beside open zombies. Look at the other two piles in the same line: their top cards attack.',
            'Der Stapel, auf den du spielst, kann direkt neben offenen Zombies liegen. Schau auf die anderen beiden Stapel in derselben Linie: Ihre obersten Karten greifen an.',
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Jack:</strong> the two cards need 10 or more together.
            </>,
            <>
              <strong>Bube:</strong> Die beiden Karten brauchen zusammen mindestens 10.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Queen:</strong> 10 or more, and both of her colour.
            </>,
            <>
              <strong>Dame:</strong> mindestens 10, und beide rot oder schwarz wie sie.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>King:</strong> 10 or more, and both of his suit.
            </>,
            <>
              <strong>König:</strong> mindestens 10, und beide in seiner Farbe.
            </>,
          )}
        </p>
        <p>
          {t(
            'A Joker has any suit but counts nothing. One card beats one zombie. In a corner you choose which one.',
            'Ein Joker hat jede Farbe, zählt aber nichts. Eine Karte besiegt einen Zombie. In einer Ecke wählst du, welchen.',
          )}
        </p>
      </Part>
      <Part title={t('Harder', 'Schwerer')}>
        <p>
          {t(
            'The standard game has two Jokers. One is harder, none is hardest. Your score is the cards left over.',
            'Zum Standardspiel gehören zwei Joker. Mit einem ist es schwerer, ohne am schwersten. Deine Punkte sind die Karten, die übrig bleiben.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Dead Center is a game by Wilhelm Su, from his Isaludo collection. It is based on Gridcannon by Tom Francis.',
            'Dead Center ist ein Spiel von Wilhelm Su aus seiner Isaludo-Sammlung. Es beruht auf Gridcannon von Tom Francis.',
          )}
        </p>
      </Part>
    </>
  )
}
