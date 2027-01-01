import { t } from '#/lib/language'

import { Part, SuitRule } from './rules-parts'

export function InfernoRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Defeat five Jacks, five Queens and five Kings, in that order. If anyone cannot pay for an enemy’s hit, everybody loses.',
            'Besiegt fünf Buben, fünf Damen und fünf Könige, in dieser Reihenfolge. Kann jemand den Treffer eines Gegners nicht bezahlen, verlieren alle.',
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            'Play a card. Its number is your attack, its suit adds a power. The powers work in this order:',
            'Spiele eine Karte. Ihre Zahl ist dein Angriff, ihre Farbe bringt eine Kraft dazu. Die Kräfte wirken in dieser Reihenfolge:',
          )}
        </p>
        <SuitRule suit="stars">
          {t(
            'look at that many cards from the top of the tavern, add one of them to the attack and discard the rest. If you add another star, look again with its number alone.',
            'Sieh dir so viele Karten oben von der Taverne an, nimm eine davon zum Angriff dazu und lege den Rest ab. Ist es wieder ein Stern, siehst du mit dessen Zahl noch einmal nach.',
          )}
        </SuitRule>
        <SuitRule suit="hearts">
          {t(
            'shuffle that many discarded cards back under the tavern.',
            'Mische so viele abgelegte Karten wieder unter die Taverne.',
          )}
        </SuitRule>
        <SuitRule suit="diamonds">
          {t(
            'draw that many cards. In a group everyone draws in turn, up to the hand limit.',
            'Zieh so viele Karten. In der Gruppe ziehen alle reihum, bis zum Handlimit.',
          )}
        </SuitRule>
        <SuitRule suit="clubs">{t('deal double damage.', 'Mach doppelten Schaden.')}</SuitRule>
        <SuitRule suit="spades">
          {t(
            'weaken this enemy’s hits until it falls.',
            'Schwäche die Treffer dieses Gegners, bis er fällt.',
          )}
        </SuitRule>
        <p>
          {t(
            'An enemy ignores the power of its own suit. The damage still counts.',
            'Die Kraft seiner eigenen Farbe wirkt gegen einen Gegner nicht. Der Schaden zählt trotzdem.',
          )}
        </p>
      </Part>
      <Part title={t('The hit', 'Der Treffer')}>
        <p>
          {t(
            'If the enemy stands, it hits back. Discard cards worth its attack or more, but none beyond that.',
            'Steht der Gegner noch, schlägt er zurück. Lege Karten ab, die mindestens so viel wert sind wie sein Angriff, aber keine darüber hinaus.',
          )}
        </p>
        <p>
          {t(
            'Then the top card of the discard pile goes to the enemy, so the one you discard last. It hits harder by that number until it falls. This also happens when nothing had to be paid.',
            'Danach bekommt der Gegner die oberste Karte vom Ablagestapel, also die, die du zuletzt ablegst. Um ihre Zahl trifft er härter, bis er fällt. Das gilt auch, wenn nichts zu bezahlen war.',
          )}
        </p>
        <p>
          {t(
            'With a full hand you can play dead: discard all of it, whatever it is worth.',
            'Mit voller Hand kannst du dich tot stellen: Lege alles ab, egal wie viel es wert ist.',
          )}
        </p>
      </Part>
      <Part title={t('Enemies', 'Gegner')}>
        <p>
          {t(
            'Jack: 20 health, hits for 10. Queen: 30 and 15. King: 40 and 20.',
            'Bube: 20 Leben, trifft für 10. Dame: 30 und 15. König: 40 und 20.',
          )}
        </p>
        <p>
          {t(
            'The royal of stars comes last of its rank. It has 10 more health and is also immune to every suit among the cards it got from you.',
            'Der Stern kommt als Letzter seines Rangs. Er hat 10 Leben mehr und ist auch gegen jede Farbe immun, die unter seinen Karten von euch ist.',
          )}
        </p>
        <p>
          {t(
            'Bring an enemy to exactly 0 and it joins you on top of the tavern. In your hand royals count 10, 15 and 20.',
            'Bringst du einen Gegner auf genau 0, wechselt er auf deine Seite und liegt oben auf der Taverne. Auf der Hand zählen Bube, Dame und König 10, 15 und 20.',
          )}
        </p>
        <p>
          {t(
            'Whoever defeats an enemy takes no hit and plays again. All played cards are discarded. But attacks with a star are banished and never come back.',
            'Wer einen Gegner besiegt, bekommt keinen Treffer und spielt gleich noch einmal. Alle gespielten Karten werden abgelegt. Angriffe mit einem Stern sind aber verbannt und kommen nie zurück.',
          )}
        </p>
      </Part>
      <Part title={t('Playing several cards', 'Mehrere Karten spielen')}>
        <p>
          {t(
            'Cards of the same number, if they add up to 12 or less. Or one card together with an ace, which counts 1. Every suit works with the whole sum.',
            'Karten mit derselben Zahl, wenn sie zusammen höchstens 12 ergeben. Oder eine Karte mit einem Ass, das 1 zählt. Jede Farbe wirkt mit der ganzen Summe.',
          )}
        </p>
      </Part>
      <Part title={t('Playing alone', 'Allein spielen')}>
        <p>
          {t(
            'You hold up to 8 cards. Five helpers from 2 to 6 lie beside the table. Each can join one attack with cards of its number from your hand, up to 12 together.',
            'Du hast bis zu 8 Karten. Fünf Helfer von 2 bis 6 liegen neben dem Tisch. Jeder kann sich einmal einem Angriff mit Handkarten seiner Zahl anschließen, zusammen höchstens 12.',
          )}
        </p>
        <p>
          {t(
            'Two Jesters can each attack once, alone, with 8 as the suit you choose. No enemy is immune to that. Winning without a Jester is gold, with one silver, with both bronze.',
            'Zwei Narren können je einmal allein angreifen, mit 8 als Farbe deiner Wahl. Dagegen ist kein Gegner immun. Ein Sieg ohne Narren ist Gold, mit einem Silber, mit beiden Bronze.',
          )}
        </p>
      </Part>
      <Part title={t('Playing together', 'Zusammen spielen')}>
        <p>
          {t(
            'Two players hold up to 7 cards, three hold 6, four hold 5. Never talk about your cards.',
            'Zu zweit habt ihr bis zu 7 Karten, zu dritt 6, zu viert 5. Redet nie über eure Karten.',
          )}
        </p>
        <p>
          {t(
            'After you attack, the others may add cards of the same number, up to 12 together. Aces cannot be added. Only you take the hit.',
            'Nach deinem Angriff dürfen die anderen Karten mit derselben Zahl dazulegen, zusammen bis 12. Asse gehen nicht. Getroffen wirst nur du.',
          )}
        </p>
        <p>
          {t(
            'One Jester is in the tavern. Play it alone. Then somebody takes it, you included, and attacks at once. No enemy is immune to that attack. A mage cannot add the Jester.',
            'Ein Narr steckt in der Taverne. Spiel ihn allein. Dann nimmt ihn jemand, auch du selbst, und greift sofort an. Gegen diesen Angriff ist kein Gegner immun. Ein Magier kann den Narren nicht dazunehmen.',
          )}
        </p>
        <p>
          {t(
            'Instead of attacking you may yield and only take the hit, unless everyone else yielded on their last turn.',
            'Statt anzugreifen darfst du passen und nur den Treffer einstecken, außer alle anderen haben in ihrem letzten Zug gepasst.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Regicide: Inferno is a game by Badgers from Mars, who also made Regicide. Our pictures are our own.',
            'Regicide: Inferno ist ein Spiel von Badgers from Mars, die auch Regicide gemacht haben. Unsere Bilder sind eigene.',
          )}
        </p>
      </Part>
    </>
  )
}
