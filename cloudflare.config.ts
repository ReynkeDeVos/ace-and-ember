import { bindings, defineConfig, exports } from 'cf/config'

import * as entrypoint from './src/server.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'ace-and-ember',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint,
    // The Worker only answers /api. Pages are finished files, and they keep coming when the free
    // requests of the day are used up.
    assets: { notFoundHandling: 'single-page-application' },
    // Only errors are kept. A log of every request would hold addresses of visitors.
    observability: { enabled: true, logs: { invocationLogs: false } },
    // Opens 52 Duels. It is set on the Worker, and for `vite dev` in .dev.vars, never in git.
    env: { DUELS_PASSWORD: bindings.secret() },
    exports: {
      RegicideTable: exports.durableObject({ storage: 'sqlite' }),
      Vault: exports.durableObject({ storage: 'sqlite' }),
    },
  },
})
