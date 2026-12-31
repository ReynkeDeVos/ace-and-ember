import { cn } from 'cn'
import {
  Hand,
  HeartPulse,
  Layers,
  RotateCw,
  Shield,
  Swords,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'

import { SUIT_GLOW, SuitShape } from '#/components/suit-shape'
import { suitName } from '#/games/cards'
import { abilityOf, effectAt, mostAt, totalOf, wardOf, type DuelsFighter } from '#/games/duels'
import {
  HEROES,
  NEMESIS_LEVELS,
  NEMESIS_SUITS,
  type Effect,
  type Gift,
  type HeroId,
  type Need,
  type Ward,
} from '#/games/duels-heroes'

export const NEED: Record<Need, { short: string; long: string }> = {
  suit: { short: 'Suit', long: 'cards of one suit' },
  rank: { short: 'Number', long: 'cards of one number' },
  run: { short: 'In a row', long: 'cards in a row' },
  house: { short: 'Full house', long: 'three of one number and two of another' },
}
const EFFECTS: { key: keyof Effect; Icon: LucideIcon; label: string }[] = [
  { key: 'spoil', Icon: Hand, label: 'the other one loses cards' },
  { key: 'heal', Icon: HeartPulse, label: 'heals' },
  { key: 'draw', Icon: Layers, label: 'draws' },
  { key: 'again', Icon: RotateCw, label: 'more actions' },
  { key: 'damage', Icon: Swords, label: 'damage' },
]

/** What an ability does, as signs and numbers. */
export function Effects({ effect, className }: { effect: Effect; className?: string }) {
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-1.5 lining-nums', className)}>
      {EFFECTS.map(({ key, Icon, label }) =>
        effect[key] ? (
          <span key={key} className="inline-flex items-center gap-0.5 font-extrabold">
            <Icon className="size-[1em]" aria-label={label} />
            {effect[key]}
          </span>
        ) : null,
      )}
    </span>
  )
}
/** The same in words. */
export const effectText = ({ spoil, heal, draw, again, damage }: Effect) =>
  [
    spoil && `they lose ${spoil} ${spoil === 1 ? 'card' : 'cards'}`,
    heal && `heal ${heal}`,
    draw && `draw ${draw}`,
    again && 'one more action',
    damage && `${damage} damage`,
  ]
    .filter(Boolean)
    .join(', ')

export const wardText = ({ by, each }: Ward) =>
  `${
    {
      alike: 'Cards of one suit',
      pair: 'Two or more cards of one number',
      run: 'Two or more cards in a row',
      high: 'Cards from 10 to King',
      any: 'Any cards',
      clubs: 'Clubs',
      diamonds: 'Diamonds',
      hearts: 'Hearts',
      spades: 'Spades',
    }[by]
  } stop ${each} damage each.`

export function giftText(gift: Gift, abilityName: (slot: number) => string) {
  switch (gift.type) {
    case 'guard':
      return `Defending stops ${gift.n} more.`
    case 'power':
      return `${abilityName(gift.slot)} hits ${gift.n} harder.`
    case 'hand':
      return `${gift.n} more ${gift.n === 1 ? 'card' : 'cards'} in hand.`
    case 'mend':
      return `Heals ${gift.n} before every turn.`
    case 'rush':
      return 'Three actions in every turn.'
    case 'trick':
      return 'The first item of every turn is free.'
  }
}

/** A fighter without cards, to show a sheet before anybody has chosen it. */
export const newcomer = (hero: HeroId, nemesis: boolean): SheetFighter => ({
  hero,
  nemesis,
  level: 0,
  slots: [[], [], [], []],
  saved: [],
})
type SheetFighter = Pick<DuelsFighter, 'hero' | 'nemesis' | 'level' | 'slots' | 'saved'>

/** What has been collected for the next level: numbers for a hero, court cards for the Nemesis. */
export function savingsOf({ hero, nemesis, level, saved }: SheetFighter) {
  const goal = nemesis ? NEMESIS_LEVELS[level] : hero && HEROES[hero].levels[level]?.sum
  return goal ? { has: nemesis ? saved.length : totalOf(saved), goal } : null
}

/** Everything a hero can do, in words. */
export function HeroSheet({ fighter }: { fighter: SheetFighter }) {
  const { hero, nemesis, level } = fighter
  if (!hero) return null
  const sheet = HEROES[hero]
  const ward = wardOf(fighter)
  const levels = nemesis
    ? sheet.nemesis.gifts.map((gift, i) => ({ gift, cost: `${NEMESIS_LEVELS[i]} court cards` }))
    : sheet.levels.map(({ gift, sum }) => ({ gift, cost: `Cards for ${sum}` }))
  const savings = savingsOf(fighter)
  const nameAt = (slot: number) => abilityOf(fighter, slot).name
  return (
    <div className="mt-3 grid gap-4 text-lg leading-snug">
      <p>{nemesis ? 'Plays by itself, with an ability for every suit.' : sheet.line}</p>
      <ul className="grid gap-2">
        {[0, 1, 2, 3].map((slot) => {
          const { name, need, steps, while: lasting } = abilityOf(fighter, slot)
          const suit = NEMESIS_SUITS[slot]!
          return (
            <li key={slot} className="rounded-md bg-black/25 px-3 py-2">
              <h3 className="flex items-center gap-2 text-xl">
                {name}
                {nemesis && <SuitShape suit={suit} className={cn('w-5', SUIT_GLOW[suit])} />}
              </h3>
              <p className="text-base">
                {nemesis ? `Number of ${suitName(suit)}` : `Needs ${NEED[need].long}`}
              </p>
              <ul>
                {steps.map(({ at }) => (
                  <Line key={at} mark={nemesis && at === mostAt(fighter, slot) ? `${at}+` : at}>
                    {effectText(effectAt(fighter, slot, at) ?? {})}
                  </Line>
                ))}
              </ul>
              {lasting && (
                <p className="text-base text-light">
                  {lasting.shield
                    ? `While cards lie here, every hit is ${lasting.shield} weaker.`
                    : `While cards lie here, your other abilities hit ${lasting.fury} harder.`}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      {ward && (
        <p className="flex gap-2">
          <Shield className="mt-0.5 size-5 shrink-0 text-light" aria-label="Defence" />
          {wardText(ward)}
        </p>
      )}
      <div>
        <h3 className="flex items-center gap-2 text-xl">
          <TrendingUp className="size-5 text-light" aria-hidden="true" /> Levels
        </h3>
        <ul>
          {levels.map(({ gift, cost }, i) => (
            <Line key={cost + String(i)} mark={i + 1} lit={i < level}>
              {cost}: {giftText(gift, nameAt)}
              {i === level && savings && savings.has > 0 && (
                <span className="text-light"> {savings.has} are there.</span>
              )}
            </Line>
          ))}
        </ul>
      </div>
    </div>
  )
}
function Line({
  mark,
  lit,
  children,
}: {
  mark: number | string
  lit?: boolean
  children: ReactNode
}) {
  return (
    <li className="mt-1 flex items-start gap-2.5">
      <span
        className={cn(
          'grid h-6 w-6 shrink-0 place-content-center rounded-sm text-base font-extrabold lining-nums',
          lit ? 'bg-light text-ink' : 'bg-panel outline-1 outline-paper/40',
        )}
      >
        {mark}
      </span>
      <span>{children}</span>
    </li>
  )
}

export const ITEM: Record<'bomb' | 'cloak' | 'potion' | 'crystal', string> = {
  bomb: 'Bomb',
  cloak: 'Cloak',
  potion: 'Potion',
  crystal: 'Crystal',
}
