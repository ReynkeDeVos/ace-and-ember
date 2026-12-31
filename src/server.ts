import handler from '@tanstack/react-start/server-entry'

import { languageOf } from '#/lib/language'

import { handleApi } from './server/api'
import { speaking } from './server/language'

export { RegicideTable } from './server/regicide-table'
export { Vault } from './server/vault'

export default {
  fetch(request) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) return handleApi(request, url)
    return speaking(languageOf(request.headers), () => handler.fetch(request))
  },
} satisfies ExportedHandler
