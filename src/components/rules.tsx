import type { ReactNode } from 'react'

import { SuitShape, SUIT_GLOW } from '#/components/suit-shape'
import { suitName, type Suit } from '#/games/cards'
import type { GameId } from '#/games/catalog'

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="text-2xl">{title}</h3>
      <div className="mt-2 space-y-2 text-lg">{children}</div>
    </section>
  )
}
function SuitRule({ suit, children }: { suit: Suit; children: ReactNode }) {
  return (
    <p className="flex gap-3">
      <SuitShape suit={suit} className={`mt-0.5 size-6 ${SUIT_GLOW[suit]}`} />
      <span>
        <strong>{suitName(suit)}:</strong> {children}
      </span>
    </p>
  )
}

function RegicideRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Defeat four Jacks, four Queens and four Kings, in that order. If anyone cannot pay for an
          enemy’s hit, everybody loses.
        </p>
      </Part>
      <Part title="Your turn">
        <p>Play a card. Its number is your attack, its suit adds a power:</p>
        <SuitRule suit="hearts">shuffle that many discarded cards back under the tavern.</SuitRule>
        <SuitRule suit="diamonds">
          draw that many cards. In a group everyone draws in turn, up to the hand limit.
        </SuitRule>
        <SuitRule suit="clubs">deal double damage.</SuitRule>
        <SuitRule suit="spades">weaken this enemy’s hits until it falls.</SuitRule>
        <p>An enemy ignores the power of its own suit. The damage still counts.</p>
        <p>If the enemy stands, it hits back. Discard cards worth its attack or more.</p>
      </Part>
      <Part title="Enemies">
        <p>Jack: 20 health, hits for 10. Queen: 30 and 15. King: 40 and 20.</p>
        <p>
          Bring an enemy to exactly 0 and it joins you on top of the tavern. In your hand royals
          count 10, 15 and 20.
        </p>
        <p>Whoever defeats an enemy takes no hit and plays again.</p>
      </Part>
      <Part title="Playing several cards">
        <p>Two to four cards of the same number, if they add up to 10 or less.</p>
        <p>An ace is an animal companion: it adds 1 and its suit to one other card.</p>
      </Part>
      <Part title="Alone">
        <p>
          You hold 8 cards and two Jesters. A Jester discards your hand and refills it to 8, before
          you play or before you take a hit. You cannot yield. Winning without a Jester is gold,
          with one silver, with two bronze.
        </p>
      </Part>
      <Part title="Together">
        <p>
          Two players hold 7 cards, three hold 6 and four hold 5. You may yield: skip your attack
          and only take the hit, unless everyone else yielded on their last turn.
        </p>
        <p>
          With three or four players there are Jesters in the deck. A Jester ends the enemy’s
          immunity, skips its hit, and you choose who goes next.
        </p>
        <p>Do not tell each other which cards you hold.</p>
      </Part>
      <Part title="Origin">
        <p>Regicide is a game by Paul Abrahams, Luke Badger and Andy Richdale.</p>
      </Part>
    </>
  )
}

function ScoundrelRules() {
  return (
    <>
      <Part title="Goal">
        <p>Get through all 44 cards of the dungeon alive. You start with 20 health.</p>
      </Part>
      <Part title="A room">
        <p>
          Four cards lie open. Face three of them, one at a time and in any order. The fourth stays
          for the next room.
        </p>
        <p>You may avoid a whole room before you touch it, but never two in a row.</p>
      </Part>
      <Part title="Cards">
        <SuitRule suit="spades">monsters. Jack is 11, Queen 12, King 13 and Ace 14.</SuitRule>
        <SuitRule suit="clubs">monsters as well.</SuitRule>
        <SuitRule suit="diamonds">weapons. A new one replaces the old one.</SuitRule>
        <SuitRule suit="hearts">
          potions. Only the first potion in a room heals, and never above 20.
        </SuitRule>
      </Part>
      <Part title="Fighting">
        <p>Bare hands: you lose the monster’s full strength.</p>
        <p>With a weapon: you lose only what the monster has more than the weapon.</p>
        <p>
          A used weapon wears down. From then on it only hits monsters weaker than the last one it
          killed.
        </p>
      </Part>
      <Part title="Score">
        <p>
          Alive: your health, plus the last potion if you end on 20. Dead: minus all monsters left
          in the dungeon.
        </p>
      </Part>
      <Part title="Origin">
        <p>Scoundrel is a game by Zach Gage and Kurt Bieg, 2011.</p>
      </Part>
    </>
  )
}

function LoopRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          The deck is a temple in the shape of a ring. You stand on its top card. Loot all four
          aces, then land on the exit. Your score is all the loot you carry out.
        </p>
      </Part>
      <Part title="Your moves">
        <p>
          <strong>Look around:</strong> if your room is face down, open it and the next one.
        </p>
        <p>
          <strong>Walk:</strong> use an open number from your room or the next one and walk exactly
          that many rooms. You always walk forward, and the ring closes behind you.
        </p>
        <p>
          <strong>Mark:</strong> take the open number you stand on into your notes. You have room
          for three.
        </p>
        <p>
          <strong>Put back:</strong> lay a note back on top. The rooms ahead shift by one.
        </p>
      </Part>
      <Part title="Where you land">
        <p>Face down: nothing happens.</p>
        <p>Open number or ace: you loot it, and it leaves the temple.</p>
        <p>Open Jack, Queen or King: a trap. The raid is over.</p>
        <p>Open exit: with all four aces you escape.</p>
        <p>If no move is left, you are lost in the temple.</p>
      </Part>
      <Part title="Origin">
        <p>Loot the Loop is a game by Wilhelm Su.</p>
      </Part>
    </>
  )
}

const RULES: Record<GameId, () => ReactNode> = {
  regicide: RegicideRules,
  scoundrel: ScoundrelRules,
  loop: LoopRules,
}
export function Rules({ game }: { game: GameId }) {
  const Text = RULES[game]
  return <Text />
}
