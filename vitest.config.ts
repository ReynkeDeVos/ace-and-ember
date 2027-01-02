import { cloudflareTest } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

/** What only the real engine of Cloudflare can show. Everything else is faster in Node. */
const ENGINE = 'test/engine.test.ts'

export default defineConfig({
  test: {
    // Some tests play whole games. On a busy machine they need more than the usual five seconds.
    testTimeout: 30_000,
    projects: [
      { extends: true, test: { name: 'node', include: ['test/**/*.test.ts'], exclude: [ENGINE] } },
      {
        extends: true,
        plugins: [
          cloudflareTest({
            config: true,
            miniflare: { bindings: { DUELS_PASSWORD: 'sesame' } },
          }),
        ],
        test: { name: 'cloudflare', include: [ENGINE] },
      },
    ],
  },
})
