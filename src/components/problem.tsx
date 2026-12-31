import { Link } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'

import { Button, buttonVariants } from '#/components/ui/button'
import { t } from '#/lib/language'

function Scene({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-end gap-4 px-5 pb-10">
      <h1 className="text-5xl">{title}</h1>
      <p className="text-xl">{text}</p>
      <div className="grid gap-3">{children}</div>
    </main>
  )
}

const Home = () => (
  <Link to="/" className={buttonVariants({ variant: 'quiet' })}>
    {t('All games', 'Alle Spiele')}
  </Link>
)

export const NotFound = () => (
  <Scene
    title={t('An empty stage', 'Eine leere Bühne')}
    text={t('There is no page at this address.', 'Unter dieser Adresse gibt es keine Seite.')}
  >
    <Home />
  </Scene>
)

export function Problem({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <Scene
      title={t('The curtain got stuck', 'Der Vorhang klemmt')}
      text={t(
        'Something went wrong on this page. Your saved games are not affected.',
        'Auf dieser Seite ist etwas schiefgegangen. Deine gespeicherten Spiele sind sicher.',
      )}
    >
      <Button onClick={reset}>{t('Try again', 'Noch einmal versuchen')}</Button>
      <Home />
    </Scene>
  )
}
