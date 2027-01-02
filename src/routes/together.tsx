import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Bot, Smartphone } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'

import { GameFrame } from '#/components/game-frame'
import { NameField } from '#/components/name-field'
import { PaperEdge } from '#/components/paper-edge'
import { PasswordGate } from '#/components/password-gate'
import { Button, buttonVariants } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { friendsFor, isOpenGame, isTableGame, isTeam, type TableGame } from '#/games/catalog'
import { CODE_LENGTH, codeSchema, noTablesToday } from '#/games/table-protocol'
import { t } from '#/lib/language'
import { lock } from '#/lib/lock'
import { getProfile, profileReady, updateProfile } from '#/lib/profile'

export const Route = createFileRoute('/together')({
  ssr: false,
  validateSearch: (search): { game?: TableGame } =>
    isTableGame(search['game']) ? { game: search['game'] } : {},
  beforeLoad: profileReady,
  head: () => ({
    meta: [{ title: t('Play together | Ace & Ember', 'Zusammen spielen | Ace & Ember') }],
  }),
  component: Together,
})

function Together() {
  const { game = 'regicide' } = Route.useSearch()
  return (
    <PasswordGate game={game}>
      <TogetherGame game={game} />
    </PasswordGate>
  )
}

function TogetherGame({ game }: { game: TableGame }) {
  const navigate = useNavigate()
  const [name, setName] = useState(() => getProfile().name)
  const [code, setCode] = useState('')
  const [error, setError] = useState<'name' | 'code' | 'open' | 'full' | 'often' | null>(null)
  const [busy, setBusy] = useState(false)

  function ready() {
    if (name.trim()) {
      updateProfile({ name: name.trim() })
      return true
    }
    setError('name')
    return false
  }

  async function open() {
    if (busy || !ready()) return
    setBusy(true)
    setError(null)
    try {
      const response = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ game }),
      })
      if (response.status === 429) {
        setError(response.headers.has('retry-after') ? 'often' : 'full')
        setBusy(false)
        return
      }
      if (response.status === 403) {
        lock()
        return
      }
      const table = z.object({ code: z.string() }).parse(await response.json())
      await navigate({ to: '/table/$code', params: { code: table.code } })
    } catch {
      setError('open')
      setBusy(false)
    }
  }

  function join(event: FormEvent) {
    event.preventDefault()
    if (busy || !ready()) return
    const parsed = codeSchema.safeParse(code)
    if (!parsed.success) return setError('code')
    void navigate({ to: '/table/$code', params: { code: parsed.data } })
  }

  return (
    <GameFrame game={game} scrolls>
      <main className="mt-auto">
        <div className="px-5 pb-5 short:pb-3">
          <h2 className="text-5xl short:text-4xl">{t('Play together', 'Zusammen spielen')}</h2>
          <p className="mt-2 text-lg">
            {friendsFor(game)}
            {t(', one phone each.', ', je ein Handy.')}
          </p>
        </div>
        <PaperEdge className="text-panel" />
        <div className="grid gap-4 bg-panel px-5 pt-3 pb-safe short:gap-3">
          <NameField
            value={name}
            invalid={error === 'name'}
            onChange={(value) => {
              setName(value)
              if (error === 'name') setError(null)
            }}
          />
          <Button size="large" disabled={busy} onClick={open}>
            {busy
              ? t('Opening table…', 'Tisch wird geöffnet…')
              : t('Open a new table', 'Neuen Tisch öffnen')}
          </Button>
          <form onSubmit={join} className="grid gap-2">
            <label htmlFor="code" className="text-lg font-bold">
              {t(`Table code (${CODE_LENGTH} letters)`, `Tischcode (${CODE_LENGTH} Buchstaben)`)}
            </label>
            <div>
              <div className="flex gap-3">
                <Input
                  id="code"
                  value={code}
                  aria-invalid={error === 'code'}
                  aria-describedby={error === 'code' ? 'table-error' : undefined}
                  onChange={(event) => {
                    setCode(event.target.value.toUpperCase())
                    if (error === 'code') setError(null)
                  }}
                  maxLength={CODE_LENGTH}
                  autoCapitalize="characters"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="flex-1 font-display text-2xl font-normal sm:text-3xl sm:tracking-wide"
                />
                <Button type="submit" variant="accent" size="stage" disabled={busy}>
                  {t('Join', 'Beitreten')}
                </Button>
              </div>
              <p
                id="table-error"
                role="alert"
                className="mt-1 min-h-[1lh] text-base font-bold text-light"
              >
                {error === 'code' &&
                  t('Check the code in your invitation.', 'Prüfe den Code in deiner Einladung.')}
                {error === 'full' && noTablesToday()}
                {error === 'often' &&
                  t(
                    'Many new tables were just opened from your connection. Please wait a minute.',
                    'Von deinem Anschluss wurden gerade viele neue Tische geöffnet. Warte bitte eine Minute.',
                  )}
                {error === 'open' &&
                  t(
                    'No connection. Please try again.',
                    'Keine Verbindung. Versuch es noch einmal.',
                  )}
              </p>
            </div>
          </form>
          {isOpenGame(game) && (
            <Link
              to="/one-device/$game"
              params={{ game }}
              className={buttonVariants({ variant: 'quiet' })}
            >
              <Smartphone />
              {t('All on one device', 'Alle an einem Gerät')}
            </Link>
          )}
          <Link
            to="/computer/$game"
            params={{ game }}
            className={buttonVariants({ variant: 'quiet' })}
          >
            <Bot />
            {isTeam(game)
              ? t('With the computer', 'Mit dem Computer')
              : t('Against the computer', 'Gegen den Computer')}
          </Link>
        </div>
      </main>
    </GameFrame>
  )
}
