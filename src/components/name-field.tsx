import { Input } from '#/components/ui/input'
import { NAME_LENGTH } from '#/games/table-protocol'
import { t } from '#/lib/language'

export function NameField({
  invalid,
  value,
  onChange,
}: {
  invalid?: boolean
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor="name" className="text-lg font-bold">
        {t('Your name at the table', 'Dein Name am Tisch')}
      </label>
      <div>
        <Input
          id="name"
          aria-invalid={invalid}
          aria-describedby={invalid ? 'name-error' : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={NAME_LENGTH}
          autoComplete="nickname"
          enterKeyHint="done"
        />
        {/* It always has its place, so nothing moves and a screen reader notices when it gets its text. */}
        <p id="name-error" role="alert" className="mt-1 min-h-[1lh] text-base font-bold text-light">
          {invalid && t('Enter your name to play.', 'Gib deinen Namen ein.')}
        </p>
      </div>
    </div>
  )
}
