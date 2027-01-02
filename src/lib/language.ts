import { useSyncExternalStore } from 'react'

export const LANGUAGES = ['en', 'de'] as const
export type Language = (typeof LANGUAGES)[number]

/** Kept in a cookie, because the server speaks as well: at a shared table. */
const COOKIE = 'language'
const COOKIE_AGE = 400 * 24 * 60 * 60

const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((language) => language === value)

/** `CHOOSE_LANGUAGE` writes it into the page before anything is drawn. */
let current = (): Language =>
  typeof document !== 'undefined' && document.documentElement.lang === 'de' ? 'de' : 'en'
/** The server speaks with many people at once and looks up the language of each request. */
export const setLanguageSource = (source: () => Language) => {
  current = source
}
export const language = () => current()

/**
 * The same text in both languages. It is chosen when it is called, so it must not be called while a
 * file is loaded: use `spoken` there.
 */
export function t(en: string, de: string): string
export function t<T>(en: T, de: T): T
export function t<T>(en: T, de: T): T {
  return current() === 'de' ? de : en
}

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** What somebody chose, or else what their browser asks for. */
export function languageOf(headers: Headers): Language {
  const chosen = new RegExp(`(?:^|; )${COOKIE}=([^;]+)`).exec(headers.get('cookie') ?? '')?.[1]
  if (isLanguage(chosen)) return chosen
  return /^de\b/i.test(headers.get('accept-language') ?? '') ? 'de' : 'en'
}

/**
 * Everybody gets the same file, so the page itself finds out what to speak, by the same rule as
 * `languageOf`. It runs in the head, before the first text.
 */
export const CHOOSE_LANGUAGE = `document.documentElement.lang=/(?:^|; )${COOKIE}=(en|de)(?:;|$)/.exec(document.cookie)?.[1]??(/^de\\b/i.test(navigator.language)?'de':'en')`

/** Texts outside a function. They are built once for each language, when somebody first reads them. */
export function spoken<T>(build: () => T): () => T {
  const built: Partial<Record<Language, T>> = {}
  return () => (built[current()] ??= build())
}

const listeners = new Set<() => void>()

/** Changes the language of the open page. The page draws itself again, and the music plays on. */
export function changeLanguage(to: Language) {
  document.cookie = `${COOKIE}=${to}; path=/; max-age=${COOKIE_AGE}; samesite=lax`
  document.documentElement.lang = to
  for (const listener of listeners) listener()
}

export const useLanguage = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    language,
    language,
  )
