import { createFileRoute, Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { Clock, Flame } from 'lucide-react'
import { useEffect } from 'react'

import { LanguageSwitch } from '#/components/language-switch'
import { MusicButton } from '#/components/music-button'
import { PaperEdge } from '#/components/paper-edge'
import { buttonVariants } from '#/components/ui/button'
import { ROYALS, royalsWon } from '#/games/capture'
import { cardName } from '#/games/cards'
import {
  GAME_INFO,
  GAMES,
  isSolo,
  isTableGame,
  levelName,
  LEVELS,
  type GameId,
} from '#/games/catalog'
import { killed, ZOMBIES } from '#/games/dead'
import { KINGDOMS } from '#/games/emissary'
import { jewelsIn } from '#/games/loop'
import { healthOf } from '#/games/regicide'
import { DIAMONDS, found } from '#/games/treasure'
import { describeScore } from '#/games/ui/regicide-game'
import { t } from '#/lib/language'
import { lastGame } from '#/lib/last-game'
import { setScene } from '#/lib/music'
import { useProfile, type Profile } from '#/lib/profile'

export const Route = createFileRoute('/')({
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
        : t(`Best: ${describeScore(best)}`, `Bestes Ergebnis: ${describeScore(best)}`)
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

function Home() {
  const { front } = Route.useLoaderData()
  const profile = useProfile()
  useEffect(() => setScene('home'), [])
  const order = [front, ...GAMES.filter((game) => game !== front)]

  return (
    <main className="bg-ground wide:grid wide:grid-cols-2">
      <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-lg items-center justify-between pt-safe pr-2 pl-5 wide:max-w-240">
        <h1 className="pt-1 text-3xl">Ace & Ember</h1>
        <div className="flex items-center">
          <LanguageSwitch />
          <MusicButton />
        </div>
      </header>
      {order.map((game, i) => (
        <Stage key={game} game={game} front={i === 0} profile={profile} />
      ))}
      <footer
        data-game="home"
        className="mx-auto w-full max-w-lg px-5 pt-2 pb-safe wide:col-span-2 wide:max-w-240"
      >
        <Link
          to="/credits"
          className="flex min-h-12 items-center text-lg underline decoration-paper/50 underline-offset-4"
        >
          {t('Credits and data', 'Quellen und Daten')}
        </Link>
      </footer>
    </main>
  )
}

function Stage({
  game,
  front,
  profile,
}: {
  game: GameId
  front: boolean
  profile: Profile | null
}) {
  const info = GAME_INFO[game]
  const running = !!profile?.saves[game]
  const size = front ? 'large' : 'default'
  return (
    <section
      data-game={game}
      aria-label={info.name}
      className={cn(
        'relative isolate overflow-x-clip bg-ground',
        front ? 'wide:col-span-2' : '-mt-3.5 pt-5',
      )}
    >
      {/* Wide screens show the backdrop of the table beside the stage. Phones never load it. */}
      <img
        src={`/art/${game}/table.webp`}
        alt=""
        loading="lazy"
        className={cn(
          'absolute inset-0 -z-20 hidden size-full object-cover sm:block',
          front ? 'object-top' : 'object-[50%_6%]',
        )}
      />
      {!front && (
        <>
          <PaperEdge className="absolute inset-x-0 top-0 -scale-x-100 text-mid" />
          <PaperEdge className="absolute inset-x-0 top-1.5 text-ground" />
        </>
      )}
      <div
        className={cn(
          'relative mx-auto max-w-lg',
          front
            ? 'wide:flex wide:h-136 wide:max-w-240 wide:items-end'
            : 'flex aspect-video items-center',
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
              ? 'aspect-[4/5] w-full mask-b-from-75% sm:mask-x-from-85% wide:right-0 wide:left-auto wide:w-120'
              : 'top-1/2 aspect-video w-[108%] -translate-y-1/2 mask-y-from-94% sm:w-full sm:mask-x-from-90%',
          )}
        />
        {front && <div className="aspect-[100/92] wide:hidden" />}
        <div className={cn('w-full px-5', front ? 'pb-7 wide:w-1/2 wide:pb-16' : 'pt-4 pb-6')}>
          <h2 className={front ? 'text-6xl' : 'max-w-[48%] text-4xl'}>{info.name}</h2>
          <p
            className={cn('mt-1 text-lg leading-snug', front ? 'min-h-6' : 'max-w-[46%] min-h-12')}
          >
            {(profile && statusOf(game, profile)) ?? info.line}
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
          <div className={cn('mt-3 flex flex-wrap', front ? 'gap-3 *:grow' : 'gap-2')}>
            {isSolo(game) && (
              <Link to={`/${game}`} className={buttonVariants({ size })}>
                {running
                  ? t('Continue', 'Weiter')
                  : isTableGame(game)
                    ? t('Play solo', 'Allein')
                    : t('Play', 'Spielen')}
              </Link>
            )}
            {!isSolo(game) && isTableGame(game) && (
              <Link to="/computer/$game" params={{ game }} className={buttonVariants({ size })}>
                {t('Play', 'Spielen')}
              </Link>
            )}
            {isTableGame(game) && (
              <Link
                to="/together"
                search={{ game }}
                className={buttonVariants({ variant: 'accent', size })}
              >
                {t('Play together', 'Zusammen')}
              </Link>
            )}
            <Link
              to="/learn/$game"
              params={{ game }}
              className={buttonVariants({ variant: 'quiet', size })}
            >
              {t('Learn', 'Lernen')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
