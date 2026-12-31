import { AsyncLocalStorage } from 'node:async_hooks'

import { setLanguageSource, type Language } from '#/lib/language'

/** Many people are answered at the same time, so each request carries its own language. */
const spoken = new AsyncLocalStorage<Language>()
setLanguageSource(() => spoken.getStore() ?? 'en')

export const speaking = <T>(language: Language, work: () => T): T => spoken.run(language, work)
