# Ace & Ember

Card games for one deck and one phone. Open the site and play, no account needed.

![Ace & Ember with Regicide on the front stage](docs/screens.webp)

| Game          | Players                                     | Design                                    |
| ------------- | ------------------------------------------- | ----------------------------------------- |
| Regicide      | Solo, or 2 to 4 players on their own phones | Paul Abrahams, Luke Badger, Andy Richdale |
| Scoundrel     | Solo                                        | Zach Gage, Kurt Bieg                      |
| Loot the Loop | Solo                                        | Wilhelm Su                                |

- The original rules are enforced, and the table explains every move.
- Unfinished games and records are saved on the phone, with an anonymous copy on the server.
- A Regicide table is shared with a link or a five-letter code. Phones can lock or lose their connection and come back to the same hand.
- Every game has music and motion at its own pace, calm in Regicide and fast in Loot the Loop. The music can be switched off.

## Development

Needs Node 26 and [aube](https://aube.jdx.dev/).

```sh
aube install
aube run dev      # http://localhost:3000
aube run check    # format, lint, types and tests
```

To try a table with real phones in your network, run `aube run dev --host`.

## Deployment

Everything runs on Cloudflare: one Worker for the site and two SQLite Durable Object classes, `RegicideTable` for running tables and `Vault` for saved profiles.

```sh
aube exec cf auth login
aube run deploy
```

## How it is built

- `src/games/*.ts` holds the rules as pure functions. The phone and the server use the same code.
- `src/games/ui` holds the three tables.
- `src/server` holds the API and the Durable Objects. A player only ever receives their own hand.
- `test` checks the rules, including thousands of random moves.

TanStack Start on TanStack Redact, TypeScript 7 (tsrs), Tailwind 4, shadcn/ui on Base UI, Zod, oxlint and oxfmt.

## Credits

This is a private fan project. It is not connected to the authors or publishers of the games. The illustrations were made with ChatGPT for this site and copy no published artwork. The music is CC0 from OpenGameArt and is credited on the site.
