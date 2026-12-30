import { Input } from '#/components/ui/input'
import { NAME_LENGTH } from '#/games/table-protocol'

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
        Your name at the table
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
