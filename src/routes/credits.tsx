import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { buttonVariants } from '#/components/ui/button'
import { TRACKS } from '#/lib/music'
import { SOUND_SOURCES } from '#/lib/sound'

export const Route = createFileRoute('/credits')({
  head: () => ({ meta: [{ title: 'Credits and data | Ace & Ember' }] }),
  component: Credits,
})

const GAMES = [
  {
    name: 'Regicide',
    by: 'Paul Abrahams, Luke Badger and Andy Richdale, published by Badgers from Mars',
    url: 'https://www.badgersfrommars.com/regicide',
  },
  {
    name: 'Scoundrel',
    by: 'Zach Gage and Kurt Bieg, 2011',
    url: 'http://stfj.net/art/2011/Scoundrel.pdf',
  },
  {
    name: 'Loot the Loop',
    by: 'Wilhelm Su, from the Isaludo collection',
    url: 'https://boardgamegeek.com/boardgame/358081/loot-the-loop',
  },
  {
    name: 'Gin Rummy',
    by: 'Elwood T. Baker, 1909, with the rules as written down on pagat.com',
    url: 'https://www.pagat.com/rummy/ginrummy.html',
  },
  {
    name: 'Cuttle',
    by: 'unknown players of the 1970s, with the rules of cuttle.cards',
    url: 'https://www.cuttle.cards/rules',
  },
  {
    name: 'Duel 52',
    by: 'Judd Madden and Nina Riddell, with the expansion Heroes & Bannermen',
    url: 'https://juddmadden.com/duel52/',
  },
  {
    name: '52 Duels',
    by: 'Matthew Dunstan and Rory Muldoon, Postmark Games. The heroes here are our own',
    url: 'https://www.postmarkgames.com/52-duels',
  },
  {
    name: 'Regicide: Crown Duels',
    by: 'Badgers from Mars',
    url: 'https://www.badgersfrommars.com/regicide',
  },
  {
    name: 'Treasure, in Spades',
    by: 'D. Teuber, 2026',
    url: null,
  },
  {
    name: 'Card Capture',
    by: 'Lucas Gentry, 2018',
    url: null,
  },
  {
    name: 'The Emissary',
    by: 'Wilhelm Su, from the Isaludo collection',
    url: 'https://boardgamegeek.com/filepage/301674/isaludo-collection',
  },
  {
    name: 'Dead Center',
    by: 'Wilhelm Su, based on Gridcannon by Tom Francis',
    url: 'https://boardgamegeek.com/boardgame/385582',
  },
  {
    name: 'Collapsi',
    by: 'Mark S. Ball of Riffle Shuffle & Roll',
    url: 'https://riffleshuffleandroll.itch.io/collapsi',
  },
]
/** A track can play in several games. */
const RECORDINGS = [...new Set(Object.values(TRACKS).flat()), ...SOUND_SOURCES]
const link = 'font-bold underline decoration-paper/50 underline-offset-4'

function Credits() {
  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 pt-safe pb-10">
      <Link
        to="/"
        aria-label="Back to all games"
        className={buttonVariants({ variant: 'bare', size: 'icon', className: '-ml-3' })}
      >
        <ArrowLeft className="size-6" />
      </Link>
      <h1 className="mt-2 text-5xl">Credits and data</h1>

      <h2 className="mt-8 text-3xl">The games</h2>
      <ul className="mt-3 space-y-3 text-lg">
        {GAMES.map((game) => (
          <li key={game.name}>
            {game.url ? (
              <a href={game.url} className={link}>
                {game.name}
              </a>
            ) : (
              <strong>{game.name}</strong>
            )}{' '}
            is by {game.by}.
          </li>
        ))}
      </ul>
      <p className="mt-3 text-lg">
        Ace & Ember is a private fan project and is not connected to the authors or publishers.
      </p>

      <h2 className="mt-8 text-3xl">Music and sounds</h2>
      <p className="mt-3 text-lg">All recordings are in the public domain (CC0).</p>
      <ul className="mt-3 space-y-2 text-lg">
        {RECORDINGS.map((track) => (
          <li key={track.source}>
            <a href={track.source} className={link}>
              {track.title}
            </a>{' '}
            by {track.artist}
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-3xl">Pictures</h2>
      <p className="mt-3 text-lg">The illustrations were made with ChatGPT for this site.</p>

      <h2 className="mt-8 text-3xl">The code</h2>
      <p className="mt-3 text-lg">
        The site is free software under the GPL, version 3 or later. You find the{' '}
        <a href="https://github.com/ReynkeDeVos/ace-and-ember" className={link}>
          source code on GitHub
        </a>
        .
      </p>

      <h2 className="mt-8 text-3xl">Your data</h2>
      <p className="mt-3 text-lg">
        Your games, records and table name are stored on this phone. A copy is kept on the server
        under a random number in a cookie, so nothing is lost when the browser cleans up. There is
        no account and no tracking.
      </p>
    </main>
  )
}
