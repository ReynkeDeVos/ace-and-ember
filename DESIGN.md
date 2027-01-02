---
name: Ace & Ember
description: Shadow theatre for card games. Layers of cut paper with one light behind each game.
colors:
  paper: '#fff3dc'
  paper-dim: '#dcc6b4'
  ink: '#2a0f18'
  danger: '#d92f33'
  regicide-ground: '#140109'
  regicide-panel: '#3a0b16'
  regicide-mid: '#7a1220'
  regicide-accent: '#e2432b'
  regicide-light: '#ffbe7a'
  inferno-ground: '#060a1a'
  inferno-panel: '#1c193d'
  inferno-mid: '#47336b'
  inferno-accent: '#bf286a'
  inferno-light: '#9ff3ff'
  scoundrel-ground: '#001117'
  scoundrel-panel: '#062c38'
  scoundrel-mid: '#0c5561'
  scoundrel-accent: '#1c8f8b'
  scoundrel-light: '#a9f5e6'
  loop-ground: '#120203'
  loop-panel: '#3b1c08'
  loop-mid: '#743909'
  loop-accent: '#b9650c'
  loop-light: '#ffdc82'
  gin-ground: '#14120a'
  gin-panel: '#353015'
  gin-mid: '#6f6424'
  gin-accent: '#a97f14'
  gin-light: '#fff2a8'
  cuttle-ground: '#060a12'
  cuttle-panel: '#10234a'
  cuttle-mid: '#1f4a80'
  cuttle-accent: '#2f7fd0'
  cuttle-light: '#d8ecff'
  duel52-ground: '#0e1013'
  duel52-panel: '#23282f'
  duel52-mid: '#414b58'
  duel52-accent: '#d9571f'
  duel52-light: '#e8eef5'
  duels-ground: '#160b08'
  duels-panel: '#402016'
  duels-mid: '#7d3d26'
  duels-accent: '#2f9c95'
  duels-light: '#ffd3b5'
  crown-ground: '#12061f'
  crown-panel: '#2b0f4a'
  crown-mid: '#4f1f86'
  crown-accent: '#a87a12'
  crown-light: '#f1d27a'
  treasure-ground: '#070a1c'
  treasure-panel: '#151d45'
  treasure-mid: '#263677'
  treasure-accent: '#d39a1e'
  treasure-light: '#ffe08a'
  capture-ground: '#06140a'
  capture-panel: '#12301a'
  capture-mid: '#1f5a2e'
  capture-accent: '#4f9a3c'
  capture-light: '#d6f58a'
  emissary-ground: '#160a1c'
  emissary-panel: '#331a40'
  emissary-mid: '#5b2f72'
  emissary-accent: '#b0518f'
  emissary-light: '#ffc6e0'
  dead-ground: '#150c10'
  dead-panel: '#33222a'
  dead-mid: '#5e3f47'
  dead-accent: '#b23e52'
  dead-light: '#ece4c6'
  collapsi-ground: '#0c0d1f'
  collapsi-panel: '#252a55'
  collapsi-mid: '#4a52a0'
  collapsi-accent: '#cf4f2e'
  collapsi-light: '#dfe4ff'
  suit-clubs: '#0b7a5a'
  suit-diamonds: '#c98a00'
  suit-hearts: '#b3122c'
  suit-spades: '#1b2350'
  glow-clubs: '#5fd0a0'
  glow-diamonds: '#ffd23f'
  glow-hearts: '#ff6072'
  glow-spades: '#7fb0ff'
typography:
  display:
    fontFamily: 'Rakkas, Georgia, serif'
    fontSize: '3.75rem'
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: 'Rakkas, Georgia, serif'
    fontSize: '3rem'
    fontWeight: 400
    lineHeight: 1
  title:
    fontFamily: 'Rakkas, Georgia, serif'
    fontSize: '2.25rem'
    fontWeight: 400
    lineHeight: 1.111
  title-small:
    fontFamily: 'Rakkas, Georgia, serif'
    fontSize: '1.5rem'
    fontWeight: 400
    lineHeight: 1.333
  card-rank:
    fontFamily: 'Rakkas, Georgia, serif'
    fontSize: 'clamp(1.25rem, 44cqmin, 3.4rem)'
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: "'Alegreya Sans', 'Segoe UI', sans-serif"
    fontSize: '1.125rem'
    fontWeight: 500
    lineHeight: 1.556
  hint:
    fontFamily: "'Alegreya Sans', 'Segoe UI', sans-serif"
    fontSize: '1.125rem'
    fontWeight: 700
    lineHeight: 1.25
  button:
    fontFamily: "'Alegreya Sans', 'Segoe UI', sans-serif"
    fontSize: '1.125rem'
    fontWeight: 800
    lineHeight: 1.25
  label:
    fontFamily: "'Alegreya Sans', 'Segoe UI', sans-serif"
    fontSize: '1rem'
    fontWeight: 500
    lineHeight: 1.25
rounded:
  sm: '0.25rem'
  md: '0.375rem'
  card: '0.5rem'
spacing:
  card-gap: '0.5rem'
  action-gap: '0.75rem'
  table-inset: '1rem'
  page-inset: '1.25rem'
components:
  button-primary:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: '0.5rem 1rem'
    height: '3rem'
  button-primary-hover:
    backgroundColor: '#ffffff'
  button-primary-disabled:
    backgroundColor: 'rgb(0 0 0 / 0.3)'
    textColor: '{colors.paper-dim}'
  button-large:
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: '0.5rem 1.25rem'
    height: '3.5rem'
  button-quiet:
    backgroundColor: '{colors.regicide-mid}'
    textColor: '{colors.paper}'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: '0.5rem 1rem'
    height: '3rem'
  button-accent:
    backgroundColor: '{colors.regicide-accent}'
    textColor: '#ffffff'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: '0.5rem 1rem'
    height: '3rem'
  button-danger:
    backgroundColor: '{colors.danger}'
    textColor: '#ffffff'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: '0.5rem 1rem'
    height: '3rem'
  button-bare:
    textColor: '{colors.paper}'
    rounded: '{rounded.md}'
    size: '3rem'
  card-light:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.card}'
  card-backlit:
    backgroundColor: '{colors.regicide-ground}'
    textColor: '{colors.paper}'
    rounded: '{rounded.card}'
  action-panel:
    backgroundColor: '{colors.regicide-panel}'
    textColor: '{colors.paper}'
    typography: '{typography.hint}'
    padding: '0.25rem 1rem 0.75rem'
  input:
    backgroundColor: 'rgb(0 0 0 / 0.4)'
    textColor: '{colors.paper}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '3.5rem'
---

# Design System: Ace & Ember

## Overview

**Creative North Star: "The Shadow Theatre"**

Every game is a small stage of cut paper, lit from behind in its own colour. The ground is almost black. The layers in front of it are flat sheets with a hand-cut upper edge, and figures are silhouettes whose eyes, folds and blades are cut out so the light comes through. Cream paper carries everything that must be read or touched.

The front layer always lies at the bottom, under the thumb. It says in one line what is happening and offers the moves. Cards take the space above it. A new game changes the light, the pictures and the pace; the front layer, the card states and the buttons stay as they are.

The system refuses the green felt table with gold buttons.

**Key Characteristics:**

- One light per game, set by five colours and one beat under `data-game`.
- Cream paper for cards, type and the main action; near-black grounds behind them.
- Hand-cut paper edges wherever one layer lies in front of another.
- Number and suit are readable before the picture.
- One look for each card state in every game.
- Motion that shows what a move caused, at the pace of the game.

## Colors

Near-black grounds tinted by one saturated light, with warm cream in front.

### Primary

- **Cream Paper** (#fff3dc): all text on dark layers, light number cards and the main action button.
- **Plum Ink** (#2a0f18): ranks and text printed on cream paper.

### Secondary

Each game defines the same five roles. The start page and pages without a game use the Regicide set.

| Role   | Use                                                       | Regicide: ember | Scoundrel: cold teal | Loot the Loop: amber |
| ------ | --------------------------------------------------------- | --------------- | -------------------- | -------------------- |
| Ground | page, back of backlit cards                               | #140109         | #001117              | #120203              |
| Panel  | front paper layer, drawer                                 | #3a0b16         | #062c38              | #3b1c08              |
| Mid    | quiet button, taken seat, rear paper edge, light of a win | #7a1220         | #0c5561              | #743909              |
| Accent | a second way into play, glow of the ring, text selection  | #e2432b         | #1c8f8b              | #b9650c              |
| Light  | chosen ring, focus ring, meter, preview, alert text       | #ffbe7a         | #a9f5e6              | #ffdc82              |

The other games use the same roles in their own light:

| Game                | Light                   | Ground  | Panel   | Mid     | Accent  | Light tone |
| ------------------- | ----------------------- | ------- | ------- | ------- | ------- | ---------- |
| Regicide: Inferno   | cold fire under ash     | #060a1a | #1c193d | #47336b | #bf286a | #9ff3ff    |
| Gin Rummy           | evening olive           | #14120a | #353015 | #6f6424 | #a97f14 | #fff2a8    |
| Cuttle              | arcane blue             | #060a12 | #10234a | #1f4a80 | #2f7fd0 | #d8ecff    |
| Duel 52             | steel and signal orange | #0e1013 | #23282f | #414b58 | #d9571f | #e8eef5    |
| 52 Duels            | red clay and teal       | #160b08 | #402016 | #7d3d26 | #2f9c95 | #ffd3b5    |
| Crown Duels         | royal purple            | #12061f | #2b0f4a | #4f1f86 | #a87a12 | #f1d27a    |
| Treasure, in Spades | night blue and gold     | #070a1c | #151d45 | #263677 | #d39a1e | #ffe08a    |
| Card Capture        | moss green              | #06140a | #12301a | #1f5a2e | #4f9a3c | #d6f58a    |
| The Emissary        | violet silk             | #160a1c | #331a40 | #5b2f72 | #b0518f | #ffc6e0    |
| Dead Center         | dusty rose              | #150c10 | #33222a | #5e3f47 | #b23e52 | #ece4c6    |
| Collapsi            | indigo paper            | #0c0d1f | #252a55 | #4a52a0 | #cf4f2e | #dfe4ff    |

### Tertiary

- **Suit inks:** clubs #0b7a5a, diamonds #c98a00, hearts #b3122c, spades #1b2350. For suits printed on cream.
- **Suit glows:** clubs #5fd0a0, diamonds #ffd23f, hearts #ff6072, spades #7fb0ff. For suits on dark paper. The clubs and hearts glows also colour a change that helps or hurts the player, always with a plus or minus sign.
- **Danger Red** (#d92f33): a deadly or final move, a trap, and the edge of the stage: as a flash for a hit, and as a steady glow while a hit in Regicide has to be paid.

### Neutral

- **Faded Paper** (#dcc6b4): empty places, disabled labels, placeholders and secondary numbers on dark layers.
- **Recess** (black at 25 to 50 percent): empty card places, free seats, disabled actions, inputs and meter tracks. It darkens whatever layer it is cut into.

### Named Rules

**The One Light Rule.** A stage has one light. Interface colours come from `ground`, `panel`, `mid`, `accent` and `light`, never from another game. Only the picture inside a card may glow in the colour of its suit or role, such as a blue royal of spades or an amber weapon.

**The Ink or Glow Rule.** Suits use ink on cream and glow on dark. Green, gold, red and midnight blue differ in lightness as well as in hue, so they stay apart by colour alone, also with a red-green colour blindness. The shape still always accompanies the colour, so suits are distinguishable without colour too. The smallest prints may use plain Plum Ink because the shape carries the suit.

## Typography

**Display Font:** Rakkas (with Georgia, serif)
**Body Font:** Alegreya Sans (with Segoe UI, sans-serif)

Rakkas looks cut with a knife and is used in its one weight, 400. Alegreya Sans is used in 500, 700 and 800 and stays legible at arm's length. The root size is 106.25%, so 1rem is 17px at the browser default.

### Hierarchy

- **Display** (Rakkas, 3.75rem, 1): the title of the front stage. A table code goes up to 4.5rem with wide tracking (0.05em).
- **Headline** (Rakkas, 3rem, 1): page titles, results and the main number of a table.
- **Title** (Rakkas, 2.25rem, 1.111): drawer titles and the other stages. Enemy names and section titles use 1.875rem.
- **Small title** (Rakkas, 1.5rem, 1.333): the game name in the header and rule headings. Rule headings use the game’s light tone.
- **Card rank** (Rakkas, 44% of the card's shorter side, from 1.25rem to 3.4rem): the first thing read on a card.
- **Body** (Alegreya Sans 500, 1.125rem, 1.556): rules and status lines.
- **Hint** (Alegreya Sans 700, 1.125rem, 1.25): the line that explains the moment, centred and balanced.
- **Button** (Alegreya Sans 800, 1.125rem or 1.25rem, 1.25).
- **Label** (Alegreya Sans 500, 1rem): short facts beside a number. 0.875rem is only used for place numbers above small rooms.

### Named Rules

**The Read or Announce Rule.** Rakkas announces: titles, ranks, counts and codes. Everything read as a sentence is Alegreya Sans, in sentence case.

**The Steady Number Rule.** Numbers are lining figures. Counts that change also use tabular figures, set together (`lining-nums tabular-nums`) because one utility would otherwise replace the other.

## Layout

The phone comes first: one portrait column, at most 32rem wide. Larger screens show the same table, only bigger. From 640px width the root font grows with the screen (2% of its height or 3% of its width, whichever is smaller), so everything keeps its proportions from a tablet to 4K. The start page is no table: there a large screen shows more games, not larger ones, and its type stays between 14px and 20px, because a mouse needs no buttons for fingers.

On a desktop or a tablet on its side (`wide`: 900 × 600px and 5:4 or wider) a table spreads out to `--stage`, 60rem. The hand becomes one centred row (`card-row`), where `--fit` stops a card from getting wider than its height allows. Square and upright grounds, Dead Center and Treasure, in Spades, keep to 38rem. Forms, drawers and the action panel's content stay at 32rem, while the paper of the panel runs from edge to edge.

Nine games have so much on the table that a larger phone is not enough: Regicide, Inferno, Crown Duels, 52 Duels, Duel 52, Cuttle, Gin Rummy, Card Capture and The Emissary. They get a **play mat** (`lib/mat.ts`, `mat-parts.tsx`) across (from 1000 × 640px and 5:4) and on an upright tablet (`tall`). A smaller window keeps the table of the phone, because a mat needs the room for its places. Like the mat of a bought set it has a printed place for everything, where the rulebook puts it, and every place keeps its name while it is empty:

- **Regicide, Inferno:** the castle on the left, the enemy in the middle with the played cards below, tavern and discard pile on the right, the players under them. Upright, the castle is a row below the enemy.
- **Crown Duels:** each royal in the middle with attack and defence outside, so an attack faces the defence it meets. Spell and corruption lie between them, upright in a row behind the royal. All of it is mirrored for the other side.
- **52 Duels:** a hero with life, hand, defence and deck beside four abilities that say every step in words instead of signs.
- **Duel 52:** the three lanes as large places, all thirteen powers always in sight, where the chosen card lights up its line, and the deck beside the fallen cards.
- **Cuttle:** points and lasting cards in places of their own for each player, and the card in play above deck and scrap pile. In teams your side lies below.
- **Gin Rummy:** melds and deadwood in places of their own, so the rest is seen at once, and when you may knock beside deck and discard pile.
- **Card Capture:** the row of enemies above your hand, with what is still to come and your deck on the left, and the caught nobles and the discard pile on the right.
- **The Emissary:** the eight kingdoms across the top, below them the court with trump and wins, the debate with topic and answer side by side, and the advisors, who say across what they do in words.

A place (`Field`) is cut into the table: 30% black, a thin printed line in paper at 12%, its name in Rakkas in `paper-dim`. Your side is always below, your hand lies in one row under the mat (The Emissary's in two when upright), and the foe is above. A mat may use 84rem. Across, the action panel puts words on the left and moves on the right in one row, so the cards get the height. A phone never sees any of this.

- **Table:** fills one dynamic viewport height and never scrolls. From top to bottom: a header with 3rem icon buttons, the state of the game, the cards, then the action panel on the lower edge. Card areas take the remaining height (`min-h-0 flex-1`), and a card sizes its own print from its place.
- **Start page:** the last played game comes first, with its picture edge to edge (4:5) and its title and actions on the dark layer below. The other games follow as 16:9 scenes with the title in the calm left 48%. Under each title one to three filled flames and a word say how complex its rules are, not how hard it is to win, and a clock how long it takes. The next line says whether people play as one team or against each other, and how many. A row of numbers in the header shows only the games for so many people. Every game has the same three actions in one row: one cream **Play**, and quiet beside it **Learn** and **Info**, which says what the game is about, who invented it and when. At its foot a button opens our own rules in the language of the site, and the rulebook of the author is linked as PDF or page. Nobody needs an account for it, and only 52 Duels has none, because its rules are part of what is sold. Where its makers sell the game, a row leads to their shop. Learn opens a drawer with the lessons, in every game and also when there is only one: base game, variants, three or four, alone or the automaton. A finished lesson carries a seal there (`BadgeCheck`, filled with `light`, a little crooked) in place of the arrow, and the line above says when all are done. The start page itself shows none of this, so it stays calm. Before 52 Duels somebody has to enter a password once: its Play is greyed, carries a lock and asks for it, while Learn and Info stay open to everybody. Play starts at once when there is only one way to play. Otherwise a drawer asks: solo, computer, one device or friends. A game that can be played on one device says so in a third line of facts. A running game turns it into **Continue**, which never asks, and a small arrow at its end opens the same drawer. Right below a running game the drawer also offers a **new game**, which says that the running one is lost. A new solo game is dealt at once, one with the computer begins at the choice of its table. From `sm` on the title stands beside its picture and the other games follow in two columns, from 75rem in three, from 112rem in four and from 180rem in six, so no row ends in empty space.
- **Insets:** 1rem at the table, 1.25rem on pages and in drawers. The Regicide hand uses 0.75rem to give eight cards more width.
- **Gaps:** 0.5rem between cards in a hand, 0.75rem between larger cards and between actions. Actions share the width in equal columns.
- **Breakpoints:** `sm` at 640px width softens the side edges of the stage pictures and puts the games of the start page side by side. `short` at a maximum height of 640px makes fixed rows lower. `wide` spreads the table out. `tall` (740 × 940px and narrower than 5:4) is an upright tablet, and `mat:` means either of them in a game with a play mat. In a low window on a laptop, `tight:wide:` trims the fixed rows again.
- **Safe areas:** the header clears the notch and the action panel clears the home bar with at least 0.75rem.

Touch targets are at least 44px. Standard buttons are 3rem high and the actions that begin a game are 3.5rem.

## Elevation & Depth

Depth is a stack of paper: picture, ground, card, front layer, drawer. Lower layers are darker and each one casts a short black shadow. A layer never gets a glow of its own; light belongs behind the paper or to a chosen thing.

### Shadow Vocabulary

- **Paper** (`box-shadow: 0 3px 8px rgb(0 0 0 / 0.45)`): cards and raised buttons.
- **Lift** (`box-shadow: 0 10px 18px rgb(0 0 0 / 0.55)`): the enemy and a card in flight, the one thing in front of the others.
- **Paper edge** (`filter: drop-shadow(0 -3px 5px rgb(0 0 0 / 0.45))`): falls upward from a cut edge onto the layer behind.

### Named Rules

**The Raised or Recessed Rule.** What can be pressed lies on top: cream with the paper shadow for the main action. What is empty, spent or not possible is cut in: translucent black, no shadow, Faded Paper text. A disabled action keeps its place and its words, so the next step stays visible.

## Shapes

Surfaces are plain rectangles with small corners: 0.5rem for cards, 0.375rem for buttons, inputs and seats, 0.25rem for small rooms, notes and meters. The only full round is the drawer handle.

**The Paper Edge Rule.** A layer that lies in front of another begins with the hand-cut edge: one irregular line of straight cuts, 0.875rem high, stretched over the full width, in the colour of its layer. Between two stages the edge is doubled, mid behind ground, so the light shows between them. Both are cut the same on the left and on the right (`even`, `behind`), and the light runs out before the sides. Side by side on a larger screen, where the front edge and the sides take `night`, the stages therefore meet without a step or a seam. Use `PaperEdge`; never draw a straight border, a wave or a gradient in its place.

Suits are one set of filled shapes in a 24-unit box (`SuitShape`). Interface icons are outlined Lucide icons at 1.25 to 1.5rem, and a button with only an icon has a spoken label.

## Components

### Buttons

Buttons are cut from paper: flat, solid, extra bold. Pressing moves one down by 1px and hover brightens it, both in 150ms.

- **Primary:** cream with ink and the paper shadow. The recommended move. White on hover, recessed when disabled.
- **Quiet:** `mid` with cream text and no shadow. The alternative beside a primary move, and actions in the menu. It lies on `panel`, `ground` or a table picture; on a `mid` layer it would disappear.
- **Accent:** 80% `accent` mixed with 20% `ground` for legible white text. A second way into play beside a cream button: Join, and Play together at the end of a lesson.
- **Danger:** Danger Red with white text. A move that kills, and the confirming button of something final.
- **Bare:** cream icon with no surface, a 3rem square, cream at 10% on hover. Header controls.

Equal choices may both be primary, such as two walks in Loot the Loop. A button names its result: "Attack for 7", "Lose 3 health", "Walk 5".

### Cards

`CardFace` prints every card and fills whatever place it gets. The rank always sits in the upper left corner and the suit in the upper right one, on every card of every game and in every size. Both shrink with the card but never below a size that can be read on a phone. The picture stands below them and may reach up between them.

Where an ace or a court card counts something by the rules, that number stands small below its letter (`card-value`), so nobody has to remember it: 11 to 14 in Scoundrel and Card Capture, 10 in Gin Rummy, 1 for a low ace. Where nothing is counted there is no number. In Regicide and Inferno a royal shows its attack, 10, 15 or 20, because it counts that in your own hand too.

- **Light card:** cream paper, ink rank, suit in its ink. In the middle stands a figure, a treasure in Loot the Loop, or on a plain number its suit once more, large (`card-pip`).
- **Four suits, four colours:** clubs are green, diamonds gold, hearts red, spades blue. So texts name the suit, never “a red card”. Only Dead Center plays with red and black, because its rules know nothing else: there `styles.css` turns the suits and two court pictures (`-red`, `-black`) into two colours.
- **Backlit card:** a full picture on dark paper, cream rank, suit in its glow. A dark shade from the top edge keeps both corners quiet.
- **Back:** a picture that fills the card, with the same corners and shadow. Every game has its own. A back is quieter than any face: its picture has 75% of its colour and is mixed with 40% of the panel colour of the game, and a 2px paper edge says that a card lies there. The stone back of Loot the Loop has no edge, so it is only mixed with 25%. The soil of Treasure, in Spades is the ground itself and stays as it is.

**The Number First Rule.** Number and suit come before art. Every picture leaves both upper corners calm, and on cards with a figure number and suit are cut out with a cream rim, in case the figure reaches behind them. Open cards never overlap sideways, so both corners stay visible.

**The Card Shape Rule.** A card may get shorter where the screen is low, but never longer than 5:8 (`card-place`). On a tall screen the room around it grows, not the card.

In Collapsi only the number and the pawns count. So the pictures and suits of its stones stay in the background, at 60% opacity. A tap on the pawn of somebody else puts a pale copy of it on every stone it could reach now, with a dashed edge, beside the lit stones of your own. A pawn without a way out stands for a moment, so everybody sees why, and then leaves the board. At the end only the winner stands there, their seat is lit, and the other seats show their place.

### Card states

| State             | Look                                                                             |
| ----------------- | -------------------------------------------------------------------------------- |
| Rest              | full colour, paper shadow                                                        |
| Chosen            | raised by 0.375 to 0.5rem with a 4px ring in `light`, no gap, 200ms              |
| Cannot join       | 55% opacity, only while another card is chosen and this one does not fit with it |
| Empty place       | recessed black at 25%, card corners                                              |
| Closed            | the card back                                                                    |
| Focus by keyboard | 3px outline in `light`, 2px away                                                 |

**The One State, One Look Rule.** A state looks the same in every game. The ring in `light` means chosen. Dimming means "cannot join your choice" and nothing else: not waiting, not unaffordable, not already seen. A dimmed card still takes a touch and starts a new choice.

A place where a move would land is a different thing from a chosen card. Loot the Loop marks it with a cream outline and a cream number tab. A room that a note would reach, once it is back on top, carries that note as a tiny cream card with its number and suit, and a dot inside the ring. It looks like the note it stands for, so nobody takes it for the number of the room or of the card below. The room gets no outline, but it stays bright while other closed rooms are dimmed.

On the ring of Loot the Loop, open jewels and the exit are a little longer. Each jewel has its suit on the outside and the exit a small white gate. These signs stay upright while the ring turns. Traps have only their red and are as long as any other room.

**The Picture Means Something Rule.** A number card has a picture only when it is more than a number: a character, a power, a weapon, a monster, a treasure or a beast to hunt. A plain value shows its suit large instead, as in Gin Rummy, The Emissary and on your own numbers in Card Capture. Jack, Queen, King and Joker always have a picture.

### Regicide hand

The hand keeps one place for every card it may hold. A free place is a dashed frame in `paper` at 20%, so everybody sees how many cards they could still draw. What the chosen cards would change stands behind its number with an arrow in `light`: the strength of the royal, the tavern and the discard pile. The line about immunity lights up when a chosen card has no power because of it.

### Inferno board

The board of Regicide with one more line under the royal: the flames (`data-zone`). Each card that feeds the enemy lies there small, with the sum in front of it, and the number of the hit grows with it. While somebody pays, the card touched last carries a small Danger Red flame, because the enemy takes that one. Stars are the fifth suit, violet (#822cd1 on paper, #dfacff on dark). What a mage finds lies where the hand was, and the hand moves up into one small row. Alone, five helpers and two Jesters lie between the piles and the hand. Cards that others may still add to have a ring in `light` until the attack counts.

### Regicide figures

Every number card from 2 to 10 is a member of a guild. An ace is the animal of its guild, one that is small by nature: hare, songbird, hedgehog, tortoise and salamander with a scarf in the colour of the suit. The Jester dances in plum and cream. All of them stand on light paper: hearts are healers in red, diamonds bards in gold, clubs fighters in green, spades shield bearers in blue, and in Inferno stars are mages in violet. Each is one full figure in flat cut paper with a strong outline and one large prop that is readable at 65 pixels. Strength can be seen: from ace to 10 every figure is taller, broader and better equipped than the one before, from a pot lid to a tower shield and from a stick to a giant axe. Small figures are never enlarged to fill the card. The figure stands on the lower right in a 3:5 frame: below number and suit on a tall card, beside them on others. Its size comes from the `card-figure` utility.

Royals are backlit: near-black silhouettes with cut-out eyes in front of one bright light in the colour of their suit.

**The Friend or Foe Rule.** The guilds, their animals and the Jester stand on light paper and the royals stand dark before the light, so the enemy is recognised before a word is read. A royal that joined stays dark in the hand, because it was an enemy.

### Figures of the other games

The guilds and a bright court (`public/art/court`) are shared. Wherever a game has enemies, light paper means a card on the player's side and dark paper before the light means a foe. Crown Duels, Gin Rummy and The Emissary use the light court, Card Capture shows the aces and the court you have caught, and Dead Center keeps its royals dark. Its numbers are ten survivors, armed better the higher the number, from a walking stick to a combine harvester. Duel 52 prints one role per rank and marks its powers with a small set of icons. 52 Duels prints the item of its suit on every number, in three sizes: bomb, cloak, potion or crystal. Its six heroes stand on light paper, and as a Nemesis dark before the light. Cuttle prints one spell picture per rank. Collapsi shows one thing of the forest per rank on its tiles, and the pawns are four animals.

### Action panel

The front paper layer, in `panel`, begins with a paper edge. One hint line explains the moment, the rule or the outcome of the chosen move; a row of up to three actions lies below it. The hint keeps at least 3rem of height so the buttons do not jump, and it is announced politely to screen readers. A move that is not possible is explained here instead of failing silently.

### Choosing a card

A quick game plays on the first touch when there is only one thing the card can do. Where the outcome needs a look first, as with a monster in Scoundrel, the first touch chooses and shows the result, and the button plays it. Every choice can be taken back with a second touch or changed by touching another card, until the move is made.

### Speech bubbles

A computer player sometimes speaks from a small cream bubble at its name, with a tail that points to it. It never takes a touch, never covers the hand or the actions, and goes by itself. On a play mat it always stands above the name, because below it there is something to see. One bubble per player at most, and long pauses between them. Where two games run side by side, everybody hears the computers of both. Those of the other game speak from their names in the line that tells how it goes there, and only when something happens. Nobody speaks while cards are dealt, only once they have had a look at them.

### Coach

A lesson begins on an empty table with the whole deck lying open in small cards, split into the piles of the game. The header names the game. Piles outside the current explanation stay legible at 70% opacity. The coach lights them one after the other and says how they are shuffled and laid out, so the player knows what can lie where. Then the cards gather in the middle and are dealt.

After that a lesson is the normal game with a prepared deck. It is one game from the first move to the end, and each move leads to the next rule by itself. Only when a rule needs another table, the cards are swept together, the coach says why, and after Go on they are shuffled and dealt again. No text of the coach ever goes away by itself. Moves that show nothing new play by themselves. The first one waits until the text is read, and then each one can be followed: about 1.5 seconds, or 1.1 where many follow each other. In the ground of Treasures in Spades the next place glows before.

The Jester stands on a paper card on top of the action panel and says at most three short sentences. What the text is about, or the card to tap, gets a 5px yellow ring (`--color-pointer`) with a dark gap and a wide glow that pulses. No game uses this yellow, so it always means "here". A thin line below the title shows how far the part has come. While the coach only talks, one button takes the place of the moves; when a move is asked for, the real buttons are there and every other move just shakes the coach. Below 760px of height the coach leaves out the normal hint, and full hands lie in one row. In Collapsi a line in `accent` on paper shows the way another pawn has just walked, until the player goes on. Variants, other numbers of players and the automaton are lessons of their own (`topics.ts`). Each begins with a fresh table of its kind, and the same menu leads to them from the start page, the menu of a game and the end of a lesson. There, Other lessons is a full button beside Play, and a line counts the finished lessons. On a phone it takes a row of its own when two buttons to play are already there.

### Last scene

The end of a game is a scene of its own (`Ending`), so it never feels like one more move. The last blow lands first while the panel names it. The table then stays as it ended for as long as the player likes, with one button below it that says who has won. Only that button goes on: a defeat closes the light around the middle until the stage is black (`--night`), and the music dips. A victory floods the stage with the light of the game, and paper sparks rise. A picture tells how the story ends. Every game has two of them, `won.webp` and `lost.webp`, 4:5 and filled to all edges: the same place once in open light and once with the light going out. What matters lies in the middle square, because small phones crop to it. The smallest show only a strip of it, and `FOCUS` in `ending.tsx` moves that strip where a head or a light would be cut off. In a game against others the picture never shows which side is the player. A draw shows the title picture. The end of a lesson has a third picture, `learned.webp`, the same for all lessons of a game: the Jester and the learner at a first small success, because nothing has been won yet. The card that decided the game sticks out small from behind the front paper on the right.

Below, on the front paper, stand the headline and then the result as the largest number of the scene, in `light`. Against others everybody has a number, your own first and the rest in Faded Paper. The last move in bold, at most one or two sentences that do not repeat the number, from the second game on the record so far, and the next game follow. The picture takes the room that is left, and the scene scrolls if larger text needs more. The next game lifts this scene like a curtain and the new deck lies below.

A quiet button lifts the curtain for a look back. The table lies there as it ended, and two arrows go through the last moves, each with the sentence that told it. The cards move like they did in the game. _Done_ lets the curtain fall again. In a lesson the coach explains the finished table instead, and only the end of the lesson has this scene.

### Drawer

A larger sheet of `panel` that slides up over a 60% black backdrop, at most 85% of the screen high, with a paper edge and a handle. Rules, piles and confirmations use it. Its actions stay fixed at the bottom and it can be swiped away. When a confirmation opens over a menu, the menu dims to 40% brightness. A confirmation puts Cancel in quiet on the left and the final action in danger on the right.

### Inputs

A recess of 40% black with a 2px cream border at 60%, 3.5rem high, bold cream text and a caret in `light`. The label stands above in bold. An error is a sentence in `light` below the field or form.

### Meter

A recessed 0.75rem bar, filled in `light`. While a move is chosen, the part it would take turns to faded cream, so the outcome is visible before the touch.

### Seats

Seats are small `panel` sheets. The seat whose turn it is turns to cream with ink. In the lobby a taken seat is `mid` and a free one is a recess.

A seat that is hit gets a fine Danger Red outline (`SeatGlow`) as the blow lands. In Regicide, Inferno and 52 Duels a small badge names the damage. In Regicide and Inferno it stays until the hit is paid, elsewhere it lasts 1.1 seconds. A hit that was stopped glows in `glow-spades` with a shield instead. This tells who it is about, so it stays small.

### One device

A game without hidden cards (`OPEN_GAMES`) can be played by everybody on the same device. Nobody is “you” there, the pawns lend their names. Whoever is on turn has a cream sheet in front of them (`TurnSheet`) with their pawn, “Your turn” in Rakkas and what to do. Everybody else has a sheet in `panel`. The light sheet slides away at one end and comes up at the other, and both keep their height, so the board lies still.

- **Face to face**, for two: one sheet at each end of the screen, the far one upside down and cut at both ends. The stones and pawns turn to whoever is on turn, one row after the other (`turns-about`), so the board is always the right way up for the one who thinks. Arrows mean the direction as that person sees it.
- **Side by side**, or passed around, for two to four: one sheet at the bottom and the seats at the top.

The turn passes only after the pawn has arrived and its line has slid. Until then no stone can be tapped, so a second tap of the same person never moves for the next one. This is the one exception to the Never Wait Rule. The last scene names the winner and shows the picture of a victory, because somebody at the device has won. Such games count for no record.

### Table motion

Cards travel as one object between hand, table and piles (`travels` and `withCardMotion`). A move and its consequence are told one after the other: the card needs one beat, what it causes starts on the next.

| Game                | `--beat` | Pace                      |
| ------------------- | -------- | ------------------------- |
| Regicide            | 420ms    | slow, room to think       |
| Regicide: Inferno   | 420ms    | slow, room to think       |
| Scoundrel           | 260ms    | brisk                     |
| Loot the Loop       | 180ms    | very fast                 |
| Gin Rummy           | 300ms    | relaxed                   |
| Cuttle              | 320ms    | calm, one spell at a time |
| Duel 52             | 280ms    | brisk                     |
| 52 Duels            | 300ms    | blow by blow              |
| Crown Duels         | 360ms    | slow and tense            |
| Treasure, in Spades | 240ms    | quick digging             |
| Card Capture        | 300ms    | brisk                     |
| The Emissary        | 340ms    | measured                  |
| Dead Center         | 320ms    | measured                  |
| Collapsi            | 240ms    | quick                     |

- **Turning over:** a card that lay face down and is opened at its place is lifted a little and turned over, back first (`TurnedCard`). It never changes its face without that, and it turns only then: a card that arrives open, strikes or is drawn again keeps its face up.
- **Travel:** one beat with `cubic-bezier(0.22, 1, 0.36, 1)`. New cards leave the pile face down and turn over at their place, one after the other at 0.4 beats per card, 155ms at least and never more than 2.1 seconds for all of them.
- **From where to where:** a card only comes from a place where it could have been, and goes to one where it will be. Drawn cards come from the draw pile, also the closed ones that somebody else draws: a back glides to their seat and slides under their name. Played cards come from the hand, and those of others from their seat. Cards that are done go to the discard pile, to the hand of whoever takes them, or off the table at the nearest side if the game has no such pile (`data-pile`, `data-draws`, `data-holds`, `data-to`). Nothing appears in a corner. A card that is known under another name once it lies there, such as a hand card that becomes a unit in Duel 52, stays one object (`data-twin`). A card that is only covered by another one lies still (`still`).
- **New game and new round:** the deck lies in the middle and is shuffled twice (1450ms in every game, `SHUFFLE_TIME`). The halves run together when the recording rustles. Then the cards, stones or rooms leave the deck one after the other, each with its own sound: the top back lifts off as large as it lay there, flies to its place and is that card when it lands. Everybody gets their cards in turn: those of the others fly between yours and slide under their name, so a hand of ten takes hardly longer than alone and no deal takes more than 2.1 seconds. The deck gets lower with its last cards. When none are left, the last one leaves an empty table, otherwise the rest moves beside its number. A deck never fades away. This never happens after a reload. Moves wait until the shuffle ends, and computer players, the coach and messages from the server wait until everybody has their cards.
- **Events:** a beaten royal topples and its name and health change with it, a joining royal flies to the player, a potion rises, an avoided room returns to the pile, a closed room turns over.
- **Cards of others:** in Regicide, Inferno and Cuttle a card that somebody plays from a hidden hand flies from their seat to the middle, lies there large on a `night` sheet with what it does (`Spotlight`), and goes on to its place as the move takes effect. 3.2 seconds for one card, 0.5 more for each further one. The whole screen is the button to go on sooner. How long a computer waits after that is counted in `follow.ts`, on the phone and on the server.
- **A blow in Regicide:** a cut of light in the colour of the attack runs over the royal and scraps of paper fly off. A royal that dies is cut in two, and the next one comes after both halves have slid away. Hearts carry cards from the discard pile into the tavern, diamonds carry them from the tavern to the players.
- **Your turn to pay in Regicide:** the edge of the screen glows in Danger Red and the royal leans over you and hovers, 0.3rem in 2.6 seconds, until the hit is paid. This is the one motion that goes on by itself. It stays this small because the player adds up cards.
- **Effects:** recoil, lunge, pop, shake, flash and rise last a fixed 320 to 480ms. The beat decides when most of them begin.
- **Changes:** the difference floats away from its number with a sign.
- **Walking in Loot the Loop:** the footprints count every room they pass (0.55 beats each), every step is heard as a footprint reaches its room, and the row pushes along below as one piece. A room that leaves on the left comes back on the right behind the last one, never while it is still seen on the left. Then the new room flies up and turns over, and loot flies to the ring, where the coins ring as it lands. A tap skips ahead. The row can be dragged to look further and starts at the far left again after each move.
- **Reduced motion:** all of it lasts 1ms without a delay, and the new state is there at once.

### Sound

Short recordings follow the motion they belong to (`cues.ts`), and a sound names what happened: cards slide, a blade is drawn, a book closes, rock crumbles, a boarded window creaks. What happens all the time is soft and a hit is loud, by about 8 dB at most (`LEVELS`). A new recording is measured and gets its level before it is used.

Collapsi has its own voice, because its stones are no cards: every step of a pawn is a note on wooden bars, each higher than the one before, and the stone it leaves sinks with a low, soft tone. With sliding stones the order of the rules is also the order on the screen: the pawn walks, rests for a moment, and only then the line slides and takes it along. Last of all the board shrinks or grows to show every stone. At the start the stones are laid first, then the pawns are put on them one by one. The four notes of a won round come from the same bars.

Whoever leaves a table leaves it at once: what was still to be dealt or heard stops, and nothing of it goes on behind the next page.

**The Cause and Effect Rule.** Motion shows what a move caused. Nothing moves to decorate or to idle, except the royal that waits for its payment, and only a finished game is celebrated or mourned.

**The Never Wait Rule.** Motion never blocks a touch. State changes at once, transitions and floating numbers ignore the pointer, and no control waits for an animation to end. The shuffle of a new game or round is the only pause, 1450ms. A browser ignores touches on everything that travels, so only the card inside a button gets `travels`, never the button, and the page itself stays out of the transition.

## Do's and Don'ts

### Do:

- **Do** start a new game by giving `data-game` its five colours and a `--beat`, then its stage, table and card pictures.
- **Do** use `GameFrame`, `ActionPanel`, `CardFace`, `Meter` and `ConfirmButton`, so controls work the same in every game.
- **Do** ring the chosen card with 4px of `light` and raise it.
- **Do** dim a card to 55% only when it cannot join the current choice.
- **Do** show the result of a move on its button and in the hint before it is made.
- **Do** keep the upper left quarter of every card picture calm, and dark on backlit cards, without text or suit shapes in the picture.
- **Do** make pictures as layered cut paper with crisp edges and a single backlight, original to this site.
- **Do** keep every touch target at 44px or more, also on phones up to 640px high.

### Don't:

- **Don't** use green felt, gold buttons or casino ornament.
- **Don't** give a stage a second light or borrow another game's colours.
- **Don't** let art compete with number and suit, or shrink the rank to make room for a figure.
- **Don't** invent a new look for a card state that already has one.
- **Don't** raise a disabled or empty field with cream or a shadow; it stays recessed.
- **Don't** tell suits, gains or losses apart by colour alone.
- **Don't** end a paper layer with a straight border, a wave or a gradient.
- **Don't** let motion delay the next touch or run without a cause.
