import { Input } from '#/components/ui/input'
import { NAME_LENGTH } from '#/games/table-protocol'
import { t } from '#/lib/language'

export function NameField({
  value,
  onChange,
}: {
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
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={NAME_LENGTH}
        autoComplete="nickname"
        enterKeyHint="done"
      />
    </div>
  )
}
