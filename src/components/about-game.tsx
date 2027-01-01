import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { ABOUT, type About } from '#/games/about'
import { GAME_INFO, levelName, playersOf, sideName, sideOf, type GameId } from '#/games/catalog'
import { t } from '#/lib/language'

import { Part } from './rules-parts'

/** The info button of a game: what it is, for somebody who has never heard of it. */
export function AboutGame({ game, size }: { game: GameId; size: 'default' | 'stage' }) {
  const { name, level, minutes } = GAME_INFO[game]
  const { what, kind, deck, like, how, links } = ABOUT[game]()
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
        footer={<DrawerClose render={<Button variant="quiet">{t('Close', 'Schließen')}</Button>} />}
      >
        <Facts
          facts={[
            [t('Type', 'Art'), kind],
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

/** Both languages, whatever the site speaks. */
function Links({ bgg, rules, video }: About['links']) {
  return (
    <Part title={t('Read and watch more', 'Mehr dazu')}>
      <ul className="-my-1">
        <LinkRow name={t('Game', 'Spiel')}>
          <Out href={bgg}>BoardGameGeek</Out>
        </LinkRow>
        <Both name={t('Rules', 'Regeln')} links={rules} />
        <Both name={t('Video', 'Erklärvideo')} links={video} />
      </ul>
      {/* Every game has both in German, or neither. */}
      {!rules.de && (
        <p className="text-base text-paper-dim">
          {t(
            'Rules and video are only in English. “Learn” also speaks German.',
            'Regeln und Video gibt es nur auf Englisch. „Lernen“ kann auch Deutsch.',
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
    <li className="flex flex-wrap items-center gap-x-4">
      <span className="grow">{name}</span>
      {children}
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
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 items-center gap-1.5 font-bold underline decoration-paper/50 underline-offset-4 hover:decoration-current"
    >
      {about && <span className="sr-only">{about}: </span>}
      <span lang={lang}>{children}</span>
      <ExternalLink className="size-4.5" aria-hidden="true" />
    </a>
  )
}
