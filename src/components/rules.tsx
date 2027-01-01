import type { ReactNode } from 'react'

import type { GameId } from '#/games/catalog'
import { t } from '#/lib/language'

import {
  CollapsiRules,
  CrownRules,
  CuttleRules,
  Duel52Rules,
  DuelsRules,
  GinRules,
} from './rules-duels'
import { InfernoRules } from './rules-inferno'
import { Part, SuitRule } from './rules-parts'
import { CaptureRules, DeadRules, EmissaryRules, TreasureRules } from './rules-solo'

function RegicideRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Defeat four Jacks, four Queens and four Kings, in that order. If anyone can’t pay for a hit, everyone loses.',
            'Besiegt vier Buben, vier Damen und vier Könige, in dieser Reihenfolge. Kann jemand einen Treffer nicht bezahlen, verlieren alle.',
          )}
        </p>
      </Part>
      <Part title={t('Your turn', 'Dein Zug')}>
        <p>
          {t(
            'Play a card. Its number sets your attack strength. Its suit adds a power:',
            'Spiel eine Karte. Ihre Zahl bestimmt, wie stark du angreifst. Ihre Farbe gibt dir eine Kraft:',
          )}
        </p>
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
            'Ein Gegner ist gegen die Kraft seiner eigenen Farbe immun. Der Schaden zählt trotzdem.',
          )}
        </p>
        <p>
          {t(
            'If the enemy survives, it hits back. Discard cards worth its attack or more.',
            'Steht der Gegner noch, schlägt er zurück. Lege Karten ab, die mindestens so viel wert sind wie sein Angriff.',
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
            'Bring an enemy to exactly 0 and it joins you on top of the tavern. In your hand royals count 10, 15 and 20.',
            'Bringst du einen Gegner auf genau 0, wechselt er auf deine Seite und liegt oben auf der Taverne. Auf der Hand zählen Bube, Dame und König 10, 15 und 20.',
          )}
        </p>
        <p>
          {t(
            'Whoever defeats an enemy takes no hit and plays again.',
            'Wer einen Gegner besiegt, bekommt keinen Treffer und spielt gleich noch einmal.',
          )}
        </p>
      </Part>
      <Part title={t('Playing several cards', 'Mehrere Karten spielen')}>
        <p>
          {t(
            'Two to four cards of the same number, if they add up to 10 or less.',
            'Zwei bis vier Karten mit derselben Zahl, wenn sie zusammen höchstens 10 ergeben.',
          )}
        </p>
        <p>
          {t(
            'An ace is an animal companion: it adds 1 and its suit to one other card.',
            'Ein Ass ist ein Tiergefährte: Es gibt einer anderen Karte 1 und seine Farbe dazu.',
          )}
        </p>
      </Part>
      <Part title={t('Alone', 'Allein')}>
        <p>
          {t(
            'You hold 8 cards and two Jesters. A Jester discards your hand and refills it to 8, before you play or before you take a hit. You cannot yield. Winning without a Jester is gold, with one silver, with two bronze.',
            'Du hast 8 Karten auf der Hand und zwei Narren. Ein Narr legt deine Hand ab und gibt dir 8 neue Karten, bevor du spielst oder bevor du einen Treffer bezahlst. Passen kannst du nicht. Ein Sieg ohne Narren ist Gold, mit einem Silber, mit zweien Bronze.',
          )}
        </p>
      </Part>
      <Part title={t('Together', 'Zusammen')}>
        <p>
          {t(
            'Your hand limit is 7 cards with two players, 6 with three and 5 with four. You may yield: skip your attack and only take the hit, unless everyone else yielded on their last turn.',
            'Zu zweit hast du bis zu 7 Handkarten, zu dritt 6 und zu viert 5. Du darfst passen: Dann greifst du nicht an und bezahlst nur den Treffer. Das geht nicht, wenn alle anderen in ihrem letzten Zug gepasst haben.',
          )}
        </p>
        <p>
          {t(
            'With three players there is one Jester in the deck, with four there are two. A Jester ends the enemy’s immunity, skips its hit, and you choose who goes next.',
            'Zu dritt liegt ein Narr im Deck, zu viert sind es zwei. Ein Narr beendet die Immunität des Gegners, lässt seinen Treffer ausfallen, und du bestimmst, wer als Nächstes dran ist.',
          )}
        </p>
        <p>
          {t(
            'Do not tell each other which cards you hold.',
            'Verratet euch nicht, welche Karten ihr habt.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Regicide is a game by Paul Abrahams, Luke Badger and Andy Richdale.',
            'Regicide ist ein Spiel von Paul Abrahams, Luke Badger und Andy Richdale.',
          )}
        </p>
      </Part>
    </>
  )
}

function ScoundrelRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'Get through all 44 cards of the dungeon alive. You start with 20 health.',
            'Komm lebend durch alle 44 Karten des Dungeons. Du beginnst mit 20 Leben.',
          )}
        </p>
      </Part>
      <Part title={t('A room', 'Ein Raum')}>
        <p>
          {t(
            'Four cards lie open. Face three of them, one at a time and in any order. The fourth stays for the next room.',
            'Vier Karten liegen offen. Stell dich dreien davon nacheinander. Du wählst die Reihenfolge. Die vierte bleibt für den nächsten Raum.',
          )}
        </p>
        <p>
          {t(
            'You may avoid a whole room before you touch it, but never two in a row.',
            'Du darfst einen ganzen Raum auslassen, solange du dich noch keiner Karte gestellt hast, aber nie zwei hintereinander.',
          )}
        </p>
      </Part>
      <Part title={t('Cards', 'Karten')}>
        <SuitRule suit="spades">
          {t(
            'monsters. Jack is 11, Queen 12, King 13 and Ace 14.',
            'Monster. Der Bube zählt 11, die Dame 12, der König 13 und das Ass 14.',
          )}
        </SuitRule>
        <SuitRule suit="clubs">{t('monsters as well.', 'ebenfalls Monster.')}</SuitRule>
        <SuitRule suit="diamonds">
          {t('weapons. A new one replaces the old one.', 'Waffen. Eine neue ersetzt die alte.')}
        </SuitRule>
        <SuitRule suit="hearts">
          {t(
            'potions. Only the first potion in a room heals, and never above 20.',
            'Tränke. Nur der erste Trank in einem Raum heilt, und nie über 20.',
          )}
        </SuitRule>
      </Part>
      <Part title={t('Fighting', 'Kämpfen')}>
        <p>
          {t(
            'Bare hands: you lose the monster’s full strength.',
            'Mit bloßen Händen verlierst du so viel Leben, wie das Monster stark ist.',
          )}
        </p>
        <p>
          {t(
            'With a weapon: it blocks as much as its number, and you only lose what is left.',
            'Mit einer Waffe: Sie fängt so viel ab, wie ihre Zahl sagt. Nur den Rest verlierst du.',
          )}
        </p>
        <p>
          {t(
            'A used weapon wears down. From then on it only hits monsters weaker than the last one it killed.',
            'Eine benutzte Waffe nutzt sich ab. Sie trifft dann nur noch Monster, die schwächer sind als das letzte, das sie besiegt hat.',
          )}
        </p>
      </Part>
      <Part title={t('Score', 'Punkte')}>
        <p>
          {t(
            'Alive: your health, plus the last potion if you end on 20. Dead: minus all monsters left in the dungeon.',
            'Überlebt: dein Leben, plus der letzte Trank, wenn du mit 20 endest. Gestorben: minus alle Monster, die noch im Dungeon sind.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Scoundrel is a game by Zach Gage and Kurt Bieg, 2011.',
            'Scoundrel ist ein Spiel von Zach Gage und Kurt Bieg, 2011.',
          )}
        </p>
      </Part>
    </>
  )
}

function LoopRules() {
  return (
    <>
      <Part title={t('Goal', 'Ziel')}>
        <p>
          {t(
            'The deck is a temple in the shape of a ring. You stand on its top card. Loot all four aces, then land on the exit. Every card you carry out is one point.',
            'Das Deck ist ein Tempel in Form eines Rings. Du stehst auf der obersten Karte. Hol dir alle vier Asse und lande dann auf dem Ausgang. Jede Karte, die du hinausträgst, ist ein Punkt.',
          )}
        </p>
      </Part>
      <Part title={t('Your moves', 'Deine Züge')}>
        <p>
          {t(
            <>
              <strong>Look around:</strong> if your room is face down, open it and the next one.
            </>,
            <>
              <strong>Umsehen:</strong> Ist dein Raum verdeckt, decke ihn und den nächsten auf.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Walk:</strong> use an open number from your room or the next one and walk
              exactly that many rooms. You always walk forward, and the ring closes behind you.
            </>,
            <>
              <strong>Gehen:</strong> Nimm eine offene Zahl aus deinem Raum oder dem nächsten und
              geh genau so viele Räume weit. Du gehst immer vorwärts, und hinter dir schließt sich
              der Ring.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Mark:</strong> take the open number you stand on into your notes. You have
              room for three.
            </>,
            <>
              <strong>Merken:</strong> Nimm die offene Zahl, auf der du stehst, in deine Notizen.
              Dort ist Platz für drei.
            </>,
          )}
        </p>
        <p>
          {t(
            <>
              <strong>Put back:</strong> lay a note back on top. The rooms ahead shift by one. Each
              note also lies, very small, on the room where it would take you.
            </>,
            <>
              <strong>Zurücklegen:</strong> Lege eine Notiz wieder nach oben. Die Räume vor dir
              rücken um einen weiter. Jede Notiz liegt auch ganz klein auf dem Raum, zu dem sie dich
              bringen würde.
            </>,
          )}
        </p>
      </Part>
      <Part title={t('Where you land', 'Wo du landest')}>
        <p>{t('Face down: nothing happens.', 'Verdeckt: Nichts passiert.')}</p>
        <p>
          {t(
            'Open number or ace: you loot it, and it leaves the temple.',
            'Offene Zahl oder Ass: Du nimmst die Karte als Beute, und sie verlässt den Tempel.',
          )}
        </p>
        <p>
          {t(
            'Open Jack, Queen or King: a trap. The raid is over.',
            'Offener Bube, Dame oder König: eine Falle. Der Raubzug ist vorbei.',
          )}
        </p>
        <p>
          {t(
            'Open exit: with all four aces you escape.',
            'Offener Ausgang: Mit allen vier Assen entkommst du.',
          )}
        </p>
        <p>
          {t(
            'If no move is left, you are lost in the temple.',
            'Ist kein Zug mehr möglich, hast du dich im Tempel verirrt.',
          )}
        </p>
      </Part>
      <Part title={t('Origin', 'Herkunft')}>
        <p>
          {t(
            'Loot the Loop is a game by Wilhelm Su.',
            'Loot the Loop ist ein Spiel von Wilhelm Su.',
          )}
        </p>
      </Part>
    </>
  )
}

const RULES: Record<GameId, () => ReactNode> = {
  regicide: RegicideRules,
  inferno: InfernoRules,
  scoundrel: ScoundrelRules,
  loop: LoopRules,
  gin: GinRules,
  cuttle: CuttleRules,
  duel52: Duel52Rules,
  crown: CrownRules,
  duels: DuelsRules,
  treasure: TreasureRules,
  capture: CaptureRules,
  emissary: EmissaryRules,
  dead: DeadRules,
  collapsi: CollapsiRules,
}
export function Rules({ game }: { game: GameId }) {
  const Text = RULES[game]
  return <Text />
}
