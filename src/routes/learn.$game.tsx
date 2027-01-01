import { createFileRoute, notFound } from '@tanstack/react-router'

import { GAME_INFO } from '#/games/catalog'
import { LessonPlayer } from '#/games/ui/lesson-player'
import { LESSONS } from '#/lessons'
import { t } from '#/lib/language'
import { isGameId } from '#/lib/profile'

export const Route = createFileRoute('/learn/$game')({
  ssr: false,
  loader: ({ params: { game } }) => {
    if (!isGameId(game)) throw notFound()
    return LESSONS[game]()
  },
  head: ({ params: { game } }) => ({
    meta: [
      {
        title: t(
          `Learn ${isGameId(game) ? GAME_INFO[game].name : 'a game'} | Ace & Ember`,
          `${isGameId(game) ? GAME_INFO[game].name : 'Ein Spiel'} lernen | Ace & Ember`,
        ),
      },
    ],
  }),
  component: Learn,
})

function Learn() {
  const lesson = Route.useLoaderData()
  return <LessonPlayer key={lesson.game} lesson={lesson} />
}
