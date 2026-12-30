import { createFileRoute, Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { useEffect } from 'react'

import { MusicButton } from '#/components/music-button'
import { PaperEdge } from '#/components/paper-edge'
import { buttonVariants } from '#/components/ui/button'
import { cardName } from '#/games/cards'
import { GAME_INFO, GAMES, type GameId } from '#/games/catalog'
import { jewelsIn } from '#/games/loop'
import { healthOf } from '#/games/regicide'
import { describeScore } from '#/games/ui/regicide-game'
import { lastGame } from '#/lib/last-game'
import { setScene } from '#/lib/music'
import { useProfile, type Profile } from '#/lib/profile'

export const Route = createFileRoute('/')({
  loader: () => ({ front: lastGame() }),
  component: Home,
})

/** What is going on in a game right now: the running game first, then the record. */
function statusOf(game: GameId, { saves, records }: Profile): string | null {
  switch (game) {
    case 'regicide': {
      const { enemy, damage } = saves.regicide ?? {}
      if (enemy) {
        const health = healthOf(enemy)
        return `${cardName(enemy)}, ${health - (damage ?? 0)} of ${health} health left`
      }
      const { best } = records.regicide
      return best === null ? null : `Best: ${describeScore(best)}`
    }
    case 'scoundrel': {
      const run = saves.scoundrel
      if (run) return `${run.health} health, ${run.dungeon.length} cards to go`
      const { best } = records.scoundrel
      return best === null ? null : `Best score ${best}`
    }
    case 'loop': {
      const raid = saves.loop
      if (raid) return `${jewelsIn(raid)} of 4 jewels, ${raid.loot.length} pieces of loot`
      const { best } = records.loop
      return best === null ? null : `Best haul ${best}`
    }
  }
}

function Home() {
  const { front } = Route.useLoaderData()
  const profile = useProfile()
  useEffect(() => setScene('home'), [])
  const order = [front, ...GAMES.filter((game) => game !== front)]

  return (
    <main className="mx-auto max-w-lg overflow-x-clip bg-ground">
      <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-lg items-center justify-between pt-safe pr-2 pl-5">
        <h1 className="pt-1 text-3xl">Ace & Ember</h1>
        <MusicButton />
      </header>
      {order.map((game, i) => (
        <Stage key={game} game={game} front={i === 0} profile={profile} />
      ))}
      <footer data-game="home" className="px-5 pt-2 pb-safe">
        <Link
          to="/credits"
          className="flex min-h-12 items-center text-lg underline decoration-paper/50 underline-offset-4"
        >
          Credits and data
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
  return (
    <section
      data-game={game}
      aria-label={info.name}
      className={cn('relative isolate bg-ground', front ? 'pt-[92%]' : '-mt-3.5 pt-3.5')}
    >
      {!front && <PaperEdge className="absolute inset-x-0 top-0 text-ground" />}
      <img
        src={`/art/${game}/${front ? 'stage-tall' : 'stage-wide'}.webp`}
        alt=""
        fetchPriority={front ? 'high' : 'auto'}
        className={cn(
          'absolute inset-x-0 -z-10 w-full object-cover',
          front ? 'top-0 aspect-[4/5]' : 'top-3 h-[calc(100%-0.75rem)] object-right',
        )}
      />
      {front && (
        <span className="absolute inset-x-0 top-0 -z-10 aspect-[4/5] bg-linear-to-t from-ground to-transparent to-30%" />
      )}
      {!front && (
        <span className="absolute inset-x-0 top-3 bottom-0 -z-10 bg-linear-to-r from-ground from-35% to-transparent to-65%" />
      )}
      <div className={cn('px-5', front ? 'pb-7' : 'pt-7 pb-7')}>
        <h2 className={front ? 'text-6xl' : 'text-4xl'}>{info.name}</h2>
        <p className={cn('mt-1 text-lg leading-snug', front ? 'min-h-6' : 'max-w-[48%] min-h-12')}>
          {(profile && statusOf(game, profile)) ?? info.line}
        </p>
        <div className={cn('mt-3 flex gap-3', front && '*:flex-1')}>
          <Link to={`/${game}`} className={buttonVariants({ size: front ? 'large' : 'default' })}>
            {running ? 'Continue' : game === 'regicide' ? 'Play solo' : 'Play'}
          </Link>
          {game === 'regicide' && (
            <Link
              to="/together"
              className={buttonVariants({ variant: 'accent', size: front ? 'large' : 'default' })}
            >
              Play together
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
