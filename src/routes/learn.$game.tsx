import { createFileRoute, notFound } from '@tanstack/react-router'

import { GAME_INFO } from '#/games/catalog'
import { LessonPlayer } from '#/games/ui/lesson-player'
import { isLessonId, LESSONS } from '#/lessons'
import { t } from '#/lib/language'
import { isGameId } from '#/lib/profile'

const lessonName = (id: string) =>
  id === 'nemesis'
    ? t('the Nemesis', 'Die Nemesis')
    : isGameId(id)
      ? GAME_INFO[id].name
      : t('a game', 'Ein Spiel')

export const Route = createFileRoute('/learn/$game')({
  ssr: false,
  loader: ({ params: { game } }) => {
    if (!isLessonId(game)) throw notFound()
    return LESSONS[game]()
  },
  head: ({ params: { game } }) => {
    const name = lessonName(game)
    return {
      meta: [{ title: t(`Learn ${name} | Ace & Ember`, `${name} lernen | Ace & Ember`) }],
    }
  },
  component: Learn,
})

function Learn() {
  const lesson = Route.useLoaderData()
  return <LessonPlayer key={lesson.about ?? lesson.game} lesson={lesson} />
}
