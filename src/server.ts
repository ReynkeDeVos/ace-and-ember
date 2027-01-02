import { languageOf } from '#/lib/language'

import { handleApi } from './server/api'
import { speaking } from './server/language'

export { RegicideTable } from './server/regicide-table'
export { Vault } from './server/vault'

export default {
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) return handleApi(request, url)
    // Pages are finished files. Mostly the build asks for them here, so no table waits for their code.
    const { default: handler } = await import('@tanstack/react-start/server-entry')
    return speaking(languageOf(request.headers), () => handler.fetch(request))
  },
} satisfies ExportedHandler
