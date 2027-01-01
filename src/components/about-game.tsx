import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { ABOUT } from '#/games/about'
import { GAME_INFO, levelName, playersOf, sideName, sideOf, type GameId } from '#/games/catalog'
import { t } from '#/lib/language'

import { Part } from './rules-parts'

/** The info button of a game: what it is, for somebody who has never heard of it. */
export function AboutGame({ game, size }: { game: GameId; size: 'default' | 'stage' }) {
  const { name, level, minutes } = GAME_INFO[game]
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
        description={ABOUT[game]().what}
        footer={<DrawerClose render={<Button variant="quiet">{t('Close', 'Schließen')}</Button>} />}
      >
        <Facts
          facts={[
            [t('Type', 'Art'), ABOUT[game]().kind],
            [
              t('Players', 'Spieler'),
              sideOf(game)
                ? `${playersOf(game)}, ${sideName(game).toLowerCase()}`
                : playersOf(game),
            ],
            [t('Time', 'Dauer'), t(`about ${minutes} minutes`, `etwa ${minutes} Minuten`)],
            [t('Difficulty', 'Niveau'), levelName(level)],
            [t('Cards', 'Karten'), ABOUT[game]().deck],
            [t('Reminds of', 'Erinnert an'), ABOUT[game]().like],
          ]}
        />
        <Part title={t('How it plays', 'So spielt es sich')}>
          <ul className="list-disc space-y-1.5 pl-5 marker:text-light">
            {ABOUT[game]().how.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Part>
        <Links game={game} />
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
function Links({ game }: { game: GameId }) {
  const { bgg, rules, video } = ABOUT[game]().links
  return (
    <Part title={t('Read and watch more', 'Mehr dazu')}>
      <ul className="-my-1">
        <LinkRow name={t('Page about the game', 'Seite zum Spiel')}>
          <Out href={bgg}>BoardGameGeek</Out>
        </LinkRow>
        <Both name={t('Rules', 'Regeln')} links={rules} />
        <Both name={t('Video', 'Erklärvideo')} links={video} />
      </ul>
      {/* Every game has both in German, or neither. */}
      {!rules.de && (
        <p className="text-base text-paper-dim">
          {rules.en
            ? t(
                'We know of no rules or video in German. “Learn” teaches you the whole game in German too.',
                'Regeln und Videos auf Deutsch kennen wir leider nicht. Unter „Lernen“ zeigen wir dir das ganze Spiel auf Deutsch.',
              )
            : t(
                'We know of no video in German. “Learn” teaches you the whole game in German too.',
                'Ein Video auf Deutsch kennen wir leider nicht. Unter „Lernen“ zeigen wir dir das ganze Spiel auf Deutsch.',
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
      className="flex min-h-11 items-center gap-1.5 font-bold underline decoration-paper/50 underline-offset-4"
    >
      {about && <span className="sr-only">{about}: </span>}
      <span lang={lang}>{children}</span>
      <ExternalLink className="size-4.5" aria-hidden="true" />
    </a>
  )
}
