import { createRootRoute, HeadContent, Scripts } from '@tanstack/react-router'
import { Fragment, useEffect, type ReactNode } from 'react'

import { CHOOSE_LANGUAGE, t, useLanguage } from '#/lib/language'
import { startMusic } from '#/lib/music'
import { startOffline } from '#/lib/offline'
import { startProfileSync } from '#/lib/profile'
import { startSound } from '#/lib/sound'

import styles from '../styles.css?url'

const description = () =>
  t(
    'Card games for one deck and one phone. Play alone or at a table with friends.',
    'Kartenspiele für ein Deck und ein Handy. Spiel allein oder mit Freunden an einem Tisch.',
  )

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: '#140109' },
      { name: 'apple-mobile-web-app-title', content: 'Ace & Ember' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
      { title: 'Ace & Ember' },
      { name: 'description', content: description() },
    ],
    links: [
      { rel: 'stylesheet', href: styles },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'icon', href: '/icon-192.png', type: 'image/png' },
      { rel: 'apple-touch-icon', href: '/icon-180.png' },
    ],
  }),
  shellComponent: Shell,
})

function Shell({ children }: { children: ReactNode }) {
  const language = useLanguage()
  useEffect(() => {
    const stopSync = startProfileSync()
    const stopMusic = startMusic()
    const stopSound = startSound()
    const stopOffline = startOffline()
    return () => {
      stopSync()
      stopMusic()
      stopSound()
      stopOffline()
    }
  }, [])
  return (
    <html lang={language}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: CHOOSE_LANGUAGE }} />
        <HeadContent />
      </head>
      <body>
        {/* Another language draws the page anew. The music belongs to no page and plays on. */}
        <Fragment key={language}>{children}</Fragment>
        <Scripts />
      </body>
    </html>
  )
}
