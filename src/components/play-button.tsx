import { Link, useNavigate } from '@tanstack/react-router'
import { cn } from 'cn'
import {
  Bot,
  ChevronDown,
  ChevronRight,
  Lock,
  RotateCcw,
  Smartphone,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'

import { PasswordForm, whyLocked } from '#/components/password'
import { Button, buttonVariants } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import {
  GAME_INFO,
  isOpenGame,
  isSolo,
  isTableGame,
  sideOf,
  waysToPlay,
  type GameId,
  type Way,
} from '#/games/catalog'
import { t } from '#/lib/language'
import { useLock } from '#/lib/lock'
import { endRun } from '#/lib/phone-runs'
import { saveGame } from '#/lib/profile'

const ICONS: Record<Way, LucideIcon> = {
  solo: User,
  computer: Bot,
  device: Smartphone,
  friends: Users,
}

/** What a way is called, and what it means. */
function wayText(way: Way, game: GameId): [name: string, line: string] {
  if (way === 'solo')
    return [
      t('Solo', 'Allein'),
      // Here the same game is also played by two.
      game === 'duel52'
        ? t('You play both sides.', 'Du spielst beide Seiten.')
        : t('Just you and the cards.', 'Nur du und die Karten.'),
    ]
  if (way === 'friends')
    return [
      t('Play together', 'Zusammen spielen'),
      t('Each on their own phone, by code.', 'Alle am eigenen Handy, per Code.'),
    ]
  if (way === 'device')
    return [
      t('On one device', 'An einem Gerät'),
      t('You take turns right here.', 'Ihr spielt hier abwechselnd.'),
    ]
  return [
    sideOf(game) === 'team'
      ? t('With the computer', 'Mit dem Computer')
      : t('Against the computer', 'Gegen den Computer'),
    game === 'duels'
      ? t(
          'It thinks for itself. Or face the Nemesis, an automaton.',
          'Er überlegt selbst. Oder nimm die Nemesis, einen Automaten.',
        )
      : t('It thinks about its moves itself.', 'Er überlegt seine Züge selbst.'),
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
  const locked = useLock(game)
  /** The menu stays open once the password was right, also with only one way to play. */
  const [asked] = useState(locked)
  // Nobody loses sight of a running game because of the filter.
  const fits = waysToPlay(game, count)
  const ways = waysToPlay(game, null).filter((way) => fits.includes(way) || way in running)
  const open = ways.find((way) => way in running)
  const go = open ? t('Continue', 'Weiter') : t('Play', 'Spielen')
  if (ways.length === 1 && !open && !asked)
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
      {locked ? (
        <DrawerTrigger
          render={<Button variant="locked" size={size} />}
          aria-label={t(`Play with a password: ${name}`, `Spielen mit Passwort: ${name}`)}
        >
          <Lock aria-hidden="true" />
          {t('Play', 'Spielen')}
        </DrawerTrigger>
      ) : open ? (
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
          locked
            ? whyLocked()
            : ways.length === 1 && open
              ? t('Continue or start over?', 'Weiterspielen oder neu anfangen?')
              : t('How do you want to play?', 'Wie möchtest du spielen?')
        }
        footer={<DrawerClose render={<Button variant="quiet">{t('Close', 'Schließen')}</Button>} />}
      >
        {locked ? (
          <div className="mt-4">
            <PasswordForm />
          </div>
        ) : (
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
                        'w-full justify-start gap-2 px-3 text-left sm:gap-4 sm:px-5',
                      )}
                    >
                      <Icon className="size-7" aria-hidden="true" />
                      <span className="grow">
                        {running[way] ? t(`Continue: ${title}`, `Weiter: ${inside(title)}`) : title}
                        <span className="block text-base leading-snug font-medium">
                          {running[way] ?? line}
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" />
                    </WayLink>
                  </li>
                  {way in running && <NewGame way={way} game={game} />}
                </Fragment>
              )
            })}
          </ul>
        )}
      </DrawerContent>
    </Drawer>
  )
}

/** The name of a way in the middle of a line. */
const inside = (title: string) => `${title[0]!.toLowerCase()}${title.slice(1)}`

/**
 * Starts over: a solo game at once, any other at the choice of its table. The line below
 * its name says that the running one is lost.
 */
function NewGame({ way, game }: { way: Way; game: GameId }) {
  const navigate = useNavigate()
  const [title] = wayText(way, game)
  return (
    <li>
      <button
        type="button"
        className={cn(
          buttonVariants({ variant: 'quiet', size: 'large' }),
          'w-full justify-start gap-2 px-3 text-left sm:gap-4 sm:px-5',
        )}
        onClick={() => {
          if (way === 'solo' && isSolo(game)) {
            saveGame(game, null)
            void navigate({ to: `/${game}` })
          } else if (way === 'device' && isOpenGame(game)) {
            endRun(way, game)
            void navigate({ to: '/one-device/$game', params: { game } })
          } else if (isTableGame(game)) {
            endRun('computer', game)
            void navigate({ to: '/computer/$game', params: { game } })
          }
        }}
      >
        <RotateCcw className="size-7" aria-hidden="true" />
        <span className="grow">
          {way === 'solo'
            ? t('New solo game', 'Neues Solospiel')
            : t(`New game ${inside(title)}`, `Neues Spiel ${inside(title)}`)}
          <span className="block text-base leading-snug font-medium">
            {way === 'device'
              ? t('This erases your current game.', 'Euer aktuelles Spiel wird gelöscht.')
              : t(
                  'This erases your current game. It won’t count toward your record.',
                  'Dein aktuelles Spiel wird gelöscht und zählt nicht für deine Rekorde.',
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
  if (way === 'device' && isOpenGame(game))
    return (
      <Link to="/one-device/$game" params={{ game }} className={className} aria-label={label}>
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
