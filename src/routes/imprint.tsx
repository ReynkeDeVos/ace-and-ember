import { createFileRoute, Link } from '@tanstack/react-router'

import { Operator } from '#/components/operator'
import { Section, textLink, TextPage } from '#/components/text-page'
import { t } from '#/lib/language'

export const Route = createFileRoute('/imprint')({
  ssr: false,
  head: () => ({
    meta: [{ title: t('Imprint | Ace & Ember', 'Impressum | Ace & Ember') }],
  }),
  component: Imprint,
})

function Imprint() {
  return (
    <TextPage title={t('Imprint', 'Impressum')}>
      <Section title={t('Who runs this site', 'Angaben nach § 5 DDG und § 18 MStV')}>
        <Operator />
      </Section>
      <Section title={t('About this site', 'Über diese Seite')}>
        <p>
          {t(
            'Ace & Ember is a private fan project. It costs nothing, shows no advertising and earns no money. It is not connected to the authors or publishers of the games.',
            'Ace & Ember ist ein privates Fanprojekt. Es kostet nichts, zeigt keine Werbung und verdient kein Geld. Es steht in keiner Verbindung zu den Menschen oder Verlagen hinter den Spielen.',
          )}
        </p>
        <p className="flex flex-wrap gap-x-6">
          <Link to="/privacy" className={textLink}>
            {t('Privacy', 'Datenschutz')}
          </Link>
          <Link to="/credits" className={textLink}>
            {t('Credits', 'Quellen')}
          </Link>
        </p>
      </Section>
    </TextPage>
  )
}
