/** What a table throws when the free share of the day is used up. */
export const isUsedUp = (error: unknown) =>
  error instanceof Error && /free tier/i.test(error.message)
