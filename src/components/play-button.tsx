import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { Bot, ChevronDown, ChevronRight, User, Users, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button, buttonVariants } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import {
  GAME_INFO,
  isSolo,
  isTableGame,
  sideOf,
  waysToPlay,
  type GameId,
  type Way,
} from '#/games/catalog'
import { t } from '#/lib/language'

const ICONS: Record<Way, LucideIcon> = { solo: User, computer: Bot, friends: Users }

/** What a way is called, and what it means. */
function wayText(way: Way, game: GameId): [name: string, line: string] {
  if (way === 'solo')
    return [t('Solo', 'Allein'), t('Just you and the cards.', 'Nur du und die Karten.')]
  if (way === 'friends')
    return [
      t('With friends', 'Mit Freunden'),
      t('Everyone on their own phone.', 'Jeder auf dem eigenen Handy.'),
    ]
  return [
    sideOf(game) === 'team'
      ? t('With the computer', 'Mit dem Computer')
      : t('Against the computer', 'Gegen den Computer'),
    t('Right away, on this device.', 'Sofort, auf diesem Gerät.'),
  ]
}

/**
 * The one button that leads into a game. It asks how to play only when there is a choice, and a
 * running game goes on at once.
 */
export function PlayButton({
  game,
  count,
  running,
  size,
}: {
  game: GameId
  /** The number of players that the page is filtered by. */
  count: number | null
  /** The games that wait to be continued, and how they stand. */
  running: Partial<Record<Way, string | null>>
  size: 'default' | 'large'
}) {
  const ways = waysToPlay(game, count)
  const open = ways.find((way) => way in running)
  const go = <span>{open ? t('Continue', 'Weiter') : t('Play', 'Spielen')}</span>
  if (ways.length === 1)
    return (
      <WayLink way={ways[0]!} game={game} className={buttonVariants({ size })}>
        {go}
      </WayLink>
    )
  return (
    <Drawer>
      {open ? (
        <div className="flex gap-px">
          <WayLink
            way={open}
            game={game}
            className={cn(buttonVariants({ size }), 'grow rounded-r-none')}
          >
            {go}
          </WayLink>
          <DrawerTrigger
            aria-label={t('More ways to play', 'Anders spielen')}
            render={<Button size="arrow" />}
          >
            <ChevronDown />
          </DrawerTrigger>
        </div>
      ) : (
        <DrawerTrigger render={<Button size={size} />}>{go}</DrawerTrigger>
      )}
      <DrawerContent
        game={game}
        title={GAME_INFO[game].name}
        description={t('How do you want to play?', 'Wie möchtest du spielen?')}
        footer={<DrawerClose render={<Button variant="quiet">{t('Close', 'Schließen')}</Button>} />}
      >
        <ul className="mt-4 grid gap-3">
          {ways.map((way) => {
            const Icon = ICONS[way]
            const [name, line] = wayText(way, game)
            const waits = way in running
            return (
              <li key={way}>
                <WayLink
                  way={way}
                  game={game}
                  className={cn(
                    buttonVariants({ variant: way === open ? 'primary' : 'quiet', size: 'large' }),
                    'w-full justify-start gap-4 text-left',
                  )}
                >
                  <Icon className="size-7" aria-hidden="true" />
                  <span className="grow">
                    {waits ? `${t('Continue', 'Weiter')}: ${name}` : name}
                    <span className="block text-base leading-snug font-normal">
                      {(waits && running[way]) || line}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </WayLink>
              </li>
            )
          })}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}

function WayLink({
  way,
  game,
  className,
  children,
}: {
  way: Way
  game: GameId
  className: string
  children: ReactNode
}) {
  if (way === 'solo' && isSolo(game))
    return (
      <Link to={`/${game}`} className={className}>
        {children}
      </Link>
    )
  if (!isTableGame(game)) return null
  return way === 'friends' ? (
    <Link to="/together" search={{ game }} className={className}>
      {children}
    </Link>
  ) : (
    <Link to="/computer/$game" params={{ game }} className={className}>
      {children}
    </Link>
  )
}
