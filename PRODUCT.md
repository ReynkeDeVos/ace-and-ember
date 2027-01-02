# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TanStack Start, React with React Compiler, TypeScript, Tailwind, shadcn/ui, Zod, TanStack Query where it earns its place. Hosted entirely on Cloudflare: finished static pages for everything played alone, which cost nothing however many people come, and a Worker with Durable Objects (SQLite) only for shared tables and the backup of records. Tooling: oxlint, oxfmt, tsrs, Node LTS, aube.

## Users

Primarily the owner, playing on a smartphone, one-handed, often in the evening. Occasionally friends who join a table, each on their own phone. Games without hidden cards can also be played by everybody on one device. No account is ever needed to play.

## Product Purpose

A portal of card games that are played with a standard deck. It opens fast on a phone, remembers an unfinished game, and lets friends join a table with a link or a short code. Success is picking the phone up and being mid-game within seconds.

## Positioning

The real rules of modern standard-deck games, enforced and explained at the table, with solo play that needs no login and tables shared across several phones.

## Operating Context

Mostly portrait phone screens and touch input, sometimes a tablet, a Full HD or a 4K desktop, intermittent mobile connections, screens that lock mid-game. Music on or off at any time.

## Capabilities and Constraints

- Regicide: solo, or co-op for 2 to 4 players on separate phones. Official rules by Badgers from Mars.
- Regicide: Inferno: solo, or co-op for 2 to 4 players. Official rules by Badgers from Mars, with a fifth suit. Two things are decided by the site so that nobody has to ask around: the rest of what a mage finds is discarded with the weakest card on top, and a Jester that nobody takes stays with whoever played it. A player is only asked to add a card when somebody holds one that fits. That gives a little away, but nobody is asked after every attack for nothing.
- Scoundrel: solo only. Original rules by Zach Gage and Kurt Bieg (2011). A used weapon only hits strictly lower monsters than its last kill (user decision).
- Loot the Loop, The Emissary, Dead Center: solo only. Rules by Wilhelm Su.
- Card Capture (Lucas Gentry) and Treasure, in Spades (D. Teuber): solo only.
- Gin Rummy: 2 or 3 players, or 4 in two teams with two hands at the same time. Oklahoma is an option for 2 and 3.
- Cuttle: 2 to 4 players, rules of cuttle.cards. Two can play a match until one has won twice, and four a cup of duels with single or double elimination. The seasons and rankings of cuttle.cards are left out, because this site has no accounts.
- Duel 52: solo, or 2 to 4 players, with its official variants and the Heroes & Bannermen expansion.
- 52 Duels: 2 players, or solo against a Nemesis. Rules by Matthew Dunstan and Rory Muldoon. The six heroes are our own, because the original ones are printed sheets that are sold.
- Regicide: Crown Duels: 2 players. Rules by Badgers from Mars, without the advanced rule in which a royal stands aside.
- Collapsi: 2 to 4 players. Rules by Mark S. Ball.
- Only official variants. House rules are a later topic (user decision).
- Every game has a lesson. It is one continuous game with a prepared deck on the normal board, and it teaches all rules by playing. Before the first card is dealt, the whole deck lies open and the coach shows what each part of it is for. The table is only cleared, in view of the player, when a rule needs a different one.
- Every table game can be played against one to three computer players, easy or strong. In Regicide and Inferno they are companions and always do their best. They never use a card that a player could not see. These games stay on the phone.
- Computer players can also take free seats at a shared table. Anyone in the lobby chooses how many. They think on the server, so no phone ever gets a hidden card, and they play on while phones are locked. A friend who joins a full table takes the place of a computer. What they say is chosen on the server too, so everybody reads the same at the same time, each in their own language. The server also says when each computer move is shown, so all phones stay together. Where two games run side by side, everybody hears the computers of both, and a game between computers goes along at about the pace of yours. What they say only comes from what the speaker can know from its own seat.
- Nobody has to guess what somebody else played. In Regicide, Inferno and Cuttle their cards lie large in the middle with a sentence before they take effect, long enough to read without hurry, and a tap anywhere on the screen goes on at once. In every game a computer waits until its last move could be followed: longer after a spell or a new royal than after a plain card.
- Every game can be looked at again once it is over: the table as it ended, and the last moves one by one, each with a sentence. In a cup that is the player's own duel. Nobody sees more than they saw in the game.
- Computer players talk now and then. What they say comes only from what the player can see too, and in Regicide and Inferno it stays within the rule on table talk: nothing about cards in the hand. After a Jester they may say whether they would like to go next, and they heed the same signal from the player. A computer that chooses waits for that answer: without an end for a person who plays with computers alone, and half a minute at most when there are several people. Once everybody has answered, it chooses after a moment.
- The start page marks every game with a difficulty (easy, medium, hard) and a length in minutes. Both are estimates.
- Unfinished games are saved on the phone only. Best scores, name and settings are also kept in a cookie. No login.
- The site stays within Cloudflare's free plan. When its share for the day is used up, only shared tables pause and say so; games against the computer go on.
- After one visit with a connection every game starts without one: alone, against the computer, on one device, and the lessons. Pictures of a game are kept once it has been opened. Shared tables need a connection and say so, and music is not kept. A new version of the site arrives at the next visit with a connection, never in the middle of a game.
- Every game has its own background music that can be switched on and off.
- Music and motion keep the pace of the game: Regicide is slow and leaves room to think, Scoundrel is brisk, Loot the Loop is very fast, and every other game has its own beat. Motion shows what a move caused and never blocks the next touch.
- The whole site speaks English and German: pages, rules, lessons and what a table says. A switch on the start page changes it at once, without a pause in the music, and before that the browser decides. Both texts stand next to each other in the code, as `t(english, german)`, inside `spoken` where they are not in a function. Names of games stay as they are. Cards show A, B, D, K in German.

## Brand Commitments

Name: Ace & Ember (user decision). Illustrations are generated with ChatGPT for each game and must not copy the published art of the original games. Regicide follows the principle of its newer edition: every number card is a character, and each suit is one guild (hearts healers, diamonds bards, clubs fighters, spades shield bearers).

## Evidence on Hand

Official rule PDFs for Regicide and Scoundrel, RulesPal transcriptions for Loot the Loop and Dead Center, the rule pages of the other games' authors. No testimonials, player counts or press exist; do not invent any.

## Product Principles

1. Cards are readable at arm's length before anything else.
2. The rules are enforced exactly; the table always explains why a move is not possible.
3. Playing starts at once. Nothing stands between opening the site and the first card.
4. Each game has its own mood; the controls work the same everywhere.
5. Nothing is lost when the phone locks or the connection drops.

## Accessibility & Inclusion

Suits must be distinguishable without colour. Touch targets of at least 44px. Reduced motion is respected.
