import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { buttonVariants } from '#/components/ui/button'
import { t } from '#/lib/language'
import { TRACKS } from '#/lib/music'
import { SOUND_SOURCES } from '#/lib/sound'

export const Route = createFileRoute('/credits')({
  ssr: false,
  head: () => ({
    meta: [{ title: t('Credits and data | Ace & Ember', 'Quellen und Daten | Ace & Ember') }],
  }),
  component: Credits,
})

/** A function, because the server speaks both languages. */
const credited = () => [
  {
    name: 'Regicide',
    by: t(
      'Paul Abrahams, Luke Badger and Andy Richdale, published by Badgers from Mars',
      'Paul Abrahams, Luke Badger und Andy Richdale, erschienen bei Badgers from Mars',
    ),
    url: 'https://www.badgersfrommars.com/regicide',
  },
  {
    name: 'Regicide: Inferno',
    by: t(
      'Badgers from Mars. The pictures here are our own',
      'Badgers from Mars. Die Bilder hier sind unsere eigenen',
    ),
    url: 'https://boardgamegeek.com/boardgame/460927/regicide-inferno',
  },
  {
    name: 'Scoundrel',
    by: t('Zach Gage and Kurt Bieg, 2011', 'Zach Gage und Kurt Bieg, 2011'),
    url: 'http://stfj.net/art/2011/Scoundrel.pdf',
  },
  {
    name: 'Loot the Loop',
    by: t('Wilhelm Su, from the Isaludo collection', 'Wilhelm Su, aus der Isaludo-Sammlung'),
    url: 'https://boardgamegeek.com/boardgame/358081/loot-the-loop',
  },
  {
    name: 'Gin Rummy',
    by: t(
      'Elwood T. Baker, 1909, with the rules as written down on pagat.com',
      'Elwood T. Baker, 1909, mit den Regeln von pagat.com',
    ),
    url: 'https://www.pagat.com/rummy/ginrummy.html',
  },
  {
    name: 'Cuttle',
    by: t(
      'Unknown players in the 1970s. Rules from cuttle.cards',
      'Unbekannt, aus den 1970er-Jahren. Regeln von cuttle.cards',
    ),
    url: 'https://www.cuttle.cards/rules',
  },
  {
    name: 'Duel 52',
    by: t(
      'Judd Madden and Nina Riddell, with the expansion Heroes & Bannermen',
      'Judd Madden und Nina Riddell, mit der Erweiterung Heroes & Bannermen',
    ),
    url: 'https://juddmadden.com/duel52/',
  },
  {
    name: '52 Duels',
    by: t(
      'Matthew Dunstan and Rory Muldoon, Postmark Games. The heroes here are our own',
      'Matthew Dunstan und Rory Muldoon, Postmark Games. Die Helden hier sind unsere eigenen',
    ),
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
    url: 'https://boardgamegeek.com/boardgame/484436/treasure-in-spades',
  },
  {
    name: 'Card Capture',
    by: 'Lucas Gentry, 2018',
    url: null,
  },
  {
    name: 'The Emissary',
    by: t('Wilhelm Su, from the Isaludo collection', 'Wilhelm Su, aus der Isaludo-Sammlung'),
    url: 'https://boardgamegeek.com/filepage/301674/isaludo-collection',
  },
  {
    name: 'Dead Center',
    by: t(
      'Wilhelm Su, based on Gridcannon by Tom Francis',
      'Wilhelm Su, nach Gridcannon von Tom Francis',
    ),
    url: 'https://boardgamegeek.com/boardgame/385582',
  },
  {
    name: 'Collapsi',
    by: t('Mark S. Ball of Riffle Shuffle & Roll', 'Mark S. Ball von Riffle Shuffle & Roll'),
    url: 'https://riffleshuffleandroll.itch.io/collapsi',
  },
]
/** A track can play in several games. */
const RECORDINGS = [...new Set(Object.values(TRACKS).flat()), ...SOUND_SOURCES]
const link =
  'inline-flex min-h-11 min-w-11 items-center font-bold underline decoration-paper/50 underline-offset-4 hover:decoration-current'

function Credits() {
  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 pt-safe pb-10">
      <Link
        to="/"
        aria-label={t('Back to all games', 'Zurück zu allen Spielen')}
        className={buttonVariants({ variant: 'bare', size: 'icon', className: '-ml-3' })}
      >
        <ArrowLeft className="size-6" />
      </Link>
      <h1 className="mt-2 text-5xl">{t('Credits and data', 'Quellen und Daten')}</h1>

      <h2 className="mt-8 text-3xl">{t('The games', 'Die Spiele')}</h2>
      <ul className="mt-2 space-y-3 text-lg">
        {credited().map((game) => (
          <li key={game.name}>
            {game.url ? (
              <a href={game.url} className={link}>
                {game.name}
              </a>
            ) : (
              <strong>{game.name}</strong>
            )}
            <p>{game.by}.</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-lg">
        {t(
          'Ace & Ember is a private fan project and is not connected to the authors or publishers.',
          'Ace & Ember ist ein privates Fanprojekt und steht in keiner Verbindung zu den Menschen oder Verlagen hinter den Spielen.',
        )}
      </p>

      <h2 className="mt-8 text-3xl">{t('Music and sounds', 'Musik und Geräusche')}</h2>
      <p className="mt-3 text-lg">
        {t(
          'Beneath the Ash was made for this site with OpenAI Sound. All other recordings are in the public domain (CC0).',
          'Beneath the Ash wurde mit OpenAI Sound für diese Seite erstellt. Alle anderen Aufnahmen sind gemeinfrei (CC0).',
        )}
      </p>
      <ul className="mt-2 text-lg">
        {RECORDINGS.map((track) => (
          <li key={track.source}>
            <a href={track.source} className={link}>
              {track.title}
            </a>{' '}
            {t('by', 'von')} {track.artist}
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-3xl">{t('Pictures', 'Bilder')}</h2>
      <p className="mt-3 text-lg">
        {t(
          'The illustrations were made with ChatGPT for this site.',
          'Die Illustrationen wurden mit ChatGPT für diese Seite erstellt.',
        )}
      </p>

      <h2 className="mt-8 text-3xl">{t('The code', 'Der Code')}</h2>
      <p className="mt-3 text-lg">
        {t(
          <>
            The site is free software under the GPL, version 3 or later.
            <br />
            <a href="https://github.com/ReynkeDeVos/ace-and-ember" className={link}>
              Source code on GitHub
            </a>
          </>,
          <>
            Die Seite ist freie Software unter der GPL, Version 3 oder neuer.
            <br />
            <a href="https://github.com/ReynkeDeVos/ace-and-ember" className={link}>
              Quellcode auf GitHub
            </a>
          </>,
        )}
      </p>

      <h2 className="mt-8 text-3xl">{t('Your data', 'Deine Daten')}</h2>
      <p className="mt-3 text-lg">
        {t(
          'Your games, records and table name are stored on this phone. A cookie keeps a copy of your records, name and settings, so they are not lost when the browser cleans up. An unfinished game has no copy. Copies that were kept on the server before delete themselves within 400 days. Other cookies remember the language and the game played last. There is no account and no tracking.',
          'Deine Spiele, Rekorde und dein Name am Tisch liegen auf diesem Handy. Ein Cookie behält eine Kopie deiner Rekorde, deines Namens und deiner Einstellungen, damit sie nicht verloren gehen, wenn der Browser aufräumt. Ein angefangenes Spiel hat keine Kopie. Kopien, die früher auf dem Server lagen, löschen sich innerhalb von 400 Tagen selbst. Weitere Cookies merken sich die Sprache und das zuletzt gespielte Spiel. Es gibt kein Konto und kein Tracking.',
        )}
      </p>
    </main>
  )
}
