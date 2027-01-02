# Ace & Ember

Only what the code does not say by itself. `PRODUCT.md` holds what each game does and which decisions are the owner's. `DESIGN.md` holds the look: read it before changing anything visible.

- Packages come from `aube`. `aube run check` is the whole check, and `aube run browser` builds the site and plays a stretch of every game in Chrome. It notices errors, missing pictures and buttons outside the screen, but not ugly ones, so look at a visible change yourself: phone, tablet and desktop, English and German.
- React is replaced by `@tanstack/redact` in the build. If something works in React's documentation and not here, suspect that first.
- TanStack Router and Start bring their own guides, in `skills/` inside their packages.

## Rules that are easy to break

- **Hidden cards.** A phone only ever gets `viewFor(state, seat)`. What a computer plays or says comes from what its own seat can see.
- **Saved games.** A game lies on phones and in tables for weeks. Changing a state needs a schema that still reads the old form.
- **Rules are plain functions** of state and action. Phone, server, computer players and lessons share them. Chance comes from the seed in the state, so every game can be repeated.
- **Two languages, side by side:** `t(english, german)`, inside `spoken` where it is not in a function. The server speaks both at once.
- **The free plan of Cloudflare** counts stored rows. A move at a shared table writes one.
- **The start page** waits for no board and no rule text. What the boards share comes once it stands.
- **52 Duels** is sold. Its sheets, heroes and wording stay out of this public repository, and so does every password.

## A new game

The type check finds most places once the name stands in `src/games/catalog.ts`. These it does not find, and most tests pass over them in silence:

- `src/games/follow.ts` and `src/games/ui/spotlight.tsx`: cards that others play from a hidden hand, shown large, with a sentence. Forgotten, they stay unseen or get the words of Cuttle.
- `src/games/ui/lesson-player.tsx`: `SOLO`. Forgotten, the lesson of a game for one breaks when it is opened.
- `src/games/ui/table-setup.tsx`: its options. `src/lessons/topics.ts`: lessons beyond the first.
- `src/routes/index.tsx`: `statusOf`, what the start page says of a running game. `src/games/catalog.ts`: `valueFor`, the number printed on a card.
- `src/styles.css`: its five colours and its beat under `data-game`. `src/lib/mat.ts`: if it gets a play mat.
- `test/`: its name in the lists of `bot-games.ts`, `bots-knowledge.test.ts` (nobody sees a hidden card), `chatter.test.ts`, `company.test.ts` and `values.test.ts`.
- `README.md`, `PRODUCT.md`, `DESIGN.md`.
