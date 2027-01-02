/** How well a computer plays. Kept apart, so a page that only asks for it does not load the players. */
export const LEVELS = ['beginner', 'easy', 'strong'] as const
export type Level = (typeof LEVELS)[number]
