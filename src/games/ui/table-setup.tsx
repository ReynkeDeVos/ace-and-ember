import { ChevronDown } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { GAME_INFO, TABLE_GAMES, type TableGame } from '#/games/catalog'
import { SIMPLE } from '#/games/collapsi'
import { PLAIN_TABLE } from '#/games/duel52-cup'
import { PLAIN_DUEL } from '#/games/duels'

type Options = Record<string, unknown>
interface Setting {
  key: string
  label: string
  /** Value and name. A switch has none. */
  values?: [value: string | number, label: string, note: string][]
  note?: string
  /** Not for every number of players, or not together with another choice. */
  only?: (players: number, options: Options) => boolean
  /** Only for a table with nobody else. */
  alone?: boolean
}

const CHOICES: Partial<Record<TableGame, Setting[]>> = {
  gin: [
    {
      key: 'mode',
      label: 'Rules',
      values: [
        ['classic', 'Classic', 'Knock with 10 or less, play to 100.'],
        ['oklahoma', 'Oklahoma', 'The first card sets the limit, play to 150.'],
      ],
      // Teams have their own rules.
      only: (players) => players <= 3,
    },
  ],
  duel52: [
    {
      key: 'cup',
      label: 'Four players',
      values: [
        ['none', 'Teams', 'Two against two.'],
        ['single', 'Cup', 'One loss and you are out.'],
        ['double', 'Long cup', 'Out after two losses.'],
      ],
      only: (players) => players === 4,
    },
    {
      key: 'length',
      label: 'Length',
      values: [
        ['quick', 'Quick', '16 cards stay out.'],
        ['standard', 'Standard', '10 cards stay out.'],
        ['long', 'Long', 'The whole deck.'],
      ],
      // The expansion sets its own number of cards.
      only: (players, { heroes, banners }) => players <= 2 && !heroes && !banners,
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
  duels: [
    {
      key: 'rival',
      label: 'You fight',
      values: [
        ['hero', 'A hero', 'The computer plays like you.'],
        ['nemesis', 'The Nemesis', 'Your dark side, with its own rules.'],
      ],
      alone: true,
    },
    {
      key: 'start',
      label: 'The Nemesis begins',
      values: [
        [0, 'Weak', 'Without a level.'],
        [2, 'Strong', 'On level 1.'],
        [5, 'Cruel', 'On level 2.'],
      ],
      only: (_, { rival }) => rival === 'nemesis',
      alone: true,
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
const PLAINS: Partial<Record<TableGame, Options>> = {
  gin: { mode: 'classic' },
  duel52: { ...PLAIN_TABLE },
  duels: { ...PLAIN_DUEL },
  collapsi: { ...SIMPLE },
}

/** A few values side by side. One of them is chosen. */
export function Choice<Value extends string | number>({
  label,
  value: chosen,
  values,
  onChoose,
}: {
  label: string
  value: unknown
  values: [value: Value, name: string, note: string][]
  onChoose: (value: Value) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-base font-bold">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {values.map(([value, name, note]) => (
          <Button
            key={value}
            variant={chosen === value ? 'glow' : 'quiet'}
            aria-pressed={chosen === value}
            onClick={() => onChoose(value)}
          >
            <span>
              {name}
              {note && <span className="block text-sm font-medium">{note}</span>}
            </span>
          </Button>
        ))}
      </div>
    </fieldset>
  )
}

/** Which game the table plays, and how. Anyone at the table may change it. */
export function TableSetup({
  game,
  options,
  players,
  alone = false,
  onChange,
}: {
  game: TableGame
  options: Options
  players: number
  /** Only the computer sits at the other seats. */
  alone?: boolean
  onChange: (game: TableGame, options: Options) => void
}) {
  const choices = (CHOICES[game] ?? []).filter(
    ({ only, alone: hidden }) => (alone || !hidden) && (only?.(players, options) ?? true),
  )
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
                      onClick={() => id !== game && onChange(id, PLAINS[id] ?? {})}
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
          <Choice
            key={key}
            label={label}
            value={options[key]}
            values={values}
            onChoose={(value) => set(key, value)}
          />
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
