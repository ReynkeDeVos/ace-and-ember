import type { GameId } from '#/games/catalog'
import { isGameId } from '#/lib/profile'

import type { Lesson } from './lesson'

/** One for each game, and one for the automaton of 52 Duels. */
export type LessonId = GameId | 'nemesis'
export const isLessonId = (id: unknown): id is LessonId => id === 'nemesis' || isGameId(id)

/** Loaded one by one, so a player only fetches the lesson they open. */
export const LESSONS: Record<LessonId, () => Promise<Lesson>> = {
  regicide: () => import('./regicide').then((m) => m.lesson()),
  inferno: () => import('./inferno').then((m) => m.lesson()),
  scoundrel: () => import('./scoundrel').then((m) => m.lesson()),
  loop: () => import('./loop').then((m) => m.lesson()),
  gin: () => import('./gin').then((m) => m.lesson()),
  cuttle: () => import('./cuttle').then((m) => m.lesson()),
  duel52: () => import('./duel52').then((m) => m.lesson()),
  crown: () => import('./crown').then((m) => m.lesson()),
  duels: () => import('./duels').then((m) => m.lesson()),
  nemesis: () => import('./nemesis').then((m) => m.lesson()),
  treasure: () => import('./treasure').then((m) => m.lesson()),
  capture: () => import('./capture').then((m) => m.lesson()),
  emissary: () => import('./emissary').then((m) => m.lesson()),
  dead: () => import('./dead').then((m) => m.lesson()),
  collapsi: () => import('./collapsi').then((m) => m.lesson()),
}
