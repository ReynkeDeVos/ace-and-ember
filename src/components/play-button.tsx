import { Link, useNavigate } from '@tanstack/react-router'
import { cn } from 'cn'
import {
  Bot,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, type ReactNode } from 'react'

import { Button, buttonVariants } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import {
  GAME_INFO,
  isSolo,
  isTableGame,
  sideOf,
  waysToPlay,
  type GameId,
  type SoloGame,
  type Way,
} from '#/games/catalog'
import { t } from '#/lib/language'
import { saveGame } from '#/lib/profile'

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
  running: Partial<Record<Way, string>>
  size: 'default' | 'stage'
}) {
  const { name } = GAME_INFO[game]
  // Nobody loses sight of a running game because of the filter.
  const fits = waysToPlay(game, count)
  const ways = waysToPlay(game, null).filter((way) => fits.includes(way) || way in running)
  const open = ways.find((way) => way in running)
  const go = open ? t('Continue', 'Weiter') : t('Play', 'Spielen')
  if (ways.length === 1 && open !== 'solo')
    return (
      <WayLink
        way={ways[0]!}
        game={game}
        label={`${go}: ${name}`}
        className={buttonVariants({ size })}
      >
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
            label={`${go}: ${name}`}
            className={cn(buttonVariants({ size }), 'grow rounded-r-none focus-visible:z-10')}
          >
            {go}
          </WayLink>
          <DrawerTrigger
            aria-label={
              ways.length === 1
                ? t(`New game: ${name}`, `Neues Spiel: ${name}`)
                : t(`More ways to play: ${name}`, `Anders spielen: ${name}`)
            }
            render={<Button size="arrow" />}
          >
            <ChevronDown />
          </DrawerTrigger>
        </div>
      ) : (
        <DrawerTrigger render={<Button size={size} />} aria-label={`${go}: ${name}`}>
          {go}
        </DrawerTrigger>
      )}
      <DrawerContent
        game={game}
        title={GAME_INFO[game].name}
        description={
          ways.length === 1
            ? t('Go on or start over?', 'Weiterspielen oder neu beginnen?')
            : t('How do you want to play?', 'Wie möchtest du spielen?')
        }
        footer={<DrawerClose render={<Button variant="quiet">{t('Close', 'Schließen')}</Button>} />}
      >
        <ul className="mt-4 grid gap-3">
          {ways.map((way) => {
            const Icon = ICONS[way]
            const [title, line] = wayText(way, game)
            return (
              <Fragment key={way}>
                <li>
                  <WayLink
                    way={way}
                    game={game}
                    className={cn(
                      buttonVariants({
                        variant: way === open ? 'primary' : 'quiet',
                        size: 'large',
                      }),
                      'w-full justify-start gap-4 text-left',
                    )}
                  >
                    <Icon className="size-7" aria-hidden="true" />
                    <span className="grow">
                      {running[way]
                        ? t(
                            `Continue: ${title}`,
                            `Weiter: ${title[0]!.toLowerCase()}${title.slice(1)}`,
                          )
                        : title}
                      <span className="block text-base leading-snug font-medium">
                        {running[way] ?? line}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </WayLink>
                </li>
                {way === 'solo' && way in running && isSolo(game) && <NewGame game={game} />}
              </Fragment>
            )
          })}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}

/** Starts the solo game over. The line below its name says that the running one is lost. */
function NewGame({ game }: { game: SoloGame }) {
  const navigate = useNavigate()
  return (
    <li>
      <button
        type="button"
        className={cn(
          buttonVariants({ variant: 'quiet', size: 'large' }),
          'w-full justify-start gap-4 text-left',
        )}
        onClick={() => {
          saveGame(game, null)
          void navigate({ to: `/${game}` })
        }}
      >
        <RotateCcw className="size-7" aria-hidden="true" />
        <span className="grow">
          {t('New solo game', 'Neues Solospiel')}
          <span className="block text-base leading-snug font-medium">
            {t(
              'The running one is lost and does not count for your record.',
              'Das laufende ist verloren und zählt nicht für deine Rekorde.',
            )}
          </span>
        </span>
        <ChevronRight aria-hidden="true" />
      </button>
    </li>
  )
}

function WayLink({
  way,
  game,
  label,
  className,
  children,
}: {
  way: Way
  game: GameId
  /** For a reader who hears many such links in a row. */
  label?: string
  className: string
  children: ReactNode
}) {
  if (way === 'solo' && isSolo(game))
    return (
      <Link to={`/${game}`} className={className} aria-label={label}>
        {children}
      </Link>
    )
  if (!isTableGame(game)) return null
  return way === 'friends' ? (
    <Link to="/together" search={{ game }} className={className} aria-label={label}>
      {children}
    </Link>
  ) : (
    <Link to="/computer/$game" params={{ game }} className={className} aria-label={label}>
      {children}
    </Link>
  )
}
