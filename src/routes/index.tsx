import { createFileRoute, Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { Clock, Flame, Handshake, Smartphone, Swords, User, Users } from 'lucide-react'
import { useEffect, useState } from 'react'

import { AboutGame } from '#/components/about-game'
import { LanguageSwitch } from '#/components/language-switch'
import { LearnButton } from '#/components/learn-button'
import { MusicButton } from '#/components/music-button'
import { PaperEdge } from '#/components/paper-edge'
import { PlayButton } from '#/components/play-button'
import { describeScore } from '#/games/best-score'
import { ROYALS, royalsWon } from '#/games/capture'
import { cardName } from '#/games/cards'
import {
  GAME_INFO,
  GAMES,
  levelName,
  LEVELS,
  PLAYER_COUNTS,
  playersOf,
  sideName,
  sideOf,
  type GameId,
  isOpenGame,
  isTeam,
} from '#/games/catalog'
import { killed, ZOMBIES } from '#/games/dead'
import { KINGDOMS } from '#/games/emissary'
import { ENEMIES as INFERNO_ENEMIES, healthOf as infernoHealth } from '#/games/inferno'
import { jewelsIn } from '#/games/loop'
import { ENEMIES, healthOf } from '#/games/regicide'
import { DIAMONDS, found } from '#/games/treasure'
import { t } from '#/lib/language'
import { lastGame } from '#/lib/last-game'
import { setScene } from '#/lib/music'
import { useRun } from '#/lib/phone-runs'
import { useProfile, type Profile } from '#/lib/profile'

// Only the phone knows its language and the game it played last.
export const Route = createFileRoute('/')({
  ssr: false,
  loader: () => ({ front: lastGame() }),
  component: Home,
})

const bestOf = (best: number | null, what: string = t('Best score', 'Bestes Ergebnis')) =>
  best === null ? null : `${what} ${best}`

/** What is going on in a game right now: the running game first, then the record. */
function statusOf(game: GameId, { saves, records }: Profile): string | null {
  switch (game) {
    case 'regicide': {
      const { enemy, damage } = saves.regicide ?? {}
      if (enemy) {
        const health = healthOf(enemy)
        return t(
          `${cardName(enemy)}, ${health - (damage ?? 0)} of ${health} health left`,
          `${cardName(enemy)}, noch ${health - (damage ?? 0)} von ${health} Leben`,
        )
      }
      const { best } = records.regicide
      return best === null
        ? null
        : t(
            `Best: ${describeScore(best, ENEMIES)}`,
            `Bestes Ergebnis: ${describeScore(best, ENEMIES)}`,
          )
    }
    case 'inferno': {
      const { enemy, damage } = saves.inferno ?? {}
      if (enemy) {
        const health = infernoHealth(enemy)
        return t(
          `${cardName(enemy)}, ${health - (damage ?? 0)} of ${health} health left`,
          `${cardName(enemy)}, noch ${health - (damage ?? 0)} von ${health} Leben`,
        )
      }
      const { best } = records.inferno
      return best === null
        ? null
        : t(
            `Best: ${describeScore(best, INFERNO_ENEMIES)}`,
            `Bestes Ergebnis: ${describeScore(best, INFERNO_ENEMIES)}`,
          )
    }
    case 'scoundrel': {
      const run = saves.scoundrel
      if (run)
        return t(
          `${run.health} health, ${run.dungeon.length} cards to go`,
          `${run.health} Leben, noch ${run.dungeon.length} Karten`,
        )
      return bestOf(records.scoundrel.best)
    }
    case 'loop': {
      const raid = saves.loop
      if (raid)
        return t(
          `${jewelsIn(raid)} of 4 jewels, ${raid.loot.length} pieces of loot`,
          `${jewelsIn(raid)} von 4 Juwelen, ${raid.loot.length} Beutestücke`,
        )
      return bestOf(records.loop.best, t('Best haul', 'Beste Beute'))
    }
    case 'capture': {
      const hunt = saves.capture
      if (hunt)
        return t(
          `${royalsWon(hunt)} of ${ROYALS} nobles caught`,
          `${royalsWon(hunt)} von ${ROYALS} Adligen gefangen`,
        )
      return bestOf(records.capture.best, t('Most nobles:', 'Meiste Adlige:'))
    }
    case 'emissary': {
      const journey = saves.emissary
      if (journey)
        return t(
          `${journey.won.length} of ${KINGDOMS} courts won over`,
          `${journey.won.length} von ${KINGDOMS} Höfen überzeugt`,
        )
      return bestOf(records.emissary.best)
    }
    case 'treasure': {
      const dig = saves.treasure
      if (dig)
        return t(
          `${found(dig)} of ${DIAMONDS} diamonds, ${dig.spades} spades left`,
          `${found(dig)} von ${DIAMONDS} Juwelen, noch ${dig.spades} Spaten`,
        )
      return bestOf(records.treasure.best)
    }
    case 'dead': {
      const night = saves.dead
      if (night)
        return t(
          `${killed(night)} of ${ZOMBIES} zombies down`,
          `${killed(night)} von ${ZOMBIES} Zombies erledigt`,
        )
      return bestOf(records.dead.best, t('Most cards to spare:', 'Meiste Karten übrig:'))
    }
    case 'duel52':
      if (saves.duel52)
        return t(
          `${saves.duel52.deck.length} cards left to draw`,
          `Noch ${saves.duel52.deck.length} Karten zu ziehen`,
        )
      return records.duel52.played === 0
        ? null
        : t(
            `${records.duel52.won} of ${records.duel52.played} bets won`,
            `${records.duel52.won} von ${records.duel52.played} Wetten gewonnen`,
          )
    default: {
      const { played, won } = records[game]
      return played === 0
        ? null
        : t(`${won} of ${played} games won`, `${won} von ${played} Spielen gewonnen`)
    }
  }
}

/** What the games share comes quietly once this page stands, so that the first game opens fast. */
function warmUp() {
  // Without a connection the game asks for it again.
  // oxlint-disable-next-line no-restricted-imports
  const shared = [import('#/components/game-frame'), import('#/games/ui/table-tale')]
  void Promise.allSettled(shared)
}

/** The chosen number of players, still there after a game. Null shows every game. */
let chosen: number | null = null

function Home() {
  const { front } = Route.useLoaderData()
  const profile = useProfile()
  const [count, setCount] = useState(chosen)
  useEffect(() => setScene('home'), [])
  useEffect(warmUp, [])
  const order = [front, ...GAMES.filter((game) => game !== front)].filter(
    (game) => count === null || GAME_INFO[game].players.includes(count),
  )

  return (
    <main
      data-home
      className="bg-ground sm:grid sm:grid-cols-2 min-[75rem]:grid-cols-3 min-[112rem]:grid-cols-4 min-[180rem]:grid-cols-6"
    >
      <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-lg flex-wrap items-center justify-between pt-safe pr-2 pl-5 sm:max-w-240 sm:gap-x-6">
        <h1 className="pt-1 text-3xl text-shadow-ground text-shadow-sm">Ace & Ember</h1>
        <div className="flex items-center sm:order-last">
          <LanguageSwitch />
          <MusicButton />
        </div>
        <PlayerFilter
          count={count}
          onChange={(next) => {
            chosen = next
            setCount(next)
          }}
        />
      </header>
      {order.map((game, i) => (
        <Stage key={game} game={game} front={i === 0} count={count} profile={profile} />
      ))}
      <footer
        data-game="home"
        className="col-span-full mx-auto w-full max-w-lg px-5 pt-2 pb-safe sm:max-w-240"
      >
        <ul className="flex flex-wrap gap-x-6">
          {(
            [
              ['/imprint', t('Imprint', 'Impressum')],
              ['/privacy', t('Privacy', 'Datenschutz')],
              ['/credits', t('Credits', 'Quellen')],
            ] as const
          ).map(([to, name]) => (
            <li key={to}>
              <Link
                to={to}
                className="flex min-h-12 items-center text-lg underline decoration-paper/50 underline-offset-4 hover:decoration-current"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </footer>
    </main>
  )
}

/** Shows only the games that so many people can play. */
function PlayerFilter({
  count,
  onChange,
}: {
  count: number | null
  onChange: (count: number | null) => void
}) {
  return (
    <div
      role="group"
      aria-label={t('Number of players', 'Personenzahl')}
      className="-ml-2 flex items-center rounded-md bg-ground/80 pl-2"
    >
      <Users className="mr-1 size-5" aria-hidden="true" />
      {[null, ...PLAYER_COUNTS].map((each) => (
        <button
          key={each}
          type="button"
          aria-pressed={each === count}
          onClick={() => onChange(each)}
          className="group flex min-h-11 min-w-11 items-center justify-center text-lg leading-snug font-extrabold"
        >
          <span className="min-w-9 rounded-sm px-2 py-0.5 group-hover:bg-paper/10 group-aria-pressed:bg-paper group-aria-pressed:text-ink">
            {each === null ? t('All', 'Alle') : each === 1 ? 'Solo' : each}
          </span>
        </button>
      ))}
    </div>
  )
}

const SIDES = { team: Handshake, rivals: Swords, alone: User }

function Stage({
  game,
  front,
  count,
  profile,
}: {
  game: GameId
  front: boolean
  count: number | null
  profile: Profile | null
}) {
  const info = GAME_INFO[game]
  const Side = SIDES[sideOf(game) ?? 'alone']
  const waiting = useRun('computer', game)
    ? isTeam(game)
      ? t('Game with the computer in progress', 'Laufendes Spiel mit dem Computer')
      : t('Game against the computer in progress', 'Laufendes Spiel gegen den Computer')
    : null
  const shared = useRun('device', game)
    ? t('Game on this device in progress', 'Laufendes Spiel an diesem Gerät')
    : null
  const solo = profile?.saves[game] ? statusOf(game, profile) : null
  const running = {
    ...(solo && { solo }),
    ...(waiting && { computer: waiting }),
    ...(shared && { device: shared }),
  }
  const status = solo ?? waiting ?? shared ?? (profile && statusOf(game, profile))
  const size = front ? 'stage' : 'default'
  return (
    <section
      data-game={game}
      aria-label={info.name}
      className={cn(
        'relative isolate overflow-x-clip bg-ground',
        front ? 'col-span-full' : '-mt-3.5 grid items-end pt-5 sm:bg-night',
      )}
    >
      {/* Wide screens show the backdrop of the table beside the stage. Phones never load it. */}
      <img
        src={`/art/${game}/table.webp`}
        alt=""
        loading="lazy"
        className={cn(
          'absolute inset-0 -z-20 hidden size-full object-cover sm:block',
          front ? 'object-top' : 'mask-x-from-80% object-[50%_6%]',
        )}
      />
      {!front && (
        <>
          <PaperEdge cut="behind" className="absolute inset-x-0 top-0 text-mid" />
          <PaperEdge cut="even" className="absolute inset-x-0 top-1.5 text-ground sm:text-night" />
        </>
      )}
      <div
        className={cn(
          'relative mx-auto w-full max-w-lg',
          front
            ? 'sm:flex sm:min-h-108 sm:max-w-240 sm:items-end'
            : 'flex aspect-video items-center sm:items-end',
        )}
      >
        <img
          src={`/art/${game}/${front ? 'stage-tall' : 'stage-wide'}.webp`}
          alt=""
          fetchPriority={front ? 'high' : 'auto'}
          loading={front ? 'eager' : 'lazy'}
          className={cn(
            'absolute top-0 left-0 -z-10 max-w-none object-cover',
            front
              ? 'aspect-[4/5] w-full mask-b-from-75% sm:right-0 sm:left-auto sm:w-96 sm:mask-x-from-85%'
              : 'top-1/2 aspect-video w-[108%] -translate-y-1/2 mask-y-from-94% sm:w-full sm:mask-x-from-90%',
          )}
        />
        {front && <div className="aspect-[100/92] sm:hidden" />}
        <div
          className={cn(
            'w-full px-5',
            front ? 'pb-7 sm:w-3/5 sm:pt-24 sm:pb-10 md:w-1/2' : 'pt-4 pb-6',
          )}
        >
          <h2
            className={
              front ? 'text-6xl' : 'max-w-[48%] text-[clamp(2rem,10vw,2.25rem)] leading-[1.11]'
            }
          >
            {info.name}
          </h2>
          <p
            className={cn(
              'mt-1 text-lg leading-snug text-pretty',
              front ? 'min-h-6' : 'max-w-[46%] min-h-12',
            )}
          >
            {status ?? info.line}
          </p>
          <p className="mt-1.5 flex w-fit items-center gap-1.5 rounded-sm bg-ground/80 pr-2 text-base font-bold">
            <span className="flex" aria-hidden="true">
              {LEVELS.map((level) => (
                <Flame
                  key={level}
                  className={cn(
                    'size-4.5',
                    level <= info.level ? 'fill-light text-light' : 'text-paper/45',
                  )}
                />
              ))}
            </span>
            {levelName(info.level)}
            <Clock className="ml-2 size-4.5" aria-hidden="true" /> {info.minutes} min
          </p>
          <p className="mt-1 flex w-fit items-center gap-1.5 rounded-sm bg-ground/80 pr-2 text-base font-bold">
            <Side className="size-4.5" aria-hidden="true" />
            {sideName(game)}
            {sideOf(game) && (
              <>
                <Users className="ml-2 size-4.5" aria-hidden="true" /> {playersOf(game)}{' '}
                <span className="sr-only">{t('players', 'Personen')}</span>
              </>
            )}
          </p>
          {isOpenGame(game) && (
            <p className="mt-1 flex w-fit items-center gap-1.5 rounded-sm bg-ground/80 pr-2 text-base font-bold">
              <Smartphone className="size-4.5" aria-hidden="true" />
              {t('Also on one device', 'Auch an einem Gerät')}
            </p>
          )}
          <div className={cn('mt-3 flex flex-wrap gap-2', front && '*:grow')}>
            <PlayButton game={game} count={count} running={running} size={size} />
            <LearnButton
              game={game}
              variant="quiet"
              size={size}
              label={t(`Learn ${info.name}`, `${info.name} lernen`)}
            >
              {t('Learn', 'Lernen')}
            </LearnButton>
            <AboutGame game={game} size={size} />
          </div>
        </div>
      </div>
    </section>
  )
}
