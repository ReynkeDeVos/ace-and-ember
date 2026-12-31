# Ace & Ember

Card games for one deck and one phone. Open the site and play, no account needed.

![The start page and seven of the twelve games on a phone](docs/screens.webp)

| Game                  | Players                                     | Design                                    |
| --------------------- | ------------------------------------------- | ----------------------------------------- |
| Regicide              | Solo, or 2 to 4 players on their own phones | Paul Abrahams, Luke Badger, Andy Richdale |
| Scoundrel             | Solo                                        | Zach Gage, Kurt Bieg                      |
| Loot the Loop         | Solo                                        | Wilhelm Su                                |
| Gin Rummy             | 2 or 3 players                              | Elwood T. Baker                           |
| Cuttle                | 2 to 4 players                              | Traditional, rules of cuttle.cards        |
| Duel 52               | Solo, or 2 to 4 players                     | Judd Madden, Nina Riddell                 |
| Regicide: Crown Duels | 2 players                                   | Badgers from Mars                         |
| Treasure, in Spades   | Solo                                        | D. Teuber                                 |
| Card Capture          | Solo                                        | Lucas Gentry                              |
| The Emissary          | Solo                                        | Wilhelm Su                                |
| Dead Center           | Solo                                        | Wilhelm Su, after Tom Francis             |
| Collapsi              | 2 to 4 players                              | Mark S. Ball                              |

- The original rules are enforced, and the table explains every move. Official variants, such as Heroes & Bannermen for Duel 52, are chosen in the lobby.
- Every game has a lesson of a few minutes. It is one real game with a prepared deck, from the first move to the end, and a coach explains the rules and special cases while you play. It begins with the deck itself: which cards are used and which pile they go to.
- Every game for several players can also be played against the computer, and in Regicide the computer sits on your side. It runs on the phone and sees no more cards than a player would.
- Unfinished games and records are saved on the phone, with an anonymous copy on the server.
- A table with friends is shared with a link or a five-letter code. Phones can lock or lose their connection and come back to the same hand.
- Every game has music and motion at its own pace, calm in Regicide and fast in Loot the Loop. Short card sounds tell what just happened. Music and sounds can be switched off separately.

## Development

Needs Node 26 and [aube](https://aube.jdx.dev/).

```sh
aube install
aube run dev      # http://localhost:3000
aube run check    # format, lint, types and tests
```

To try a table with real phones in your network, run `aube run dev --host`.

## Deployment

Everything runs on Cloudflare: one Worker for the site and two SQLite Durable Object classes, `RegicideTable` for running tables of every game and `Vault` for saved profiles.

```sh
aube exec cf auth login
aube run deploy
```

## How it is built

- `src/games/*.ts` holds the rules as pure functions. The phone and the server use the same code.
- `src/games/ui` holds the tables. `src/games/tables.ts` and `duel-tables.tsx` list the games that friends can play together.
- `src/lessons` holds the lessons: a prepared table, and what the coach says before each move. They run on the normal boards with the normal rules.
- `src/bots` holds the computer players. They imagine many tables that fit what they can see, play on in the head and take the move that did best (Information Set Monte Carlo tree search). Gin Rummy counts cards instead. All of it runs in a web worker, without a server or a language model.
- `src/server` holds the API and the Durable Objects. A player only ever receives their own hand.
- `test` checks the rules, including thousands of random moves, plays every lesson from start to end and lets the computer play every table game.

TanStack Start on TanStack Redact, TypeScript 7 (tsrs), Tailwind 4, shadcn/ui on Base UI, Zod, oxlint and oxfmt.

## Credits

This is a private fan project. It is not connected to the authors or publishers of the games. The illustrations were made with ChatGPT for this site and copy no published artwork. The music and the card sounds are CC0 from OpenGameArt and are credited on the site.

## License

Code and illustrations: [GNU General Public License](LICENSE), version 3 or later. Music (`public/music`) and sounds (`public/sfx`) stay CC0. The names and rules of the games belong to their authors.
