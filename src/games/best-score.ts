import { t } from '#/lib/language'

/** What a victory is called, by how many Jesters it took. */
export const medals = () => [
  t('Gold victory', 'Sieg in Gold'),
  t('Silver victory', 'Sieg in Silber'),
  t('Bronze victory', 'Sieg in Bronze'),
]

/** One number per game, so records compare: the enemies defeated, and up to two more for a medal. */
export const scoreOf = (
  { phase, jestersUsed }: { phase: string; jestersUsed: number },
  defeated: number,
) => defeated + (phase === 'won' ? 2 - jestersUsed : 0)

/** The record of Regicide or Inferno. Every number above the last enemy is a better medal. */
export const describeScore = (score: number, enemies: number) =>
  score >= enemies
    ? (medals()[enemies + 2 - score] ?? '')
    : t(`${score} of ${enemies} royals defeated`, `${score} von ${enemies} Adligen besiegt`)
