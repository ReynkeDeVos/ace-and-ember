import { ExternalLink, FileText } from 'lucide-react'
import { lazy, Suspense, type ReactNode } from 'react'

import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { ABOUT, type About } from '#/games/about'
import { GAME_INFO, levelName, playersOf, sideName, sideOf, type GameId } from '#/games/catalog'
import { t } from '#/lib/language'

import { Part } from './rules-parts'

// Long, and the start page needs them only for whoever asks.
const Rules = lazy(async () => ({ default: (await import('#/components/rules')).Rules }))

/** The info button of a game: what it is, for somebody who has never heard of it. */
export function AboutGame({ game, size }: { game: GameId; size: 'default' | 'stage' }) {
  const { name, level, minutes } = GAME_INFO[game]
  const { what, kind, by, published, version, deck, like, how, links } = ABOUT[game]()
  return (
    <Drawer>
      <DrawerTrigger
        render={
          <Button
            variant="quiet"
            size={size}
            aria-label={t(`Info on ${name}`, `Info zu ${name}`)}
          />
        }
      >
        Info
      </DrawerTrigger>
      <DrawerContent
        game={game}
        title={name}
        description={what}
        footer={
          <>
            <ReadRules game={game} />
            <DrawerClose render={<Button variant="quiet">{t('Close', 'Schließen')}</Button>} />
          </>
        }
      >
        <Facts
          facts={[
            [t('Type', 'Art'), kind],
            [t('Designed by', 'Spielidee'), by],
            [t('Published', 'Erschienen'), published],
            ...(version ? [[t('Edition', 'Regelstand'), version] as [string, string]] : []),
            [
              t('Players', 'Personen'),
              sideOf(game)
                ? `${playersOf(game)}, ${sideName(game).toLowerCase()}`
                : playersOf(game),
            ],
            [t('Time', 'Dauer'), t(`about ${minutes} minutes`, `etwa ${minutes} Minuten`)],
            [t('Difficulty', 'Anspruch'), levelName(level)],
            [t('Cards', 'Karten'), deck],
            [t('Similar to', 'Ähnlich wie'), like],
          ]}
        />
        <Part title={t('How it plays', 'So spielt es sich')}>
          <ul className="list-disc space-y-1.5 pl-5 marker:text-light">
            {how.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Part>
        <Links {...links} />
      </DrawerContent>
    </Drawer>
  )
}

/** The same rules as at the table, in the language of the site. */
function ReadRules({ game }: { game: GameId }) {
  return (
    <Drawer>
      <DrawerTrigger render={<Button>{t('Read the rules', 'Regeln lesen')}</Button>} />
      <DrawerContent
        game={game}
        title={t(`Rules of ${GAME_INFO[game].name}`, `Regeln von ${GAME_INFO[game].name}`)}
        footer={<DrawerClose render={<Button variant="quiet">{t('Back', 'Zurück')}</Button>} />}
      >
        <Suspense fallback={<div className="h-dvh" />}>
          <Rules game={game} />
        </Suspense>
      </DrawerContent>
    </Drawer>
  )
}

function Facts({ facts }: { facts: [name: string, value: string][] }) {
  return (
    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-lg">
      {facts.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-paper-dim">{name}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The booklet of the author, below our own rules at a table. It opens beside the game. */
export function Rulebook({ game }: { game: GameId }) {
  const { rules } = ABOUT[game]().links
  if (!rules.en) return null
  return (
    <ul className="mt-5">
      <Both name={t('Original rulebook', 'Original-Regelheft')} links={rules} />
    </ul>
  )
}

/** Both languages, whatever the site speaks. */
function Links({ bgg, site, shop, rules, video, more }: About['links']) {
  return (
    <Part title={t('Read and watch more', 'Mehr dazu')}>
      <ul className="-my-1">
        <LinkRow name={t('Game', 'Spiel')}>
          {site && <Out href={site}>{t('Website', 'Webseite')}</Out>}
          <Out href={bgg}>BoardGameGeek</Out>
        </LinkRow>
        {shop && (
          <LinkRow name={t('Buy the game', 'Spiel kaufen')}>
            <Out href={shop.url}>{shop.name}</Out>
          </LinkRow>
        )}
        <Both name={t('Rulebook', 'Regelheft')} links={rules} />
        <Both name={t('Video', 'Erklärvideo')} links={video} />
        {more?.map((links) => (
          <Both key={links.name} name={links.name} links={links} />
        ))}
      </ul>
      {!rules.de && !video.de && (
        <p className="text-base text-paper-dim">
          {t(
            'The links are only in English. Our own rules and “Learn” also speak German.',
            'Die Links gibt es nur auf Englisch. Unsere eigenen Regeln und „Lernen“ können auch Deutsch.',
          )}
        </p>
      )}
    </Part>
  )
}

function Both({ name, links: { en, de } }: { name: string; links: { en?: string; de?: string } }) {
  if (!en && !de) return null
  return (
    <LinkRow name={name}>
      {en && (
        <Out href={en} lang="en" about={name}>
          English
        </Out>
      )}
      {de && (
        <Out href={de} lang="de" about={name}>
          Deutsch
        </Out>
      )}
    </LinkRow>
  )
}

function LinkRow({ name, children }: { name: string; children: ReactNode }) {
  return (
    <li className="flex items-baseline gap-x-4 wrap-normal">
      {/* A long name wraps before the links do. */}
      <span className="shrink-99 grow py-2 leading-snug text-pretty">{name}</span>
      <span className="flex flex-wrap justify-end gap-x-4">{children}</span>
    </li>
  )
}

function Out({
  href,
  lang,
  about,
  children,
}: {
  href: string
  lang?: string
  /** What the link leads to, when its own words name only the language. */
  about?: string
  children: string
}) {
  const isPdf = /\.pdf(?:#|$)/.test(href)
  const Icon = isPdf ? FileText : ExternalLink
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 items-center gap-1.5 font-bold whitespace-nowrap underline decoration-paper/50 underline-offset-4 hover:decoration-current"
    >
      {about && <span className="sr-only">{about}: </span>}
      <span>
        <span lang={lang}>{children}</span>
        {isPdf && ' (PDF)'}
      </span>
      <Icon className="size-4.5" aria-hidden="true" />
    </a>
  )
}
