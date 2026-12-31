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
import { spoken, t } from '#/lib/language'

import { cardsText } from './table-parts'

export const NEED = spoken((): Record<Need, { short: string; long: string }> => ({
  suit: { short: t('Suit', 'Farbe'), long: t('cards of one suit', 'Karten einer Farbe') },
  rank: { short: t('Number', 'Zahl'), long: t('cards of one number', 'Karten einer Zahl') },
  run: { short: t('In a row', 'Folge'), long: t('cards in a row', 'Karten in Folge') },
  house: {
    short: t('Full house', 'Full House'),
    long: t('three of one number and two of another', 'drei einer Zahl und zwei einer anderen'),
  },
}))
const EFFECTS = spoken((): { key: keyof Effect; Icon: LucideIcon; label: string }[] => [
  { key: 'spoil', Icon: Hand, label: t('the other one loses cards', 'der Gegner verliert Karten') },
  { key: 'heal', Icon: HeartPulse, label: t('heals', 'heilt') },
  { key: 'draw', Icon: Layers, label: t('draws', 'zieht') },
  { key: 'again', Icon: RotateCw, label: t('more actions', 'mehr Aktionen') },
  { key: 'damage', Icon: Swords, label: t('damage', 'Schaden') },
])

/** What an ability does, as signs and numbers. */
export function Effects({ effect, className }: { effect: Effect; className?: string }) {
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-1.5 lining-nums', className)}>
      {EFFECTS().map(({ key, Icon, label }) =>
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
    spoil &&
      t(
        `they lose ${spoil} ${spoil === 1 ? 'card' : 'cards'}`,
        `Gegner verliert ${cardsText(spoil)}`,
      ),
    heal && t(`heal ${heal}`, `${heal} heilen`),
    draw && t(`draw ${draw}`, `${draw} ziehen`),
    again && t('one more action', 'eine Aktion mehr'),
    damage && t(`${damage} damage`, `${damage} Schaden`),
  ]
    .filter(Boolean)
    .join(', ')

export function wardText({ by, each }: Ward) {
  const cards = {
    alike: t('Cards of one suit', 'Karten einer Farbe'),
    pair: t('Two or more cards of one number', 'Zwei oder mehr Karten einer Zahl'),
    run: t('Two or more cards in a row', 'Zwei oder mehr Karten in Folge'),
    high: t('Cards from 10 to King', 'Karten von 10 bis König'),
    any: t('Any cards', 'Beliebige Karten'),
    clubs: suitName('clubs'),
    diamonds: suitName('diamonds'),
    hearts: suitName('hearts'),
    spades: suitName('spades'),
  }[by]
  return t(`${cards} stop ${each} damage each.`, `${cards}: Jede Karte stoppt ${each} Schaden.`)
}

function giftText(gift: Gift, abilityName: (slot: number) => string) {
  switch (gift.type) {
    case 'guard':
      return t(`Defending stops ${gift.n} more.`, `Abwehren stoppt ${gift.n} mehr.`)
    case 'power':
      return t(
        `${abilityName(gift.slot)} hits ${gift.n} harder.`,
        `${abilityName(gift.slot)} trifft um ${gift.n} härter.`,
      )
    case 'hand':
      return t(
        `${gift.n} more ${gift.n === 1 ? 'card' : 'cards'} in hand.`,
        `${gift.n} ${gift.n === 1 ? 'Karte' : 'Karten'} mehr auf der Hand.`,
      )
    case 'mend':
      return t(`Heals ${gift.n} before every turn.`, `Heilt ${gift.n} vor jedem Zug.`)
    case 'rush':
      return t('Three actions in every turn.', 'Drei Aktionen in jedem Zug.')
    case 'trick':
      return t('The first item of every turn is free.', 'Der erste Gegenstand jedes Zugs ist frei.')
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
  const goal = nemesis ? NEMESIS_LEVELS[level] : hero && HEROES()[hero].levels[level]?.sum
  return goal ? { has: nemesis ? saved.length : totalOf(saved), goal } : null
}

/** Everything a hero can do, in words. */
export function HeroSheet({ fighter }: { fighter: SheetFighter }) {
  const { hero, nemesis, level } = fighter
  if (!hero) return null
  const sheet = HEROES()[hero]
  const ward = wardOf(fighter)
  const levels = nemesis
    ? sheet.nemesis.gifts.map((gift, i) => ({
        gift,
        cost: t(`${NEMESIS_LEVELS[i]} court cards`, `${NEMESIS_LEVELS[i]} Bildkarten`),
      }))
    : sheet.levels.map(({ gift, sum }) => ({
        gift,
        cost: t(`Cards for ${sum}`, `Karten für ${sum}`),
      }))
  const savings = savingsOf(fighter)
  const nameAt = (slot: number) => abilityOf(fighter, slot).name
  return (
    <div className="mt-3 grid gap-4 text-lg leading-snug">
      <p>
        {nemesis
          ? t(
              'Plays by itself, with an ability for every suit.',
              'Spielt von selbst, mit einer Fähigkeit für jede Farbe.',
            )
          : sheet.line}
      </p>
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
                {nemesis
                  ? t(`Number of ${suitName(suit)}`, `Anzahl ${suitName(suit)}`)
                  : t(`Needs ${NEED()[need].long}`, `Braucht ${NEED()[need].long}`)}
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
                    ? t(
                        `While cards lie here, every hit is ${lasting.shield} weaker.`,
                        `Solange hier Karten liegen, ist jeder Treffer um ${lasting.shield} schwächer.`,
                      )
                    : t(
                        `While cards lie here, your other abilities hit ${lasting.fury} harder.`,
                        `Solange hier Karten liegen, treffen deine anderen Fähigkeiten um ${lasting.fury} härter.`,
                      )}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      {ward && (
        <p className="flex gap-2">
          <Shield
            className="mt-0.5 size-5 shrink-0 text-light"
            aria-label={t('Defence', 'Abwehr')}
          />
          {wardText(ward)}
        </p>
      )}
      <div>
        <h3 className="flex items-center gap-2 text-xl">
          {t(
            <>
              <TrendingUp className="size-5 text-light" aria-hidden="true" /> Levels
            </>,
            <>
              <TrendingUp className="size-5 text-light" aria-hidden="true" /> Stufen
            </>,
          )}
        </h3>
        <ul>
          {levels.map(({ gift, cost }, i) => (
            <Line key={cost + String(i)} mark={i + 1} lit={i < level}>
              {cost}: {giftText(gift, nameAt)}
              {i === level && savings && savings.has > 0 && (
                <span className="text-light">
                  {' '}
                  {t(<>So far: {savings.has}.</>, <>Bisher: {savings.has}.</>)}
                </span>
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

export const ITEM = spoken((): Record<'bomb' | 'cloak' | 'potion' | 'crystal', string> => ({
  bomb: t('Bomb', 'Bombe'),
  cloak: t('Cloak', 'Umhang'),
  potion: t('Potion', 'Trank'),
  crystal: t('Crystal', 'Kristall'),
}))
