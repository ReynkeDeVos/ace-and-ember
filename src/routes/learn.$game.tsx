import { createFileRoute, notFound } from '@tanstack/react-router'

import { GAME_INFO } from '#/games/catalog'
import { LessonPlayer } from '#/games/ui/lesson-player'
import { isLessonId, LESSONS } from '#/lessons'
import { t } from '#/lib/language'
import { isGameId } from '#/lib/profile'

function titleOf(id: string) {
  if (id === 'nemesis') return t('How the Nemesis works', 'So funktioniert die Nemesis')
  const name = isGameId(id) ? GAME_INFO[id].name : t('a game', 'Ein Spiel')
  return t(`Learn ${name}`, `${name} lernen`)
}

export const Route = createFileRoute('/learn/$game')({
  ssr: false,
  loader: ({ params: { game } }) => {
    if (!isLessonId(game)) throw notFound()
    return LESSONS[game]()
  },
  head: ({ params: { game } }) => ({ meta: [{ title: `${titleOf(game)} | Ace & Ember` }] }),
  component: Learn,
})

function Learn() {
  const lesson = Route.useLoaderData()
  return <LessonPlayer key={lesson.about ?? lesson.game} lesson={lesson} />
}
