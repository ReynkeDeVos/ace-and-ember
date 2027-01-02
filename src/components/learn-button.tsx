import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import {
  BadgeCheck,
  Bot,
  ChevronRight,
  GraduationCap,
  Layers,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ComponentProps, type ReactNode } from 'react'

import { Button, buttonVariants } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { GAME_INFO, type GameId } from '#/games/catalog'
import { topicsOf, type TopicId } from '#/lessons/topics'
import { t } from '#/lib/language'
import { useFinishedLessons } from '#/lib/profile'

const ICONS: Record<TopicId, LucideIcon> = {
  base: GraduationCap,
  variants: Layers,
  oklahoma: Layers,
  group: Users,
  solo: User,
  nemesis: Bot,
}

/**
 * The one button that leads to the lessons of a game. It opens the menu even for a single lesson, so
 * every game works the same way and there is a place that shows what is finished.
 */
export function LearnButton({
  game,
  now,
  label,
  children,
  ...look
}: {
  game: GameId
  /** The lesson that runs, or has just ended. */
  now?: TopicId
  /** For a reader who hears many such buttons in a row. */
  label?: string
  children: ReactNode
} & Pick<ComponentProps<typeof Button>, 'variant' | 'size'>) {
  const topics = topicsOf(game)
  /** The last scene of a lesson is a modal. */
  const [modal, setModal] = useState<HTMLElement | null>(null)
  const finished = useFinishedLessons(game)
  const single = topics.length === 1
  return (
    <Drawer>
      <DrawerTrigger
        render={<Button {...look} />}
        aria-label={label}
        onClick={({ currentTarget }) => setModal(currentTarget.closest('dialog'))}
      >
        {children}
      </DrawerTrigger>
      <DrawerContent
        game={game}
        container={modal}
        title={GAME_INFO[game].name}
        description={
          finished.length === topics.length
            ? single
              ? t('Lesson complete!', 'Lektion geschafft!')
              : t('All lessons complete!', 'Alle Lektionen geschafft!')
            : single
              ? t('One lesson teaches the whole game.', 'Eine Lektion zeigt dir das ganze Spiel.')
              : t('What would you like to learn?', 'Was möchtest du lernen?')
        }
        footer={<DrawerClose render={<Button variant="quiet">{t('Close', 'Schließen')}</Button>} />}
      >
        <ul className="mt-4 grid gap-3">
          {topics.map(({ id, title, line }) => {
            const Icon = ICONS[id]
            return (
              <li key={id}>
                <Link
                  to="/learn/$game"
                  params={{ game }}
                  search={id === 'base' ? {} : { topic: id }}
                  // It stays in its place, so the menu looks the same everywhere.
                  disabled={id === now}
                  className={cn(
                    buttonVariants({ variant: 'quiet', size: 'large' }),
                    'w-full justify-start gap-2 px-3 text-left sm:gap-4 sm:px-5',
                    id === now && 'bg-black/30 hover:brightness-100',
                  )}
                >
                  <Icon className="size-7" aria-hidden="true" />
                  <span className="grow">
                    {title}
                    <span className="block text-base leading-snug font-medium">
                      {id === now ? t('You are here.', 'Hier bist du gerade.') : line}
                    </span>
                  </span>
                  {finished.includes(id) ? (
                    <>
                      <span className="sr-only">{t('Complete', 'Geschafft')}</span>
                      <BadgeCheck
                        className="size-9 -rotate-6 fill-light stroke-ink"
                        aria-hidden="true"
                      />
                    </>
                  ) : (
                    id !== now && <ChevronRight aria-hidden="true" />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}
