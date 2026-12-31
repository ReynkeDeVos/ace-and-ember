import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Some tests play whole games. On a busy machine they need more than the usual five seconds.
    testTimeout: 30_000,
  },
})
