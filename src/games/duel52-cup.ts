import { z } from 'zod'

import { withCups } from './cup'
import { duel52, duel52OptionsSchema, PLAIN } from './duel52'

const optionsSchema = duel52OptionsSchema.extend({
  /** Four players: one game in teams, or a tournament of duels. */
  cup: z.enum(['none', 'single', 'double']).default('none'),
})
export type Duel52TableOptions = z.infer<typeof optionsSchema>
export const PLAIN_TABLE: Duel52TableOptions = { ...PLAIN, cup: 'none' }

/** Duel 52 for a table. */
export const duel52ForAll = withCups(
  {
    ...duel52,
    // The game for one shows both hands, so a table with others never plays it.
    optionsSchema: optionsSchema.transform((options) => ({ ...options, solo: false })),
    create: (seed, seats, { cup: _cup, ...options }: Duel52TableOptions) =>
      duel52.create(seed, seats, options),
  },
  {
    plain: PLAIN_TABLE,
    cupFor: ({ cup }, seats) => (seats === 4 && cup !== 'none' ? cup : null),
    glance({ won, deck }) {
      const lanes = (side: number) => won.filter((holder) => holder === side).length
      return { score: [lanes(0), lanes(1)], left: deck.length }
    },
  },
)
