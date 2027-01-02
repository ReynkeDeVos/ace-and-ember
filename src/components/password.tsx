import { useId, useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { t } from '#/lib/language'
import { unlock } from '#/lib/lock'

export const whyLocked = () =>
  t(
    'You need a password to play. The lessons and the rules are open to everybody.',
    'Zum Spielen brauchst du ein Passwort. Die Lektionen und die Regeln sind für alle offen.',
  )

/** What it covers comes by itself once the password is right. */
export function PasswordForm() {
  const id = useId()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<'wrong' | 'often' | 'offline' | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault()
        if (busy || !password.trim()) return
        setBusy(true)
        setError(null)
        const answer = await unlock(password)
        if (answer === 'open') return
        setError(answer)
        setBusy(false)
      }}
    >
      <label htmlFor={id} className="text-lg font-bold">
        {t('Password', 'Passwort')}
      </label>
      <div>
        <Input
          id={id}
          type="password"
          value={password}
          aria-invalid={error === 'wrong'}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            setPassword(event.target.value)
            setError(null)
          }}
          maxLength={200}
          autoComplete="current-password"
          enterKeyHint="go"
        />
        {/* It always has its place, so nothing moves. */}
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 min-h-[1lh] text-base font-bold text-light"
        >
          {error === 'wrong' &&
            t('That is not the password.', 'Das ist nicht das richtige Passwort.')}
          {error === 'often' &&
            t(
              'Too many tries. Please wait a minute.',
              'Zu viele Versuche. Warte bitte eine Minute.',
            )}
          {error === 'offline' &&
            t('No connection. Please try again.', 'Keine Verbindung. Versuch es noch einmal.')}
        </p>
      </div>
      <Button type="submit" size="large" disabled={busy || !password.trim()}>
        {t('Unlock', 'Freischalten')}
      </Button>
    </form>
  )
}
