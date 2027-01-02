import { IMPRINT } from '#/lib/imprint'
import { t } from '#/lib/language'

import { textLink } from './text-page'

/** Name, address and mail of whoever runs the site. */
export function Operator() {
  if (!IMPRINT)
    return (
      <p>
        {t('The operator has not been entered yet.', 'Der Betreiber ist noch nicht eingetragen.')}
      </p>
    )
  return (
    <address className="not-italic">
      {[IMPRINT.name, ...IMPRINT.lines].map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p>
        {t('Email', 'E-Mail')}:{' '}
        <a href={`mailto:${IMPRINT.email}`} className={`${textLink} wrap-anywhere`}>
          {IMPRINT.email}
        </a>
      </p>
    </address>
  )
}
