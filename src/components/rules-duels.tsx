import { TARGET } from '#/games/collapsi'
import { BANNER_POWERS, HERO_POWERS, ROLES } from '#/games/duel52'

import { CardRules, Part, SuitRule } from './rules-parts'

const RANKS = ['Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King']
const listed = (rules: Record<number, string>) =>
  RANKS.map((name, i) => [name, rules[i + 1] ?? ''] as const)

export function Duel52Rules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Three lanes, two sides. Once the draw pile is empty, you win a lane when no enemy is left
          in it and the other side has no hand card. Win two lanes.
        </p>
      </Part>
      <Part title="Your turn">
        <p>Draw a card, then use three actions. The first turn has only two.</p>
        <p>
          <strong>Play</strong> a card face down into a lane.
        </p>
        <p>
          <strong>Turn over</strong> one of your cards. Its power happens.
        </p>
        <p>
          <strong>Attack</strong> with an open card. It hits a card in the same lane for one damage.
          Each card attacks once per turn.
        </p>
        <p>
          <strong>Pair up</strong> two open cards of the same number in a lane. They attack as one,
          for a single action and two damage.
        </p>
        <p>
          You have to use all your actions if you can. Only with heroes, bannermen or forts you may
          end your turn early.
        </p>
      </Part>
      <Part title="Health">
        <p>Every card dies at two damage. An open Jack takes three.</p>
        <p>
          The cards that lie in the lanes from the start sleep. They can only act and be attacked
          when the draw pile is empty. Nobody knows what they are.
        </p>
      </Part>
      <Part title="Powers">
        <CardRules
          rules={RANKS.map((name, i) => {
            const role = ROLES[i + 1]!
            return [name, `${role.name}. ${role.power}`] as const
          })}
        />
      </Part>
      <Part title="Length">
        <p>
          Quick games leave 16 cards out, standard games 10. The long game plays the whole deck.
          Heroes and bannermen bring their own number.
        </p>
      </Part>
      <Part title="Alone">
        <p>
          You bet on one side and then play both as well as you can. Threes and Fours are vampires:
          they heal one damage when their attack kills.
        </p>
      </Part>
      <Part title="Three players">
        <p>
          Everyone for themselves in four lanes, without sleeping cards. You hold a lane while you
          are alone in it. Once the draw pile is empty, whoever holds two lanes wins at once.
        </p>
      </Part>
      <Part title="Four players">
        <p>
          Two against two, partners sit across from each other. Partners share the lanes, but nobody
          may look at cards that lie face down, not even at their own.
        </p>
      </Part>
      <Part title="Tournament">
        <p>
          Four players can also play a cup of normal duels for two. Two duels run at the same time,
          and then the winners meet in the final. A draw is played again.
        </p>
        <p>
          <strong>Long cup:</strong> only a second loss puts you out. The losers play on among
          themselves, and the best of them comes back into the final. If the other one loses there
          for the first time, one last duel decides.
        </p>
      </Part>
      <Part title="Heroes">
        <p>
          Each side has an open hero beside the lanes. Mages cast once per turn, without an action,
          while there are cards to draw. Warriors enter a lane once, also without an action, and
          have to when the draw pile is empty.
        </p>
        <CardRules rules={listed(HERO_POWERS)} />
      </Part>
      <Part title="Bannermen">
        <p>
          Before the game each side shows two hand cards and takes a card of the same number out of
          the deck. That banner makes all its cards of this number stronger.
        </p>
        <CardRules rules={listed(BANNER_POWERS)} />
      </Part>
      <Part title="Forts">
        <p>
          When a side ends its turn with three open cards in a lane, the other side gets a fort
          there: one more sleeping card, once per lane.
        </p>
      </Part>
      <Part title="Origin">
        <p>
          Duel 52 and its expansion Heroes & Bannermen are games by Judd Madden and Nina Riddell.
        </p>
      </Part>
    </>
  )
}

export function CuttleRules() {
  return (
    <>
      <Part title="Goal">
        <p>Have cards worth 21 points in front of you. The first to do it wins at once.</p>
        <p>Each King lowers your goal: to 14, then 10, 5 and 0.</p>
      </Part>
      <Part title="Your turn">
        <p>Do exactly one thing:</p>
        <p>
          <strong>Draw</strong> a card. You can hold eight.
        </p>
        <p>
          <strong>Points:</strong> play an Ace to 10 for its number.
        </p>
        <p>
          <strong>Scuttle:</strong> throw a number card at an enemy’s points of a lower number. Both
          go to the scrap pile. Equal numbers compare suits: spades, hearts, diamonds, clubs.
        </p>
        <p>
          <strong>Spell:</strong> play a card for its one time effect.
        </p>
        <p>
          <strong>Lasting card:</strong> play a royal or an Eight that stays.
        </p>
      </Part>
      <Part title="Spells">
        <CardRules
          rules={[
            ['Ace', 'Scraps all points on the table.'],
            ['2', 'Scraps one lasting card. Or: stops a spell, at any time.'],
            ['3', 'Take a card of your choice from the scrap pile, but not another Three.'],
            ['4', 'An enemy shows you three hand cards, and you scrap two of them.'],
            ['5', 'Throw one card away, then draw three.'],
            ['6', 'Scraps all lasting cards on the table.'],
            ['7', 'Turn over the top two cards and play one of them at once.'],
            ['9', 'Puts one enemy card back on top of the deck.'],
          ]}
        />
        <p>A Two can be stopped by another Two.</p>
      </Part>
      <Part title="Lasting cards">
        <CardRules
          rules={[
            ['8', 'Glasses: you see the enemy’s hand. An Eight can be points instead.'],
            ['Jack', 'Steals a point card as long as the Jack lies on it.'],
            ['Queen', 'Protects your other cards from everything that aims at one card.'],
            ['King', 'Lowers your goal.'],
          ]}
        />
        <p>Scuttling, the Ace and the Six get past a Queen.</p>
      </Part>
      <Part title="Empty deck">
        <p>
          Then a draw becomes a pass. Three passes in a row, or four with four players, end the game
          in a draw. With two players both hands are open from then on.
        </p>
      </Part>
      <Part title="Three or four players">
        <p>
          Two Jokers join the deck. A Joker steals a lasting card. You can hold seven cards. The
          first to throw a Two decides, in the order of seats.
        </p>
        <p>
          <strong>Three:</strong> everyone for themselves. The goal is 14, with Kings 9, 5 and 0.
        </p>
        <p>
          <strong>Four:</strong> partners sit across from each other. You win together, but one of
          you has to reach 21 alone. A stolen card may go to any player. When an enemy plays a
          lasting card, a Nine sends it back to their hand.
        </p>
      </Part>
      <Part title="Origin">
        <p>
          Cuttle is a traditional game from the 1970s and older than most card battle games. These
          are the rules of cuttle.cards.
        </p>
      </Part>
    </>
  )
}

export function CrownRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          You lead one royal house: first its Jack, then its Queen, then its King. Whoever loses the
          King loses the duel. If both fall together, it is a draw.
        </p>
      </Part>
      <Part title="A round">
        <p>
          Whoever holds more cards places one, face down. With equal hands you take turns, and the
          Jester shows who begins. You keep one card, and it is thrown away.
        </p>
        <p>Then everything is turned over at once.</p>
      </Part>
      <Part title="Attack and defence">
        <SuitRule suit="clubs">
          in attack: weapons. They stay. A stack counts its highest card plus one for each card
          below. A lower card breaks the higher ones.
        </SuitRule>
        <SuitRule suit="spades">in defence: armour. It works like weapons.</SuitRule>
        <SuitRule suit="hearts">
          add their number for this round, and count twice if that number lies in the stack.
        </SuitRule>
        <SuitRule suit="diamonds">
          in attack: one more damage if you hit. In defence: draw a card if you are hit. Twice if
          the number lies in the stack.
        </SuitRule>
        <p>
          If an attack is stronger than the defence against it, the royal loses one health. Jack has
          3, Queen 4 and King 5.
        </p>
      </Part>
      <Part title="Spells">
        <p>A spell works only if you cast one of its suit in a round.</p>
        <SuitRule suit="clubs">your defence joins your attack.</SuitRule>
        <SuitRule suit="spades">your attack joins your defence.</SuitRule>
        <SuitRule suit="hearts">
          a card from the deck goes into your corruption, plus one for each enemy stack that has
          this number.
        </SuitRule>
        <SuitRule suit="diamonds">
          breaks the lowest enemy equipment, and all of this number.
        </SuitRule>
      </Part>
      <Part title="Corruption">
        <p>
          Cards you put aside here wait. Once you have as many as your royal has health, all of them
          come to your hand. In that round you throw two cards away instead of one, and nothing can
          go into corruption.
        </p>
      </Part>
      <Part title="A royal falls">
        <p>
          Its weapons and armour are gone and the next one steps in with full health. At the start
          of a round you draw 3, 4 or 5 cards, as many as your royal has health.
        </p>
      </Part>
      <Part title="Origin">
        <p>Regicide: Crown Duels is a game by Badgers From Mars.</p>
      </Part>
    </>
  )
}

export function GinRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Turn your ten cards into melds. What is left over is deadwood, and you want as little as
          possible.
        </p>
        <p>
          <strong>Set:</strong> three or four cards of the same number. <strong>Run:</strong> three
          or more in a row of one suit. The Ace is always low.
        </p>
      </Part>
      <Part title="Your turn">
        <p>
          Take the open card or draw a hidden one. Then throw one away, but not the open card you
          took.
        </p>
        <p>
          At the very start each player may take the first open card or leave it. If both leave it,
          the first one draws.
        </p>
      </Part>
      <Part title="Knocking">
        <p>
          With 10 or less deadwood you may knock when you throw a card away. Ace counts 1, court
          cards 10. The other player may add cards to your melds.
        </p>
        <p>
          <strong>Knock:</strong> you get the difference in deadwood.
        </p>
        <p>
          <strong>Gin:</strong> no deadwood at all. You get all of theirs plus 20, and nothing can
          be added.
        </p>
        <p>
          <strong>Undercut:</strong> they have as little as you or less. They get the difference
          plus 10.
        </p>
        <p>With two hidden cards left and no knock, the hand does not count.</p>
      </Part>
      <Part title="Winning">
        <p>
          The game ends at 100 points. The winner gets 100 more, or 200 if the others have nothing.
          Each hand you won adds 20.
        </p>
      </Part>
      <Part title="Oklahoma">
        <p>
          The first open card sets the limit for knocking. If it is a spade, the hand counts double.
          You play to 150.
        </p>
      </Part>
      <Part title="Three players">
        <p>Two play, one waits and deals. Whoever loses the hand has to wait next.</p>
      </Part>
      <Part title="Four players">
        <p>
          Two teams, and partners sit across from each other. Everyone plays a hand of their own
          against one of the other team, both hands at the same time. The opponents change with
          every deal.
        </p>
        <p>
          If both partners win, their team gets the points of both. If each team wins a hand, the
          better one gets the difference. The first team with 125 points wins.
        </p>
      </Part>
      <Part title="Origin">
        <p>Gin Rummy goes back to Elwood T. Baker, New York, 1909. Rules after pagat.com.</p>
      </Part>
    </>
  )
}

export function CollapsiRules() {
  return (
    <>
      <Part title="Goal">
        <p>Be the last one who can still move.</p>
      </Part>
      <Part title="Your turn">
        <p>
          Walk exactly as many steps as the number you stand on, up, down, left or right. You may
          turn corners.
        </p>
        <p>
          Over the edge you come back on the other side. You may not step on the same stone twice in
          a move, and not end on another player.
        </p>
        <p>The stone you left collapses. From then on it blocks the way.</p>
        <p>You begin on a Jack, which counts as 1.</p>
      </Part>
      <Part title="Boards">
        <p>
          <strong>Small:</strong> four by four, for two players.
        </p>
        <p>
          <strong>Big:</strong> six by six, for two to four.
        </p>
      </Part>
      <Part title="Variants">
        <p>
          <strong>Sliding stones:</strong> after your move, slide the row or column you stand in by
          one.
        </p>
        <p>
          <strong>Free start:</strong> all Jacks collapse, and everyone chooses a stone to begin on.
        </p>
        <p>
          <strong>Match:</strong> two players count the stones still standing after each round, and
          the first with {TARGET} points wins. Three or four play one round for each player. The
          first one out gets nothing, the next one point, and so on.
        </p>
      </Part>
      <Part title="Origin">
        <p>Collapsi is a game by Mark S. Ball, from Riffle Shuffle & Roll.</p>
      </Part>
    </>
  )
}

export function DuelsRules() {
  return (
    <>
      <Part title="Goal">
        <p>
          Everyone has a hero and a deck of 52 cards. The deck is your life. Every hit moves its top
          cards to your wounds. Once you need a card and have none left, you lose.
        </p>
      </Part>
      <Part title="Your turn">
        <p>
          Two actions, and whoever begins has only one in the first turn. Then you draw back up to
          five cards.
        </p>
        <p>
          <strong>Lay cards</strong> at one of your four abilities. They must fit together there:
          one suit, one number, in a row or a full house. An ace is next to a King or a 2.
        </p>
        <p>
          <strong>Use</strong> the ability at once if the number of its cards is right, or wait and
          add more in another action. A full ability has to be used. Its cards are thrown away.
        </p>
        <p>
          <strong>Save for a level:</strong> lay any cards beside it, in one action or in several.
          Once they add up to the number on your sheet, you reach it. The cards leave the game, and
          what you get lasts for the whole duel.
        </p>
        <p>
          <strong>Throw an item:</strong> any card, for what its suit does.
        </p>
      </Part>
      <Part title="Items">
        <SuitRule suit="clubs">
          a bomb. Destroys a card at an ability of the other side, or a random one in their hand. It
          cannot break a row.
        </SuitRule>
        <SuitRule suit="spades">
          a cloak. Another card goes to an ability face down and counts as whatever you need.
        </SuitRule>
        <SuitRule suit="hearts">
          a potion. Your top wound comes back into your hand or straight to an ability.
        </SuitRule>
        <SuitRule suit="diamonds">
          a crystal. Throw away as many cards as you like and fill your hand again.
        </SuitRule>
      </Part>
      <Part title="Being hit">
        <p>
          You can defend once against each hit, with the cards that your hero needs for it. What
          they do not stop goes from your deck to your wounds. An empty deck is made again from the
          cards you have used.
        </p>
        <p>
          Healing puts your top wounds back among the cards you have used, so they can be drawn
          again.
        </p>
      </Part>
      <Part title="Against the Nemesis">
        <p>
          The Nemesis has an ability for every suit. It shows its hand and lays every card down at
          once. Then its abilities work from left to right, if the number of cards is right.
        </p>
        <p>
          Its court cards wait for a new level: two for the first one, then three each. It defends
          with its lowest cards and never uses more than it needs.
        </p>
        <p>
          You always begin, with two actions. A stronger Nemesis starts with two or five court
          cards.
        </p>
      </Part>
      <Part title="About the heroes">
        <p>
          The rules are by Matthew Dunstan and Rory Muldoon. The six heroes here are our own. The
          original ones are printed sheets that you can buy from{' '}
          <a
            href="https://www.postmarkgames.com/52-duels"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Postmark Games
          </a>
          .
        </p>
      </Part>
    </>
  )
}
