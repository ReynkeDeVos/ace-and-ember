import { cn } from 'cn'
import { Heart, Shield, Skull, Sparkles, Sword } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace } from '#/components/card-face'
import { HitFlash } from '#/components/change'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, suitName, type Card } from '#/games/cards'
import {
  growStack,
  keepOf,
  royalCard,
  stackValue,
  VITALITY,
  vitalityOf,
  ZONES,
  zoneValue,
  type CrownAction,
  type CrownReport,
  type CrownView,
  type Zone,
} from '#/games/crown'
import { useCoach } from '#/lib/coach'
import { travels } from '#/lib/motion'

import { cardsText, does, namesOf, Waiting, type BoardProps } from './table-parts'

const ZONE = {
  attack: { name: 'Attack', Icon: Sword },
  defense: { name: 'Defence', Icon: Shield },
  spell: { name: 'Spell', Icon: Sparkles },
  corruption: { name: 'Corrupt', Icon: Skull },
}
const sorted = (cards: readonly Card[]) =>
  cards.toSorted((a, b) => (a.suit ?? '').localeCompare(b.suit ?? '') || a.rank - b.rank)

/** What a card would do in a zone, in as few words as fit there. */
function effectOf({ mine }: CrownView, card: Card, zone: Zone): string {
  const { suit, rank } = card
  if (zone === 'corruption')
    return mine.corrupt
      ? 'Closed this round'
      : `Waits, ${mine.corruption.length + 1} of ${vitalityOf(mine)}`
  if (zone === 'spell') {
    if (mine.placed.spell.some((other) => other.suit === suit)) return 'Cancels its twin'
    return {
      clubs: 'Defence joins attack',
      spades: 'Attack joins defence',
      hearts: 'Draws corruption',
      diamonds: 'Breaks equipment',
    }[suit ?? 'clubs']
  }
  const stack = zone === 'attack' ? mine.weapons : mine.armor
  const fits = zone === 'attack' ? 'clubs' : 'spades'
  const twice = growStackSafe(stack, mine.placed[zone], fits).some((other) => other.rank === rank)
    ? 2
    : 1
  if (suit === 'hearts') return `+${rank * twice} this round`
  if (suit === 'diamonds')
    return zone === 'attack' ? `${twice} more damage if you hit` : `Draw ${twice} if you are hit`
  if (suit !== fits) return 'No use here'
  const waiting = mine.placed[zone].filter((other) => other.suit === fits)
  return `Stack counts ${stackValue(growStack(stack, [...waiting, card]))}`
}

export function CrownBoard({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
}: BoardProps<CrownView, CrownAction>) {
  const [chosenId, setChosenId] = useState<string | null>(null)
  /** The round whose report was put away. */
  const [read, setRead] = useState(view.report ? view.round : 1)
  const coach = useCoach()
  // The coach has a button of its own, so its next question puts the report away.
  if (coach && !coach.next && view.report && read !== view.round) setRead(view.round)
  const nameOf = namesOf(seats, view.me)
  const { mine, theirs } = view
  const foe = view.me === 0 ? 1 : 0
  const chosen = mine.hand.find((card) => card.id === chosenId) ?? null
  const active = moves.length > 0 && !result
  const showsReport = !!view.report && (read !== view.round || !!result)

  return (
    <>
      <Royal
        side={theirs}
        name={nameOf(foe)}
        online={seats[foe]?.online ?? true}
        foe
        active={!result && view.turn === foe}
        jester={view.jester === foe}
        cards={theirs.handCount}
        corruption={theirs.corruption}
      />
      <div
        aria-label={`${nameOf(foe)} placed`}
        className="grid shrink-0 grid-cols-4 gap-2 px-3 py-2"
      >
        {ZONES.map((zone) => (
          <Backs
            key={zone}
            count={zone === 'corruption' ? theirs.corruption : theirs.placed[zone]}
            zone={zone}
            id={`foe-${zone}`}
          />
        ))}
      </div>

      {showsReport && view.report ? (
        <Report view={view} nameOf={nameOf} />
      ) : (
        <div className="grid min-h-0 flex-4 grid-cols-4 gap-2 px-3 pb-2">
          {ZONES.map((zone) => {
            const { name, Icon } = ZONE[zone]
            const open =
              active && !!chosen && moves.some((m) => m.zone === zone && m.cardId === chosen.id)
            const stack = zone === 'attack' ? mine.weapons : zone === 'defense' ? mine.armor : []
            const cards = zone === 'corruption' ? mine.corruption : mine.placed[zone]
            return (
              <button
                key={zone}
                type="button"
                data-spot={zone}
                disabled={!open}
                onClick={() => {
                  if (chosen) onAction({ type: 'place', cardId: chosen.id, zone })
                  setChosenId(null)
                }}
                className={cn(
                  'flex min-h-0 min-w-0 flex-col items-center gap-1 rounded-card bg-black/30 p-1.5 text-center',
                  open && 'bg-mid outline-3 outline-light',
                )}
              >
                <span className="flex items-center gap-1 text-sm font-extrabold">
                  <Icon className="size-4 shrink-0" aria-hidden="true" /> {name}
                </span>
                <span className="flex min-h-0 w-full flex-1 flex-col items-center justify-end">
                  {chosen && active ? (
                    <span className="my-auto text-base leading-tight font-bold text-balance text-light">
                      {effectOf(view, chosen, zone)}
                    </span>
                  ) : (
                    <Stack cards={[...stack, ...cards]} fresh={stack.length} />
                  )}
                </span>
                <span className={cn('text-sm leading-tight', chosen && active && 'short:hidden')}>
                  {zone === 'attack'
                    ? `Counts ${zoneValue(growStackSafe(mine.weapons, mine.placed.attack, 'clubs'), mine.placed.attack)}`
                    : zone === 'defense'
                      ? `Counts ${zoneValue(growStackSafe(mine.armor, mine.placed.defense, 'spades'), mine.placed.defense)}`
                      : zone === 'corruption'
                        ? `${mine.corruption.length} of ${vitalityOf(mine)}`
                        : `${mine.placed.spell.length} cast`}
                </span>
              </button>
            )
          })}
        </div>
      )}
      <Royal
        side={mine}
        name="You"
        online
        active={!result && view.turn === view.me}
        jester={view.jester === view.me}
        cards={mine.hand.length}
        corruption={mine.corruption.length}
      />
      {/* The new cards are dealt once the report was read. */}
      {!showsReport && (
        <div
          style={{
            gridTemplateColumns: `repeat(${Math.max(5, mine.hand.length)}, minmax(0, 1fr))`,
          }}
          className="grid min-h-0 flex-3 gap-1.5 px-3 pt-3 pb-3"
        >
          {sorted(mine.hand).map((card) => (
            <CardButton
              key={card.id}
              card={card}
              game="crown"
              chosen={card === chosen}
              disabled={!active}
              onClick={() => setChosenId(card === chosen ? null : card.id)}
            />
          ))}
        </div>
      )}

      {result ??
        (showsReport ? (
          <ActionPanel hint={notice ?? verdict(view, nameOf)}>
            <Button onClick={() => setRead(view.round)}>Go on</Button>
          </ActionPanel>
        ) : active ? (
          <ActionPanel
            hint={
              notice ??
              (chosen
                ? `Where does the ${cardName(chosen)} go?`
                : `Place a card. ${keepOf(mine) === 1 ? 'The last one is' : 'The last two are'} thrown away.`)
            }
          >
            <Button disabled>{chosen ? 'Tap one of the four places' : 'Choose a card'}</Button>
          </ActionPanel>
        ) : (
          <Waiting hint={notice ?? 'Both of you place in secret.'} who={nameOf(view.turn)} />
        ))}
    </>
  )
}

/** The stack as it will be once the placed cards of its suit join it. */
function growStackSafe(stack: readonly Card[], placed: readonly Card[], suit: Card['suit']) {
  const added = placed.filter((card) => card.suit === suit)
  return added.length === 0 ? [...stack] : growStack(stack, added)
}

function Royal({
  side,
  name,
  online,
  foe = false,
  active,
  jester,
  cards,
  corruption,
}: {
  side: Pick<CrownView['theirs'], 'suit' | 'royal' | 'damage' | 'weapons' | 'armor' | 'corrupt'>
  name: string
  online: boolean
  foe?: boolean
  active: boolean
  jester: boolean
  cards: number
  corruption: number
}) {
  const card = royalCard(side)
  const health = VITALITY[side.royal] ?? 3
  return (
    <section aria-label={name} className="flex h-26 shrink-0 gap-3 px-3 short:h-20">
      {side.damage > 0 && !foe && <HitFlash key={`${side.royal} ${side.damage}`} />}
      <span className="aspect-[5/7] h-full" style={travels(card.id, 'royal')}>
        <span key={side.damage} className={cn('block h-full', side.damage > 0 && 'animate-recoil')}>
          {/* Dark paper means the other side, as in Regicide. */}
          <CardFace card={card} game={foe ? 'regicide' : 'crown'} className="shadow-lift" />
        </span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 text-base leading-tight">
        <p
          className={cn(
            'flex justify-between gap-2 rounded-sm px-2 py-0.5',
            active ? 'bg-paper text-ink' : 'bg-panel',
          )}
        >
          <strong className="truncate">{name}</strong>
          <span className="shrink-0">
            {online ? `${cardsText(cards)}${jester ? ', Jester' : ''}` : 'Offline'}
          </span>
        </p>
        <p aria-label={`${health - side.damage} of ${health} health`} className="flex gap-1">
          {Array.from({ length: health }, (_, i) => (
            <Heart
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              aria-hidden="true"
              className={cn(
                'size-6',
                i < health - side.damage ? 'fill-glow-hearts text-glow-hearts' : 'text-paper/40',
              )}
            />
          ))}
          <span className="ml-auto text-sm">
            {side.corrupt ? 'Corrupt!' : `Corruption ${corruption} of ${health}`}
          </span>
        </p>
        <div className="flex gap-4">
          <Gear Icon={Sword} stack={side.weapons} what="weapons" />
          <Gear Icon={Shield} stack={side.armor} what="armour" />
        </div>
      </div>
    </section>
  )
}

function Gear({ Icon, stack, what }: { Icon: typeof Sword; stack: readonly Card[]; what: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <Icon className="size-5 text-light" aria-label={what} />
      <strong className="text-lg lining-nums">{stackValue(stack)}</strong>
      <span className="text-sm text-paper-dim">
        {stack.length === 0 ? `No ${what}` : stack.map((card) => card.rank).join(', ')}
      </span>
    </span>
  )
}

/** Cards that lie face down until the round ends. */
function Backs({ count, zone, id }: { count: number; zone: Zone; id: string }) {
  const { name, Icon } = ZONE[zone]
  return (
    <div className="flex h-12 items-center justify-center gap-1 rounded-card bg-black/30 px-1 short:h-9">
      <Icon className="size-4 shrink-0 text-paper-dim" aria-label={name} />
      <span className="flex h-9 short:h-7">
        {Array.from({ length: count }, (_, i) => (
          <span
            // Closed cards have no name, only a number.
            // oxlint-disable-next-line react/no-array-index-key
            key={i}
            style={travels(`${id}-${i}`)}
            className={cn('aspect-[5/7] h-full', i > 0 && '-ml-4')}
          >
            <CardBack game="crown" />
          </span>
        ))}
      </span>
    </div>
  )
}

function Stack({ cards, fresh }: { cards: (Card | null)[]; fresh: number }) {
  return (
    <span className="relative flex h-full w-full flex-col items-center justify-end">
      {cards.map((card, i) => (
        <span
          key={card?.id ?? `secret-${i}`}
          style={card ? travels(card.id) : undefined}
          className={cn(
            'aspect-[5/7] min-h-0 w-[72%] max-w-16 shrink',
            i > 0 && '-mt-[70%]',
            i >= fresh && 'translate-x-1.5',
          )}
        >
          {card ? <CardFace card={card} game="crown" /> : <CardBack game="crown" />}
        </span>
      ))}
    </span>
  )
}

function verdict(view: CrownView, nameOf: (seat: number) => string) {
  const report = view.report!
  const lines = ([0, 1] as const).flatMap((side) => {
    const { lost, fallen } = report[side]
    const royal = ['Jack', 'Queen', 'King'][fallen ?? 0]
    const name = nameOf(side)
    if (fallen !== null) return [`${name === 'You' ? 'Your' : `${name}’s`} ${royal} falls.`]
    return lost > 0 ? [`${does(name, 'lose')} ${lost} health.`] : []
  })
  return lines.length === 0 ? 'Nobody got through.' : lines.join(' ')
}

/** Both attacks of the last round side by side, each against the defence it met. */
function Report({ view, nameOf }: { view: CrownView; nameOf: (seat: number) => string }) {
  const report = view.report!
  const foe = view.me === 0 ? 1 : 0
  return (
    <div className="flex min-h-0 flex-4 flex-col justify-evenly gap-2 overflow-y-auto px-3 pb-2">
      <Clash
        title={`${nameOf(foe)} against you`}
        attacker={report[foe]}
        defender={report[view.me]}
        bad
      />
      <Clash
        title={`You against ${nameOf(foe)}`}
        attacker={report[view.me]}
        defender={report[foe]}
      />
    </div>
  )
}

function Clash({
  title,
  attacker,
  defender,
  bad = false,
}: {
  title: string
  attacker: CrownReport
  defender: CrownReport
  bad?: boolean
}) {
  const hit = attacker.strength > defender.block
  const notes: ReactNode[] = [
    ...attacker.placed.spell.map((card) => (
      <SpellNote key={card.id} card={card} from={attacker} against={defender} />
    )),
    ...(defender.drew > 0 ? [`The defender draws ${defender.drew}.`] : []),
    ...(attacker.turnedCorrupt ? ['Corruption breaks out.'] : []),
  ]
  return (
    <section className="rounded-card bg-panel p-3">
      <h3 className="flex items-baseline justify-between text-2xl">
        {title}
        <span
          className={cn(
            'text-xl',
            hit ? (bad ? 'text-glow-hearts' : 'text-light') : 'text-paper-dim',
          )}
        >
          {hit ? `−${defender.lost} health` : 'Blocked'}
        </span>
      </h3>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Force
          Icon={Sword}
          value={attacker.strength}
          cards={[...attacker.weapons, ...attacker.placed.attack.filter((c) => c.suit !== 'clubs')]}
        />
        <span className="text-base">against</span>
        <Force
          Icon={Shield}
          value={defender.block}
          cards={[...defender.armor, ...defender.placed.defense.filter((c) => c.suit !== 'spades')]}
        />
      </div>
      {notes.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-base leading-tight">
          {notes.map((note, i) => (
            // oxlint-disable-next-line react/no-array-index-key
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Force({ Icon, value, cards }: { Icon: typeof Sword; value: number; cards: Card[] }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Icon className="size-5 shrink-0 text-light" aria-hidden="true" />
      <strong className="font-display text-3xl leading-none font-normal lining-nums">
        {value}
      </strong>
      <span className="flex min-w-0">
        {cards.map((card, i) => (
          <span
            key={card.id}
            role="img"
            aria-label={cardName(card)}
            className={cn('h-14 w-10 min-w-3 shrink', i > 0 && '-ml-4')}
          >
            <span className="block h-14 w-10 animate-turn">
              <CardFace card={card} game="crown" />
            </span>
          </span>
        ))}
      </span>
    </div>
  )
}

function SpellNote({
  card,
  from,
  against,
}: {
  card: Card
  from: CrownReport
  against: CrownReport
}) {
  const { suit } = card
  const alone = from.placed.spell.filter((other) => other.suit === suit).length === 1
  const text = !alone
    ? 'cancelled by its twin'
    : suit === 'hearts'
      ? `${from.siphoned} into corruption`
      : suit === 'diamonds'
        ? against.shattered.length === 0
          ? 'nothing to break'
          : `breaks ${against.shattered.map((c) => c.rank).join(' and ')}`
        : from.placed.spell.some((c) => c.suit === (suit === 'clubs' ? 'spades' : 'clubs'))
          ? 'pulls against the other black spell'
          : suit === 'clubs'
            ? 'everything into the attack'
            : 'everything into the defence'
  return (
    <>
      Spell, {suitName(suit ?? 'clubs')} {card.rank}: {text}.
    </>
  )
}
