import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'

import { buttonVariants } from '#/components/ui/button'
import { t } from '#/lib/language'

export const textLink =
  'inline-flex min-h-11 min-w-11 items-center font-bold underline decoration-paper/50 underline-offset-4 hover:decoration-current'

/** A page to read, with the way back to the games. */
export function TextPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 pt-safe pb-10">
      <Link
        to="/"
        aria-label={t('Back to all games', 'Zurück zu allen Spielen')}
        className={buttonVariants({ variant: 'bare', size: 'icon', className: '-ml-3' })}
      >
        <ArrowLeft className="size-6" />
      </Link>
      <h1 className="mt-2 text-5xl wrap-anywhere hyphens-auto">{title}</h1>
      {children}
    </main>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mt-8 text-3xl">{title}</h2>
      <div className="mt-3 space-y-3 text-lg">{children}</div>
    </section>
  )
}
