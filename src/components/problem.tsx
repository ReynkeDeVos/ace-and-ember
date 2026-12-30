import { Link } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'

import { Button, buttonVariants } from '#/components/ui/button'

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
    All games
  </Link>
)

export const NotFound = () => (
  <Scene title="An empty stage" text="There is no page at this address.">
    <Home />
  </Scene>
)

export function Problem({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <Scene
      title="The curtain got stuck"
      text="Something went wrong on this page. Your saved games are not affected."
    >
      <Button onClick={reset}>Try again</Button>
      <Home />
    </Scene>
  )
}
