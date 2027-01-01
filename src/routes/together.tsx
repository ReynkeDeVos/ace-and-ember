import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Bot } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'

import { GameFrame } from '#/components/game-frame'
import { NameField } from '#/components/name-field'
import { PaperEdge } from '#/components/paper-edge'
import { Button, buttonVariants } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { friendsFor, isTableGame, isTeam, type TableGame } from '#/games/catalog'
import { CODE_LENGTH, codeSchema } from '#/games/table-protocol'
import { t } from '#/lib/language'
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
  const navigate = useNavigate()
  const { game = 'regicide' } = Route.useSearch()
  const [name, setName] = useState(() => getProfile().name)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function ready() {
    if (name.trim()) {
      updateProfile({ name: name.trim() })
      return true
    }
    setError(t('Tell the others your name first.', 'Sag den anderen zuerst deinen Namen.'))
    return false
  }

  async function open() {
    if (!ready()) return
    setBusy(true)
    setError(null)
    try {
      const response = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ game }),
      })
      const table = z.object({ code: z.string() }).parse(await response.json())
      await navigate({ to: '/table/$code', params: { code: table.code } })
    } catch {
      setError(
        t(
          'The table could not be opened. Check your connection and try again.',
          'Der Tisch ließ sich nicht öffnen. Prüfe deine Verbindung und versuch es noch einmal.',
        ),
      )
      setBusy(false)
    }
  }

  function join(event: FormEvent) {
    event.preventDefault()
    if (!ready()) return
    const parsed = codeSchema.safeParse(code)
    if (!parsed.success)
      return setError(
        t(
          `A table code has ${CODE_LENGTH} letters.`,
          `Ein Tischcode hat ${CODE_LENGTH} Buchstaben.`,
        ),
      )
    void navigate({ to: '/table/$code', params: { code: parsed.data } })
  }

  return (
    <GameFrame game={game} scrolls>
      <main className="mt-auto">
        <div className="px-5 pb-5">
          <h2 className="text-5xl">{t('Play together', 'Zusammen spielen')}</h2>
          <p className="mt-2 text-lg">
            {friendsFor(game)}
            {t(', each on their own phone.', ', jeder auf dem eigenen Handy.')}
          </p>
        </div>
        <PaperEdge className="text-panel" />
        <div className="grid gap-5 bg-panel px-5 pt-3 pb-safe">
          <NameField value={name} onChange={setName} />
          <Button size="large" disabled={busy} onClick={open}>
            {busy
              ? t('Opening a table', 'Tisch wird geöffnet')
              : t('Open a new table', 'Neuen Tisch öffnen')}
          </Button>
          <form onSubmit={join} className="grid gap-2">
            <label htmlFor="code" className="text-lg font-bold">
              {t('Or join with a table code', 'Oder mit einem Tischcode dazukommen')}
            </label>
            <div className="flex gap-3">
              <Input
                id="code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                maxLength={CODE_LENGTH}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="flex-1 font-display text-3xl font-normal tracking-widest"
              />
              <Button type="submit" variant="accent" size="large">
                {t('Join', 'Beitreten')}
              </Button>
            </div>
          </form>
          <Link
            to="/computer/$game"
            params={{ game }}
            className={buttonVariants({ variant: 'quiet' })}
          >
            <Bot />
            {isTeam(game)
              ? t('Play with the computer', 'Mit dem Computer spielen')
              : t('Play against the computer', 'Gegen den Computer spielen')}
          </Link>
          <p role="alert" className="min-h-6 text-lg font-bold text-light">
            {error}
          </p>
        </div>
      </main>
    </GameFrame>
  )
}
