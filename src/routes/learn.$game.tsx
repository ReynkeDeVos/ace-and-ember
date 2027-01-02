import { createFileRoute, notFound } from '@tanstack/react-router'

import { GAME_INFO, isTableGame } from '#/games/catalog'
import { LessonPlayer } from '#/games/ui/lesson-player'
import { loadLook } from '#/games/ui/looks'
import { openLesson } from '#/lessons'
import { isTopicId, topicOf, type TopicId } from '#/lessons/topics'
import { t } from '#/lib/language'
import { isGameId } from '#/lib/profile'

function titleOf(game: string, topic: TopicId = 'base') {
  const name = isGameId(game) ? GAME_INFO[game].name : t('a game', 'Ein Spiel')
  const about = isGameId(game) && topic !== 'base' ? `: ${topicOf(game, topic)?.title}` : ''
  return t(`Learn ${name}${about}`, `${name} lernen${about}`)
}

export const Route = createFileRoute('/learn/$game')({
  ssr: false,
  // Without a topic it is the base game, and the address stays short.
  validateSearch: ({ topic }: Record<string, unknown>): { topic?: TopicId } =>
    isTopicId(topic) && topic !== 'base' ? { topic } : {},
  loaderDeps: ({ search: { topic = 'base' } }) => ({ topic }),
  loader: async ({ params: { game }, deps: { topic } }) => {
    if (!isGameId(game) || !topicOf(game, topic)) throw notFound()
    const [lesson] = await Promise.all([
      openLesson(game, topic),
      isTableGame(game) && loadLook(game),
    ])
    return lesson
  },
  head: ({ params: { game }, match: { search } }) => ({
    meta: [{ title: `${titleOf(game, search.topic)} | Ace & Ember` }],
  }),
  component: Learn,
})

function Learn() {
  const lesson = Route.useLoaderData()
  return <LessonPlayer key={`${lesson.game} ${lesson.topic}`} lesson={lesson} />
}
