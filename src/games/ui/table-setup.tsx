import { cn } from 'cn'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

import type { Level } from '#/bots/levels'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { friendsFor, GAME_INFO, isLocked, TABLE_GAMES, type TableGame } from '#/games/catalog'
import { SIMPLE } from '#/games/collapsi'
import { PLAIN_CROWN } from '#/games/crown'
import { PLAIN_CUTTLE } from '#/games/cuttle-cup'
import { PLAIN_TABLE } from '#/games/duel52-cup'
import { PLAIN_DUEL } from '#/games/duels'
import { PLAIN_GIN } from '#/games/gin'
import { spoken, t } from '#/lib/language'
import { useLock } from '#/lib/lock'

type Options = Record<string, unknown>
interface Setting {
  key: string
  label: string
  /** Value and name. A switch has none. */
  values?: [value: string | number, label: string, note: string][]
  note?: string
  /** Not for every number of players, or not together with another choice. It stays in sight then. */
  only?: (players: number, options: Options) => boolean
  /** Says so beside the label, always, so nothing moves. */
  when?: string
  /** What the rules set while nobody can choose. Nothing without it. */
  fixed?: (players: number, options: Options) => unknown
  /** Only for a table with nobody else. */
  alone?: boolean
  /** Everybody has to know it before the game. All other settings are variants. */
  main?: boolean
  /** None of its values is more standard than the others. */
  equal?: boolean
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
  when: t('only with four', 'nur zu viert'),
})

const CHOICES = spoken((): Partial<Record<TableGame, Setting[]>> => ({
  gin: [
    {
      key: 'mode',
      label: t('Way to play', 'Spielart'),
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
      fixed: () => 'classic',
    },
    {
      key: 'aceGin',
      label: t('Ace asks for gin', 'Ass verlangt Gin'),
      note: t(
        'If the first card is an Ace, only gin ends the hand.',
        'Ist die erste Karte ein Ass, beendet nur ein Gin die Runde.',
      ),
      only: (players, { mode }) => players <= 3 && mode === 'oklahoma',
      when: t('only in Oklahoma', 'nur bei Oklahoma'),
      fixed: () => false,
    },
    {
      key: 'moreBoxes',
      label: t('More boxes', 'Mehr Boxen'),
      note: t(
        'An undercut counts as 2 hands won, a gin as 3.',
        'Unterbieten zählt wie 2 gewonnene Runden, ein Gin wie 3.',
      ),
      only: (players, { mode }) => players <= 3 && mode === 'oklahoma',
      when: t('only in Oklahoma', 'nur bei Oklahoma'),
      fixed: () => false,
    },
    {
      key: 'bonus',
      label: t('Bonus points', 'Bonuspunkte'),
      values: [
        ['classic', t('Normal', 'Normal'), t('Gin 20, undercut 10.', 'Gin 20, Unterbieten 10.')],
        ['high', t('High', 'Hoch'), t('Gin 25, undercut 20.', 'Gin 25, Unterbieten 20.')],
        ['equal', t('All 25', 'Alle 25'), t('Each hand won, too.', 'Auch jede gewonnene Runde.')],
      ],
      only: (players) => players <= 3,
      fixed: () => 'classic',
    },
    {
      key: 'dealer',
      label: t('Who deals next', 'Wer gibt als Nächstes'),
      values: [
        ['winner', t('The winner', 'Wer gewinnt'), ''],
        ['loser', t('The loser', 'Wer verliert'), ''],
        ['turns', t('In turns', 'Reihum'), ''],
      ],
      // With three, whoever has lost always deals.
      only: (players) => players <= 2,
      when: t('only with two', 'nur zu zweit'),
      fixed: (players) => (players === 3 ? 'loser' : 'turns'),
    },
    {
      key: 'eleven',
      label: t('Begin with eleven', 'Start mit elf Karten'),
      note: t(
        'No open card. Whoever begins gets one more and discards.',
        'Keine offene Karte. Wer beginnt, bekommt eine mehr und wirft ab.',
      ),
      // Oklahoma needs the open card.
      only: (players, { mode }) => players <= 3 && mode !== 'oklahoma',
      when: t('not in Oklahoma', 'nicht bei Oklahoma'),
      fixed: () => false,
    },
    {
      key: 'putBack',
      label: t('Throw it back', 'Zurückwerfen'),
      note: t(
        'You may discard the open card you have just taken.',
        'Die gerade genommene offene Karte darfst du gleich wieder abwerfen.',
      ),
      only: (players) => players <= 3,
      fixed: () => false,
    },
    {
      key: 'lastChance',
      label: t('Last chance', 'Letzte Chance'),
      note: t(
        'The very last discard may still be taken to knock.',
        'Mit der allerletzten Ablage darf man noch klopfen.',
      ),
      only: (players) => players <= 3,
      fixed: () => false,
    },
    {
      key: 'shutout',
      label: t('Shutout', 'Zu null'),
      note: t(
        'If the others have no points, the winner’s whole score doubles.',
        'Haben die anderen keine Punkte, verdoppelt sich die ganze Siegsumme.',
      ),
      only: (players) => players <= 3,
      fixed: () => false,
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
      when: t('only with two', 'nur zu zweit'),
      fixed: () => false,
    },
    {
      key: 'jokers',
      label: t('Jokers', 'Joker'),
      note: t(
        'Two Jokers join. Each steals a lasting card.',
        'Zwei Joker spielen mit. Jeder stiehlt eine bleibende Karte.',
      ),
      // With more players they always join.
      only: (players) => players <= 2,
      when: t(
        'always with three and in teams, never in a cup',
        'zu dritt und in Teams immer, im Pokal nie',
      ),
      fixed: (players, { cup }) => players === 3 || (cup ?? 'none') === 'none',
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
        ['standard', t('Normal', 'Normal'), t('10 fewer cards.', '10 Karten weniger.')],
        ['long', t('Long', 'Lang'), t('The whole deck.', 'Das ganze Deck.')],
      ],
      // The expansion sets its own number of cards.
      only: (players, { heroes, banners }) => players <= 2 && !heroes && !banners,
      when: t('with two, without heroes and bannermen', 'zu zweit, ohne Helden und Bannerträger'),
      fixed: (players, { cup }) =>
        players <= 2 ? null : players === 3 || (cup ?? 'none') === 'none' ? 'long' : 'standard',
    },
    {
      key: 'heroes',
      label: t('Heroes', 'Helden'),
      note: t('One open hero for each side.', 'Ein offener Held für jede Seite.'),
      only: (players) => players <= 2,
      when: t('only with two', 'nur zu zweit'),
      fixed: () => false,
    },
    {
      key: 'banners',
      label: t('Bannermen', 'Bannerträger'),
      note: t('Two of your ranks get stronger.', 'Zwei deiner Kartenwerte werden stärker.'),
      only: (players) => players <= 2,
      when: t('only with two', 'nur zu zweit'),
      fixed: () => false,
    },
    {
      key: 'forts',
      label: t('Forts', 'Festungen'),
      note: t('Help for lanes that are overrun.', 'Hilfe für überrannte Bahnen.'),
      only: (players) => players <= 2,
      when: t('only with two', 'nur zu zweit'),
      fixed: () => false,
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
      label: t('Against whom?', 'Gegen wen?'),
      values: [
        [
          'hero',
          t('The computer', 'Der Computer'),
          t('Plays like you and thinks for itself.', 'Spielt wie du und überlegt selbst.'),
        ],
        [
          'nemesis',
          t('The Nemesis', 'Die Nemesis'),
          t('An automaton with fixed rules.', 'Ein Automat mit festen Regeln.'),
        ],
      ],
      alone: true,
      main: true,
      equal: true,
    },
    {
      key: 'start',
      label: t('Strength of the Nemesis', 'Stärke der Nemesis'),
      values: [
        [0, t('Normal', 'Normal'), t('Without a level.', 'Ohne Stufe.')],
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
      when: t('always big with three or more', 'ab drei Personen immer groß'),
      fixed: () => 'big',
      main: true,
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
/** Why a game has no variant to choose now. */
const CLOSED = spoken((): Partial<Record<TableGame, string>> => ({
  gin: t('Teams have fixed rules.', 'Im Team sind die Regeln fest.'),
  cuttle: t('None with three. Jokers always join.', 'Zu dritt keine. Joker sind immer dabei.'),
  duel52: t('None with three.', 'Zu dritt gibt es keine.'),
  duels: t('Only against the Nemesis.', 'Nur gegen die Nemesis.'),
}))
const PLAINS: Partial<Record<TableGame, Options>> = {
  gin: { ...PLAIN_GIN },
  cuttle: { ...PLAIN_CUTTLE },
  crown: { ...PLAIN_CROWN },
  duel52: { ...PLAIN_TABLE },
  duels: { ...PLAIN_DUEL },
  collapsi: { ...SIMPLE },
}

/** The same word in both languages. */
const STANDARD = 'Standard'

const When = ({ children }: { children: string }) => (
  <span className="font-medium">({children})</span>
)

/** A few values side by side. One of them is chosen. */
export function Choice<Value extends string | number>({
  label,
  value: chosen,
  values,
  standard,
  when,
  allows,
  picture,
  onChoose,
}: {
  label: string
  value: unknown
  values: [value: Value, name: string, note: string][]
  /** The value of the standard game, when there is one to come back to. */
  standard?: unknown
  /** When there is something to choose. */
  when?: string | undefined
  /** Values that cannot be chosen now stay in sight, so nothing moves. */
  allows?: (value: Value) => boolean
  /** Shows what a value means, above its name. */
  picture?: (value: Value) => ReactNode
  onChoose: (value: Value) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-base font-bold">
        {label} {when && <When>{when}</When>}
      </legend>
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
            disabled={allows?.(value) === false}
            onClick={() => onChoose(value)}
          >
            <span>
              {picture?.(value)}
              {name}
              {value === standard && (
                <span className="mx-auto my-1 block w-fit rounded-sm px-1.5 text-sm leading-snug font-bold outline-1 outline-current">
                  {STANDARD}
                </span>
              )}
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
  when,
  onChoose,
}: {
  /** Null while no computer plays. */
  level: Level | null
  when?: string | undefined
  onChoose: (level: Level) => void
}) {
  return (
    <Choice
      label={t('Computer strength', 'Spielstärke')}
      value={level}
      values={[
        ['beginner', t('Beginner', 'Anfänger'), t('Misses a lot.', 'Übersieht viel.')],
        ['easy', t('Easy', 'Leicht'), t('Makes mistakes.', 'Macht Fehler.')],
        ['strong', t('Strong', 'Stark'), t('Thinks ahead.', 'Denkt voraus.')],
      ]}
      when={when}
      allows={() => level !== null}
      onChoose={onChoose}
    />
  )
}

/** Which game the table plays, and how. Anyone at the table may change it. */
export function TableSetup({
  game,
  games = TABLE_GAMES,
  options,
  players,
  alone = false,
  disabled = false,
  onChange,
}: {
  game: TableGame
  /** What this kind of table can play. A single game leaves nothing to choose. */
  games?: readonly TableGame[]
  options: Options
  players: number
  /** Only the computer sits at the other seats. */
  alone?: boolean
  /** Nothing reaches the table now. The list of games may be open already. */
  disabled?: boolean
  onChange: (game: TableGame, options: Options) => void
}) {
  const settings = CHOICES()[game] ?? []
  const choices = settings.filter(({ alone: hidden }) => alone || !hidden)
  const closed = useLock('duels')
  /** Alone, the page of the game asks for the password itself. */
  const needsPassword = (id: TableGame) => !alone && closed && isLocked(id)
  const plain = PLAINS[game] ?? {}
  const open = ({ only }: Setting) => only?.(players, options) ?? true
  /** What the game is played with: the choice, or what the rules set. */
  const valueOf = (setting: Setting) =>
    open(setting) ? (options[setting.key] ?? plain[setting.key]) : setting.fixed?.(players, options)
  const set = (key: string, value: unknown) => onChange(game, { ...options, [key]: value })
  const field = (setting: Setting) => {
    const { key, label, values, note, when, equal } = setting
    return values ? (
      <Choice
        key={key}
        label={label}
        value={valueOf(setting)}
        values={values}
        standard={equal ? undefined : plain[key]}
        when={when}
        allows={() => open(setting)}
        onChoose={(value) => set(key, value)}
      />
    ) : (
      <Switch
        key={key}
        name={key}
        label={label}
        note={note}
        when={when}
        on={valueOf(setting) === true}
        disabled={!open(setting)}
        onSwitch={(on) => set(key, on)}
      />
    )
  }
  const variants = choices.filter(({ main }) => !main)
  return (
    <div className="grid gap-3 short:gap-2">
      {games.length > 1 && (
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
              {games.map((id) => (
                <li key={id} className="grid">
                  <DrawerClose
                    render={
                      <Button
                        variant={id === game ? 'glow' : 'quiet'}
                        aria-pressed={id === game}
                        disabled={disabled || needsPassword(id)}
                        onClick={() => id !== game && onChange(id, PLAINS[id] ?? {})}
                      >
                        <span>
                          {GAME_INFO[id].name}
                          <span className="block text-base font-medium">
                            {needsPassword(id)
                              ? t(
                                  'With a password, from the start page',
                                  'Mit Passwort, über die Startseite',
                                )
                              : friendsFor(id)}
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
      )}
      {choices.filter(({ main }) => main).map(field)}
      {variants.length > 0 && (
        <Rules
          changes={variants.flatMap((setting) => {
            const { key, label, values } = setting
            const value = valueOf(setting)
            if (!open(setting) || value === plain[key]) return []
            return [values ? `${label}: ${values.find(([v]) => v === value)?.[1]}` : label]
          })}
          closed={variants.some(open) ? null : (CLOSED()[game] ?? '')}
          disabled={disabled}
          onReset={() =>
            onChange(game, {
              ...options,
              // Also what cannot be chosen now. Otherwise it would come back with the next change.
              ...Object.fromEntries(
                settings.flatMap(({ key, main }) => (main ? [] : [[key, plain[key]]])),
              ),
            })
          }
        >
          {variants.map(field)}
        </Rules>
      )}
    </div>
  )
}

/**
 * The standard game, or a variant of it. Nobody has to know the variants to begin, so they stay in a
 * drawer of their own.
 */
function Rules({
  changes,
  closed,
  disabled,
  onReset,
  children,
}: {
  /** What differs from the standard game. */
  changes: string[]
  /** Why there is nothing to choose now. */
  closed: string | null
  disabled: boolean
  onReset: () => void
  /** All settings of the variants. */
  children: ReactNode
}) {
  const standard = changes.length === 0
  const [first, ...others] = changes
  return (
    <fieldset>
      <legend className="mb-1.5 text-base font-bold">{t('Rules', 'Regeln')}</legend>
      <div className="grid grid-cols-2 gap-2">
        <Button
          size="small"
          variant={standard ? 'glow' : 'quiet'}
          aria-pressed={standard}
          onClick={() => !standard && onReset()}
        >
          <span>
            {t('Standard game', 'Standardspiel')}
            <span className="block text-base leading-tight font-medium text-balance">
              {t('Best to start with.', 'Gut zum Anfangen.')}
            </span>
          </span>
        </Button>
        <Drawer>
          <DrawerTrigger
            render={
              <Button size="small" variant={standard ? 'quiet' : 'glow'} disabled={closed !== null}>
                <span>
                  {t('Variants', 'Varianten')}
                  {/* Always two lines, so the table below stays where it is. */}
                  <span className="line-clamp-2 min-h-[2lh] text-base leading-tight font-medium text-balance">
                    {closed ??
                      (standard
                        ? t('For when you know the game.', 'Wenn du das Spiel schon kennst.')
                        : others.length === 0
                          ? first
                          : t(
                              `${first} and ${others.length} more`,
                              `${first} und ${others.length} mehr`,
                            ))}
                  </span>
                </span>
              </Button>
            }
          />
          <DrawerContent
            title={t('Variants', 'Varianten')}
            description={t(
              'You don’t have to choose anything here. Without changes you play the standard game.',
              'Hier musst du nichts auswählen. Ohne Änderung spielst du das Standardspiel.',
            )}
            footer={
              <>
                <Button variant="quiet" disabled={standard || disabled} onClick={onReset}>
                  {t('Back to standard', 'Zurück zum Standard')}
                </Button>
                <DrawerClose render={<Button>{t('Done', 'Fertig')}</Button>} />
              </>
            }
          >
            <fieldset disabled={disabled} className="mt-4 grid min-w-0 gap-4">
              {children}
            </fieldset>
          </DrawerContent>
        </Drawer>
      </div>
    </fieldset>
  )
}

/** A rule that is added to the standard game, or not. */
function Switch({
  name,
  label,
  note,
  when,
  on,
  disabled,
  onSwitch,
}: {
  name: string
  label: string
  note: string | undefined
  when: string | undefined
  on: boolean
  disabled: boolean
  onSwitch: (on: boolean) => void
}) {
  return (
    <label
      htmlFor={`option-${name}`}
      className="flex min-h-[44px] cursor-pointer items-center gap-3 text-lg leading-tight hover:text-light has-disabled:cursor-not-allowed has-disabled:text-paper-dim"
    >
      <input
        id={`option-${name}`}
        aria-label={when ? `${label} (${when})` : label}
        aria-describedby={`note-${name}`}
        type="checkbox"
        checked={on}
        disabled={disabled}
        onChange={(event) => onSwitch(event.target.checked)}
        className="size-6 shrink-0"
      />
      <span>
        <strong>{label}</strong> {when && <When>{when}</When>}
        <span id={`note-${name}`} className="block text-base">
          {note}
        </span>
      </span>
    </label>
  )
}
