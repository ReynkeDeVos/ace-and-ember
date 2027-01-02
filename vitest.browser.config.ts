import { defineConfig } from 'vitest/config'

/** Plays the finished site in Chrome: `aube run browser` builds it first. */
export default defineConfig({
  test: {
    include: ['test/*.browser.ts'],
    testTimeout: 90_000,
    hookTimeout: 60_000,
    maxConcurrency: 4,
  },
})
