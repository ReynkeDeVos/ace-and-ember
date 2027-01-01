import { z } from 'zod'

import { withCups } from './cup'
import { cuttle, pointsOf } from './cuttle'

const optionsSchema = z.object({
  /** Four players: one game in teams, or a tournament of duels. */
  cup: z.enum(['none', 'single', 'double']).default('none'),
  /** Two players: one game, or as many as it takes until somebody has won twice. */
  match: z.boolean().default(false),
  /** Two players: the two Jokers join the deck. */
  jokers: z.boolean().default(false),
})
export type CuttleOptions = z.infer<typeof optionsSchema>
export const PLAIN_CUTTLE: CuttleOptions = { cup: 'none', match: false, jokers: false }

/** Cuttle for a table. Its tournaments follow cuttle.cards, where only games for two count. */
export const cuttleForAll = withCups(
  { ...cuttle, optionsSchema },
  {
    plain: PLAIN_CUTTLE,
    cupFor: ({ cup, match }, seats) =>
      seats === 2 && match ? 'match' : seats === 4 && cup !== 'none' ? cup : null,
    glance: ({ players, deck }) => ({
      score: [pointsOf(players[0]!), pointsOf(players[1]!)],
      left: deck.length,
    }),
  },
)
