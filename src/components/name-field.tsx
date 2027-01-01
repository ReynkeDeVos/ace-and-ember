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
      {invalid && (
        <p id="name-error" role="alert" className="text-lg font-bold text-light">
          {t('Enter your name to play.', 'Gib deinen Namen ein.')}
        </p>
      )}
    </div>
  )
}
