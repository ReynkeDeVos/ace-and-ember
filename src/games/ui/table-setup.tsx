import { ChevronDown } from 'lucide-react'
import type { z } from 'zod'

import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { GAME_INFO, TABLE_GAMES, type TableGame } from '#/games/catalog'
import { collapsiOptionsSchema, SIMPLE } from '#/games/collapsi'
import { duel52OptionsSchema, PLAIN } from '#/games/duel52'
import { ginOptionsSchema } from '#/games/gin'

type Options = Record<string, unknown>
interface Choice {
  key: string
  label: string
  /** Value and name. A switch has none. */
  values?: [value: string, label: string, note: string][]
  note?: string
  /** Not for this number of players. */
  only?: (players: number) => boolean
}

const CHOICES: Partial<Record<TableGame, Choice[]>> = {
  gin: [
    {
      key: 'mode',
      label: 'Rules',
      values: [
        ['classic', 'Classic', 'Knock with 10 or less, play to 100.'],
        ['oklahoma', 'Oklahoma', 'The first card sets the limit, play to 150.'],
      ],
    },
  ],
  duel52: [
    {
      key: 'length',
      label: 'Length',
      values: [
        ['quick', 'Quick', '16 cards stay out.'],
        ['standard', 'Standard', '10 cards stay out.'],
        ['long', 'Long', 'The whole deck.'],
      ],
      only: (players) => players <= 2,
    },
    {
      key: 'heroes',
      label: 'Heroes',
      note: 'One open hero for each side.',
      only: (players) => players <= 2,
    },
    {
      key: 'banners',
      label: 'Bannermen',
      note: 'Two of your numbers become stronger.',
      only: (players) => players <= 2,
    },
    {
      key: 'forts',
      label: 'Forts',
      note: 'Help for lanes that are overrun.',
      only: (players) => players <= 2,
    },
  ],
  collapsi: [
    {
      key: 'board',
      label: 'Board',
      values: [
        ['small', 'Small', 'Four by four.'],
        ['big', 'Big', 'Six by six.'],
      ],
      only: (players) => players <= 2,
    },
    { key: 'shift', label: 'Sliding stones', note: 'Rows and columns slide after each move.' },
    { key: 'choice', label: 'Free start', note: 'Everyone chooses a first stone.' },
    { key: 'match', label: 'Match', note: 'Several rounds with points.' },
  ],
}
const SCHEMAS: Partial<Record<TableGame, [schema: z.ZodType<object>, plain: object]>> = {
  gin: [ginOptionsSchema, { mode: 'classic' }],
  duel52: [duel52OptionsSchema, PLAIN],
  collapsi: [collapsiOptionsSchema, SIMPLE],
}
const plainOf = (game: TableGame): Options => ({ ...SCHEMAS[game]?.[1] })

/** Which game the table plays, and how. Anyone at the table may change it. */
export function TableSetup({
  game,
  options,
  players,
  onChange,
}: {
  game: TableGame
  options: Options
  players: number
  onChange: (game: TableGame, options: Options) => void
}) {
  const choices = (CHOICES[game] ?? []).filter(({ only }) => only?.(players) ?? true)
  const set = (key: string, value: unknown) => onChange(game, { ...options, [key]: value })
  return (
    <div className="grid gap-3">
      <Drawer>
        <DrawerTrigger
          render={
            <Button variant="quiet">
              {GAME_INFO[game].name} <ChevronDown />
            </Button>
          }
        />
        <DrawerContent title="What do you play?">
          <ul className="mt-4 grid gap-2">
            {TABLE_GAMES.map((id) => (
              <li key={id} className="grid">
                <DrawerClose
                  render={
                    <Button
                      variant={id === game ? 'glow' : 'quiet'}
                      aria-pressed={id === game}
                      onClick={() => id !== game && onChange(id, plainOf(id))}
                    >
                      <span>
                        {GAME_INFO[id].name}
                        <span className="block text-base font-medium">
                          {GAME_INFO[id].players.replace('Solo or ', '')}
                        </span>
                      </span>
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        </DrawerContent>
      </Drawer>
      {choices.map(({ key, label, values, note }) =>
        values ? (
          <fieldset key={key}>
            <legend className="mb-1.5 text-base font-bold">{label}</legend>
            <div className="grid auto-cols-fr grid-flow-col gap-2">
              {values.map(([value, name, about]) => (
                <Button
                  key={value}
                  variant={options[key] === value ? 'glow' : 'quiet'}
                  aria-pressed={options[key] === value}
                  onClick={() => set(key, value)}
                >
                  <span>
                    {name}
                    <span className="block text-sm font-medium">{about}</span>
                  </span>
                </Button>
              ))}
            </div>
          </fieldset>
        ) : (
          <label
            key={key}
            htmlFor={`option-${key}`}
            className="flex min-h-11 items-center gap-3 text-lg leading-tight"
          >
            <input
              id={`option-${key}`}
              aria-label={label}
              type="checkbox"
              checked={options[key] === true}
              onChange={(event) => set(key, event.target.checked)}
              className="size-6 shrink-0"
            />
            <span>
              <strong>{label}</strong>
              <span className="block text-base">{note}</span>
            </span>
          </label>
        ),
      )}
    </div>
  )
}
