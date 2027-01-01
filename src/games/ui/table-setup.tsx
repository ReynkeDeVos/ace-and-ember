import { cn } from 'cn'
import { ChevronDown } from 'lucide-react'

import type { Level } from '#/bots/levels'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { friendsFor, GAME_INFO, TABLE_GAMES, type TableGame } from '#/games/catalog'
import { SIMPLE } from '#/games/collapsi'
import { PLAIN_CROWN } from '#/games/crown'
import { PLAIN_CUTTLE } from '#/games/cuttle-cup'
import { PLAIN_TABLE } from '#/games/duel52-cup'
import { PLAIN_DUEL } from '#/games/duels'
import { spoken, t } from '#/lib/language'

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

/** Games for two are also played as a tournament of four. */
const fourPlayers = (): Setting => ({
  key: 'cup',
  label: t('Four players', 'Zu viert'),
  values: [
    ['none', 'Teams', t('Two against two.', 'Zwei gegen zwei.')],
    ['single', t('Cup', 'Pokal'), t('Out after one loss.', 'Raus nach einer Niederlage.')],
    [
      'double',
      t('Long cup', 'Langer Pokal'),
      t('Out after two losses.', 'Raus nach zwei Niederlagen.'),
    ],
  ],
  only: (players) => players === 4,
})

const CHOICES = spoken((): Partial<Record<TableGame, Setting[]>> => ({
  gin: [
    {
      key: 'mode',
      label: t('Rules', 'Regeln'),
      values: [
        [
          'classic',
          t('Classic', 'Klassisch'),
          t('Knock at 10 or less. First to 100.', 'Klopfen bis 10. Ziel: 100 Punkte.'),
        ],
        [
          'oklahoma',
          'Oklahoma',
          t(
            'First card sets the limit. First to 150.',
            'Die erste Karte setzt das Limit. Ziel: 150 Punkte.',
          ),
        ],
      ],
      // Teams have their own rules.
      only: (players) => players <= 3,
    },
  ],
  cuttle: [
    {
      key: 'match',
      label: t('Match', 'Partie'),
      note: t(
        'First to win two games wins the match.',
        'Wer zuerst zweimal gewinnt, gewinnt die Partie.',
      ),
      only: (players) => players <= 2,
    },
    {
      key: 'jokers',
      label: t('With Jokers', 'Mit Jokern'),
      note: t(
        'Two Jokers join. Each steals a lasting card.',
        'Zwei Joker spielen mit. Jeder stiehlt eine bleibende Karte.',
      ),
      // With more players they always join.
      only: (players) => players <= 2,
    },
    fourPlayers(),
  ],
  duel52: [
    fourPlayers(),
    {
      key: 'length',
      label: t('Length', 'Länge'),
      values: [
        ['quick', t('Quick', 'Kurz'), t('16 fewer cards.', '16 Karten weniger.')],
        ['standard', t('Standard', 'Normal'), t('10 fewer cards.', '10 Karten weniger.')],
        ['long', t('Long', 'Lang'), t('The whole deck.', 'Das ganze Deck.')],
      ],
      // The expansion sets its own number of cards.
      only: (players, { heroes, banners }) => players <= 2 && !heroes && !banners,
    },
    {
      key: 'heroes',
      label: t('Heroes', 'Helden'),
      note: t('One open hero for each side.', 'Ein offener Held für jede Seite.'),
      only: (players) => players <= 2,
    },
    {
      key: 'banners',
      label: t('Bannermen', 'Bannerträger'),
      note: t('Two of your ranks get stronger.', 'Zwei deiner Kartenwerte werden stärker.'),
      only: (players) => players <= 2,
    },
    {
      key: 'forts',
      label: t('Forts', 'Festungen'),
      note: t('Help for lanes that are overrun.', 'Hilfe für überrannte Bahnen.'),
      only: (players) => players <= 2,
    },
  ],
  crown: [
    {
      key: 'standAside',
      label: t('Stand aside', 'Zur Seite treten'),
      note: t(
        'For experts: a weaker royal may step down for extra cards.',
        'Für Geübte: Eine schwächere Figur darf für Extrakarten abtreten.',
      ),
    },
  ],
  duels: [
    {
      key: 'rival',
      label: t('Duel against', 'Duell gegen'),
      values: [
        [
          'hero',
          t('A hero', 'Einen Helden'),
          t('The computer plays like you.', 'Der Computer spielt wie du.'),
        ],
        [
          'nemesis',
          t('The Nemesis', 'Die Nemesis'),
          t('A dark hero with special rules.', 'Ein dunkler Held mit eigenen Regeln.'),
        ],
      ],
      alone: true,
    },
    {
      key: 'start',
      label: t('The Nemesis begins', 'Die Nemesis beginnt'),
      values: [
        [0, t('Weak', 'Schwach'), t('Without a level.', 'Ohne Stufe.')],
        [2, t('Strong', 'Stark'), t('On level 1.', 'Auf Stufe 1.')],
        [5, t('Cruel', 'Grausam'), t('On level 2.', 'Auf Stufe 2.')],
        [8, t('Merciless', 'Gnadenlos'), t('On level 3.', 'Auf Stufe 3.')],
      ],
      only: (_, { rival }) => rival === 'nemesis',
      alone: true,
    },
  ],
  collapsi: [
    {
      key: 'board',
      label: t('Board', 'Brett'),
      values: [
        ['small', t('Small', 'Klein'), '4 × 4'],
        ['big', t('Big', 'Groß'), '6 × 6'],
      ],
      only: (players) => players <= 2,
    },
    {
      key: 'shift',
      label: t('Sliding stones', 'Rutschende Steine'),
      note: t(
        'Rows and columns slide after each move.',
        'Reihen und Spalten rutschen nach jedem Zug.',
      ),
    },
    {
      key: 'choice',
      label: t('Free start', 'Freier Start'),
      note: t('Everyone chooses a first stone.', 'Alle wählen ihren ersten Stein.'),
    },
    {
      key: 'match',
      label: t('Match', 'Partie'),
      note: t('Several rounds with points.', 'Mehrere Runden mit Punkten.'),
    },
  ],
}))
const PLAINS: Partial<Record<TableGame, Options>> = {
  gin: { mode: 'classic' },
  cuttle: { ...PLAIN_CUTTLE },
  crown: { ...PLAIN_CROWN },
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
      <div
        className={cn(
          'grid gap-2',
          // Four names side by side are too wide for a phone, four numbers are not.
          values.length > 3 && values.some(([, , note]) => note)
            ? 'grid-cols-2 wide:grid-cols-4'
            : 'auto-cols-fr grid-flow-col',
        )}
      >
        {values.map(([value, name, note]) => (
          <Button
            key={value}
            size="small"
            variant={chosen === value ? 'glow' : 'quiet'}
            aria-pressed={chosen === value}
            onClick={() => onChoose(value)}
          >
            <span>
              {name}
              {note && (
                <span className="block text-base leading-tight font-medium text-balance">
                  {note}
                </span>
              )}
            </span>
          </Button>
        ))}
      </div>
    </fieldset>
  )
}

/** How well the computer players play. In Regicide they always do their best. */
export function ComputerLevel({
  level,
  onChoose,
}: {
  level: Level
  onChoose: (level: Level) => void
}) {
  return (
    <Choice
      label={t('Computer strength', 'Spielstärke')}
      value={level}
      values={[
        ['easy', t('Easy', 'Leicht'), t('Makes mistakes.', 'Macht Fehler.')],
        ['strong', t('Strong', 'Stark'), t('Thinks ahead.', 'Denkt voraus.')],
      ]}
      onChoose={onChoose}
    />
  )
}

/** Which game the table plays, and how. Anyone at the table may change it. */
export function TableSetup({
  game,
  options,
  players,
  alone = false,
  disabled = false,
  onChange,
}: {
  game: TableGame
  options: Options
  players: number
  /** Only the computer sits at the other seats. */
  alone?: boolean
  /** Nothing reaches the table now. The list of games may be open already. */
  disabled?: boolean
  onChange: (game: TableGame, options: Options) => void
}) {
  const choices = (CHOICES()[game] ?? []).filter(
    ({ only, alone: hidden }) => (alone || !hidden) && (only?.(players, options) ?? true),
  )
  const set = (key: string, value: unknown) => onChange(game, { ...options, [key]: value })
  return (
    <div className="grid gap-3 short:gap-2">
      <Drawer>
        <DrawerTrigger
          render={
            <Button variant="quiet">
              {GAME_INFO[game].name} <ChevronDown />
            </Button>
          }
        />
        <DrawerContent title={t('Choose a game', 'Spiel wählen')}>
          <ul className="mt-4 grid gap-2">
            {TABLE_GAMES.map((id) => (
              <li key={id} className="grid">
                <DrawerClose
                  render={
                    <Button
                      variant={id === game ? 'glow' : 'quiet'}
                      aria-pressed={id === game}
                      disabled={disabled}
                      onClick={() => id !== game && onChange(id, PLAINS[id] ?? {})}
                    >
                      <span>
                        {GAME_INFO[id].name}
                        <span className="block text-base font-medium">{friendsFor(id)}</span>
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
            className="flex min-h-[44px] cursor-pointer items-center gap-3 text-lg leading-tight hover:text-light has-disabled:cursor-not-allowed has-disabled:text-paper-dim"
          >
            <input
              id={`option-${key}`}
              aria-label={label}
              aria-describedby={`note-${key}`}
              type="checkbox"
              checked={options[key] === true}
              onChange={(event) => set(key, event.target.checked)}
              className="size-6 shrink-0"
            />
            <span>
              <strong>{label}</strong>
              <span id={`note-${key}`} className="block text-base">
                {note}
              </span>
            </span>
          </label>
        ),
      )}
    </div>
  )
}
