import type { GameId } from '#/games/catalog'

import type { Chapter, Lesson } from './lesson'
import type { TopicId } from './topics'

/** Loaded one by one, so a player only fetches the lesson they open. */
const LESSONS: Record<GameId, (topic: TopicId) => Promise<Chapter[]>> = {
  regicide: () => import('./regicide').then((m) => m.lesson()),
  inferno: () => import('./inferno').then((m) => m.lesson()),
  scoundrel: () => import('./scoundrel').then((m) => m.lesson()),
  loop: () => import('./loop').then((m) => m.lesson()),
  gin: () => import('./gin').then((m) => m.lesson()),
  cuttle: () => import('./cuttle').then((m) => m.lesson()),
  duel52: () => import('./duel52').then((m) => m.lesson()),
  crown: () => import('./crown').then((m) => m.lesson()),
  duels: (topic) =>
    topic === 'nemesis'
      ? import('./nemesis').then((m) => m.lesson())
      : import('./duels').then((m) => m.lesson()),
  treasure: () => import('./treasure').then((m) => m.lesson()),
  capture: () => import('./capture').then((m) => m.lesson()),
  emissary: () => import('./emissary').then((m) => m.lesson()),
  dead: () => import('./dead').then((m) => m.lesson()),
  collapsi: () => import('./collapsi').then((m) => m.lesson()),
}

/** The lesson about one topic of a game. Each one stands for itself. */
export async function openLesson(game: GameId, topic: TopicId): Promise<Lesson> {
  const chapters = await LESSONS[game](topic)
  return { game, topic, chapters: chapters.filter((chapter) => chapter.topic === topic) }
}
