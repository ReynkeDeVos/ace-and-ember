import { Part, SuitRule } from './rules-parts'

export function CaptureRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Bring all four aces and all twelve court cards to your side. Then no beast is left. If one
          of these sixteen is lost for good, the hunt is over.
        </p>
      </Part>
      <Part title="Your turn">
        <p>
          <strong>Throw away:</strong> discard as many hand cards as you like, then draw up to four.
          Your first hand is already full.
        </p>
        <p>
          <strong>Act:</strong> choose one of the three moves below. Then the row moves up and fills
          again.
        </p>
      </Part>
      <Part title="Capture">
        <p>
          Spend cards of the beast’s own suit that add up to its strength or more. The beast and
          your cards go to your discard pile, so it fights for you later.
        </p>
        <p>Numbers count as printed, Jack 11, Queen 12, King 13 and Ace 14.</p>
        <p>
          A Joker counts as much as your best card of that suit in hand. Without such a card it is
          worth nothing.
        </p>
      </Part>
      <Part title="Yield">
        <p>
          Give one card from your hand to the beast in front. Both are lost for good. If either is
          an ace or a court card, you lose the game.
        </p>
      </Part>
      <Part title="Drive away">
        <p>
          Lose two hand cards for good, and any beast of the row goes back under its pile. Aces and
          court cards cannot be given.
        </p>
      </Part>
      <Part title="Your deck">
        <p>
          You begin with every 2, 3 and 4 and two Jokers. When your deck is empty, your discard pile
          is shuffled and becomes the new one.
        </p>
      </Part>
      <Part title="Origin">
        <p>Card Capture is a game by Lucas Gentry, 2018.</p>
      </Part>
    </>
  )
}

export function EmissaryRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Win the support of eight rulers. The first one wants exactly one won debate, the second
          two, and so on up to eight. You choose the order.
        </p>
      </Part>
      <Part title="A visit">
        <p>
          Look at your eight cards and choose a court. The suit of its ruler is trump. You debate
          until your hand is empty.
        </p>
        <p>
          If you have won exactly as many debates as the ruler wants, you get their support, and
          eight new cards. One too many or too few ends the journey.
        </p>
      </Part>
      <Part title="A debate">
        <p>
          The top card of the deck is the topic. Answer with a card of the same suit if you can.
        </p>
        <p>
          A higher card of the same suit wins. A trump wins against every other suit. Anything else
          loses. Cards run from Ace, the lowest, to 8.
        </p>
      </Part>
      <Part title="Your advisors">
        <p>Between two debates each advisor helps once per court:</p>
        <SuitRule suit="clubs">draw one card for each club in your hand.</SuitRule>
        <SuitRule suit="diamonds">draw two cards, then throw two away.</SuitRule>
        <SuitRule suit="hearts">throw away every trump in your hand.</SuitRule>
        <SuitRule suit="spades">
          swap this ruler with one you have not visited. The number of the seat stays.
        </SuitRule>
        <p>More cards in your hand also mean more debates.</p>
      </Part>
      <Part title="Rulers who support you">
        <p>
          Each of them can use the power of their own suit for you, but only once in the whole game.
        </p>
      </Part>
      <Part title="Score">
        <p>Two points for each kingdom, minus one for each ruler you have asked for help.</p>
      </Part>
      <Part title="Origin">
        <p>The Emissary is a game by Wilhelm Su, from his Isaludo collection.</p>
      </Part>
    </>
  )
}

export function TreasureRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Dig out all thirteen diamonds and come back to the surface. You have thirteen spades to do
          it.
        </p>
      </Part>
      <Part title="The ground">
        <p>
          The first row is open. Two traps hide from the third row down, but never in the two lowest
          corners.
        </p>
        <SuitRule suit="clubs">soil. Clearing it is free.</SuitRule>
        <SuitRule suit="hearts">rock. Clearing it costs a spade.</SuitRule>
        <SuitRule suit="diamonds">
          treasure. Taking it is free. 10 and court cards are worth 10 points, all others 5.
        </SuitRule>
        <p>
          <strong>Joker:</strong> a trap. It can never be cleared.
        </p>
      </Part>
      <Part title="Your moves">
        <p>You reach every card beside your tunnel or right below the surface.</p>
        <p>
          <strong>Turn over</strong> a closed card. A rock costs a spade at once, and without one
          you lose. A trap ends the dig.
        </p>
        <p>
          <strong>Clear</strong> an open card and take it with you.
        </p>
        <p>
          <strong>Probe</strong> for a spade: look at the next two cards in a straight line from
          your tunnel. Rocks you find this way cost nothing yet, and a trap does not go off unless
          two places beside it are already cleared.
        </p>
        <p>
          <strong>Fill</strong> for a spade: put soil, or rock if you have no soil, back into a
          cleared place. If that cuts your tunnel, you choose the side you stay on.
        </p>
        <p>
          <strong>Trade</strong> diamonds worth 15 points or more for one spade. They still count as
          found.
        </p>
      </Part>
      <Part title="Traps">
        <p>
          An open trap goes off as soon as two places beside it are cleared. Above, below, left and
          right count, the surface does not.
        </p>
      </Part>
      <Part title="Captain’s Skull">
        <p>
          The harder game: the Jack of Hearts becomes the skull, buried below the second row. Clear
          it like a rock before you leave.
        </p>
      </Part>
      <Part title="Score">
        <p>
          100 for coming home, plus the diamonds you still hold, plus 2 for each spade left, minus
          15 for each diamond you did not find.
        </p>
      </Part>
      <Part title="Origin">
        <p>Treasure, in Spades is a game by D. Teuber, 2026.</p>
      </Part>
    </>
  )
}

export function DeadRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Twelve zombies stand around your cabin of nine piles. Beat all of them before your cards
          run out.
        </p>
      </Part>
      <Part title="Your turn">
        <p>
          <strong>Turn over</strong> a zombie, as long as one is face down.
        </p>
        <p>
          <strong>Draw</strong> a card and play it on one of the nine piles. If it fits nowhere, or
          no card is left, you lose.
        </p>
      </Part>
      <Part title="What fits">
        <p>
          On the same colour, red or black, the card has to be lower. On the other colour it has to
          be higher. An equal number fits on both.
        </p>
        <p>A Joker fits everywhere, and everything fits on a Joker.</p>
      </Part>
      <Part title="Fighting">
        <p>
          The pile you play on may stand right beside open zombies. Look at the other two piles in
          the same line: their top cards attack.
        </p>
        <p>
          <strong>Jack:</strong> the two cards need 10 or more together.
        </p>
        <p>
          <strong>Queen:</strong> 10 or more, and both of her colour.
        </p>
        <p>
          <strong>King:</strong> 10 or more, and both of his suit.
        </p>
        <p>
          A Joker has any suit but counts nothing. One card beats one zombie. In a corner you choose
          which one.
        </p>
      </Part>
      <Part title="Harder">
        <p>Play with two Jokers, with one, or with none. Your score is the cards left over.</p>
      </Part>
      <Part title="Origin">
        <p>
          Dead Center is a game by Wilhelm Su, from his Isaludo collection. It is based on
          Gridcannon by Tom Francis.
        </p>
      </Part>
    </>
  )
}
