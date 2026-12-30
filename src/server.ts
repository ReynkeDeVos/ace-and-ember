import handler from '@tanstack/react-start/server-entry'

import { handleApi } from './server/api'

export { RegicideTable } from './server/regicide-table'
export { Vault } from './server/vault'

export default {
  fetch(request) {
    const url = new URL(request.url)
    return url.pathname.startsWith('/api/') ? handleApi(request, url) : handler.fetch(request)
  },
} satisfies ExportedHandler
