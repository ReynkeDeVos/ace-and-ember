import { cn } from 'cn'
import { Heart, Shield, Skull, Sparkles, Sword } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace, TurnedCard } from '#/components/card-face'
import { HitFlash, SeatGlow } from '#/components/change'
import { Pile } from '#/components/deck'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, suitName, type Card } from '#/games/cards'
import {
  asideCards,
  crownViewSchema,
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
  stepsSince,
} from '#/games/crown'
import { isCalm } from '#/lib/beat'
import { useCoach } from '#/lib/coach'
import { spoken, t } from '#/lib/language'
import { changeWaits, travels, withCardMotion } from '#/lib/motion'
import { useReplayed } from '#/lib/replay'

import { cardsText, does, tut, you, namesOf, Waiting, type BoardProps } from './table-parts'

const ZONE = spoken(() => ({
  attack: { name: t('Attack', 'Angriff'), Icon: Sword },
  defense: { name: t('Defence', 'Abwehr'), Icon: Shield },
  spell: { name: t('Spell', 'Zauber'), Icon: Sparkles },
  corruption: { name: t('Corrupt', 'Verderben'), Icon: Skull },
}))
const sorted = (cards: readonly Card[]) =>
  cards.toSorted((a, b) => (a.suit ?? '').localeCompare(b.suit ?? '') || a.rank - b.rank)

/** What a card would do in a zone, in as few words as fit there. */
function effectOf({ mine }: CrownView, card: Card, zone: Zone): string {
  const { suit, rank } = card
  if (zone === 'corruption')
    return mine.corrupt
      ? t('Closed this round', 'In dieser Runde zu')
      : t(
          `Waits, ${mine.corruption.length + 1} of ${vitalityOf(mine)}`,
          `Wartet, ${mine.corruption.length + 1} von ${vitalityOf(mine)}`,
        )
  if (zone === 'spell') {
    if (mine.placed.spell.some((other) => other.suit === suit))
      return t('Cancels its twin', 'Hebt seinen Zwilling auf')
    const opposite = suit === 'clubs' ? 'spades' : suit === 'spades' ? 'clubs' : null
    if (mine.placed.spell.filter((other) => other.suit === opposite).length === 1)
      return t('Attack and defence drop to 0', 'Angriff und Abwehr fallen auf 0')
    return {
      clubs: t('Defence moves to attack', 'Abwehr geht in den Angriff'),
      spades: t('Attack moves to defence', 'Angriff geht in die Abwehr'),
      hearts: t('Draws corruption', 'Zieht Verderbnis an'),
      diamonds: t('Breaks equipment', 'Zerbricht Ausrüstung'),
    }[suit ?? 'clubs']
  }
  const stack = zone === 'attack' ? mine.weapons : mine.armor
  const fits = zone === 'attack' ? 'clubs' : 'spades'
  const twice = growStackSafe(stack, mine.placed[zone], fits).some((other) => other.rank === rank)
    ? 2
    : 1
  if (suit === 'hearts') return t(`+${rank * twice} this round`, `+${rank * twice} in dieser Runde`)
  if (suit === 'diamonds')
    return zone === 'attack'
      ? t(`On a hit, +${twice} damage`, `Treffer: +${twice} Schaden`)
      : t(`If hit, draw ${twice}`, `Getroffen? Zieh ${twice}`)
  if (suit !== fits) return t('No use here', 'Bringt hier nichts')
  const waiting = mine.placed[zone].filter((other) => other.suit === fits)
  return t(
    `Stack counts ${stackValue(growStack(stack, [...waiting, card]))}`,
    `Stapel zählt ${stackValue(growStack(stack, [...waiting, card]))}`,
  )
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
  // The next round may start with a move by the coach.
  if (coach && (coach.auto || !coach.next) && view.report && read !== view.round)
    setRead(view.round)
  const nameOf = namesOf(seats, view.me)
  const { mine, theirs } = view
  const foe = view.me === 0 ? 1 : 0
  const chosen = mine.hand.find((card) => card.id === chosenId) ?? null
  const asked = view.phase === 'aside' && moves.length > 0 && !result
  const active = moves.length > 0 && !asked && !result
  const breaking = outbreaks(view, nameOf)
  const aside = [...view.stepped.map((step) => asideNews(step, nameOf)), ...breaking].join(' ')
  /** A royal that stands aside can bring so many cards that one row is not enough. */
  const rows = Math.min(3, Math.max(1, Math.ceil(mine.hand.length / 7)))
  // The report of a round stays in the table until the next one. Looking back, it belongs to the
  // moment in which both sides turned over their cards.
  const before = crownViewSchema.safeParse(useReplayed()?.before).data
  const showsReport =
    !!view.report &&
    (result
      ? view.phase === 'over' || (!!before && before.round !== view.round)
      : read !== view.round)
  // The blow that ends the duel starts no new round. Looking back, only its own moment shows it.
  const hitOn = (seat: 0 | 1) =>
    view.report?.[seat].lost && (!result || showsReport)
      ? `${view.round} ${view.phase === 'over'}`
      : null

  return (
    <>
      <Royal
        side={theirs}
        hit={hitOn(foe)}
        seat={foe}
        name={nameOf(foe)}
        online={seats[foe]?.online ?? true}
        foe
        active={!result && view.turn === foe}
        jester={view.jester === foe}
        cards={theirs.handCount}
        holds={showsReport ? 0 : theirs.handCount}
        corruption={theirs.corruption}
      />
      <div
        aria-label={t(`${nameOf(foe)} placed`, `${nameOf(foe)} hat gelegt`)}
        className="grid shrink-0 grid-cols-4 gap-2 px-3 py-2 short:py-1"
      >
        {ZONES.map((zone) => (
          <Backs
            key={zone}
            count={zone === 'corruption' ? theirs.corruption : theirs.placed[zone]}
            zone={zone}
            id={`foe-${zone}`}
            seat={foe}
          />
        ))}
      </div>

      {showsReport && view.report ? (
        <Report view={view} nameOf={nameOf} />
      ) : (
        <div className="grid min-h-0 flex-4 grid-cols-4 gap-2 px-3 pb-2">
          {ZONES.map((zone) => {
            const { name, Icon } = ZONE()[zone]
            const open =
              active &&
              !!chosen &&
              moves.some((m) => m.type === 'place' && m.zone === zone && m.cardId === chosen.id)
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
                  'flex min-h-0 min-w-0 flex-col items-center gap-1 rounded-card bg-black/30 p-1.5 text-center short:gap-0.5 short:p-0.5',
                  open && 'bg-mid outline-3 outline-light',
                )}
              >
                <span className="flex flex-col items-center gap-0.5 text-sm leading-tight font-extrabold">
                  <Icon className="size-4 shrink-0 short:hidden" aria-hidden="true" /> {name}
                </span>
                <span className="relative flex min-h-0 w-full flex-1 flex-col items-center justify-end">
                  {chosen && active && (
                    <span className="absolute inset-0 grid place-items-center text-base leading-tight font-bold text-balance text-light short:text-sm short:leading-[1.15]">
                      {effectOf(view, chosen, zone)}
                    </span>
                  )}
                  {/* The cards stay where they are, so a new one can join them from the hand. */}
                  <span
                    className={cn(
                      'flex size-full flex-col items-center justify-end',
                      chosen && active && 'opacity-0',
                    )}
                  >
                    <Stack cards={[...stack, ...cards]} fresh={stack.length} />
                  </span>
                </span>
                <span className={cn('text-sm leading-tight', chosen && active && 'short:hidden')}>
                  {zone === 'attack'
                    ? t(
                        `Counts ${zoneValue(growStackSafe(mine.weapons, mine.placed.attack, 'clubs'), mine.placed.attack)}`,
                        `Zählt ${zoneValue(growStackSafe(mine.weapons, mine.placed.attack, 'clubs'), mine.placed.attack)}`,
                      )
                    : zone === 'defense'
                      ? t(
                          `Counts ${zoneValue(growStackSafe(mine.armor, mine.placed.defense, 'spades'), mine.placed.defense)}`,
                          `Zählt ${zoneValue(growStackSafe(mine.armor, mine.placed.defense, 'spades'), mine.placed.defense)}`,
                        )
                      : zone === 'corruption'
                        ? t(
                            `${mine.corruption.length} of ${vitalityOf(mine)}`,
                            `${mine.corruption.length} von ${vitalityOf(mine)}`,
                          )
                        : t(
                            `${mine.placed.spell.length} cast`,
                            `${mine.placed.spell.length} gewirkt`,
                          )}
                </span>
              </button>
            )
          })}
        </div>
      )}
      <Royal
        side={mine}
        hit={hitOn(view.me)}
        seat={view.me}
        name={you()}
        online
        active={!result && view.turn === view.me}
        jester={view.jester === view.me}
        cards={mine.hand.length}
        corruption={mine.corruption.length}
      />
      {/* The new cards are dealt once the report was read. */}
      {!showsReport && (
        <div
          style={{ flexGrow: [3, 3, 5, 7][rows] }}
          className="flex min-h-0 shrink basis-0 items-stretch gap-2 px-2 py-3 sm:px-3 short:pb-1.5 wide:grow-3!"
        >
          <div
            style={{
              gridTemplateColumns: `repeat(${Math.max(5, Math.ceil(mine.hand.length / rows))}, minmax(0, 1fr))`,
            }}
            className="grid min-h-0 min-w-0 flex-1 card-row auto-rows-fr gap-1 [--fit:6.5rem] sm:gap-1.5"
          >
            {sorted(mine.hand).map((card) => (
              <CardButton
                key={card.id}
                card={card}
                game="crown"
                chosen={card === chosen}
                disabled={!active}
                onClick={() => setChosenId(card === chosen ? null : card.id)}
                className="card-place"
              />
            ))}
          </div>
          <span className="flex shrink-0 flex-col items-center justify-center text-sm leading-tight">
            <Pile
              game="crown"
              empty={view.deckCount === 0}
              className="mb-1 h-12 w-8.5 short:h-9 short:w-6.5"
            />
            {t(`${view.deckCount} left`, `noch ${view.deckCount}`)}
            <span data-pile="discard" className="text-paper-dim">
              {t(`${view.discardCount} out`, `${view.discardCount} weg`)}
            </span>
          </span>
        </div>
      )}

      {result ??
        (showsReport ? (
          <ActionPanel hint={notice ?? verdict(view, nameOf)}>
            <Button onClick={() => !changeWaits() && withCardMotion(() => setRead(view.round))}>
              {t('Go on', 'Weiter')}
            </Button>
          </ActionPanel>
        ) : asked ? (
          <ActionPanel
            hint={
              notice ??
              t(
                `Your ${ROYAL()[mine.royal]} may stand aside: ${asideCards(mine)} extra cards, but weapons and armour are lost.`,
                `${royalOf(you(), mine.royal)} darf zur Seite treten: ${asideCards(mine)} Karten extra, aber Waffen und Rüstung sind weg.`,
              )
            }
          >
            <Button variant="quiet" onClick={() => onAction({ type: 'aside', go: false })}>
              {t('Stay', 'Bleiben')}
            </Button>
            <Button onClick={() => onAction({ type: 'aside', go: true })}>
              {t('Stand aside', 'Zur Seite')}
            </Button>
          </ActionPanel>
        ) : active ? (
          <ActionPanel
            hint={
              notice ??
              (chosen
                ? t(`Where does the ${cardName(chosen)} go?`, `Wohin mit ${cardName(chosen)}?`)
                : view.stepped[0]?.side === foe
                  ? aside
                  : [
                      ...breaking,
                      keepOf(mine) === 1
                        ? t(
                            'Place a card. The last is discarded.',
                            'Leg eine Karte. Die letzte wird abgeworfen.',
                          )
                        : t(
                            'Place a card. The last two are discarded.',
                            'Leg eine Karte. Die letzten zwei werden abgeworfen.',
                          ),
                    ].join(' '))
            }
          >
            <Button disabled>
              {chosen
                ? t('Tap a lit space', 'Tippe auf ein helles Feld')
                : t('Choose a card', 'Wähle eine Karte')}
            </Button>
          </ActionPanel>
        ) : (
          <Waiting
            hint={
              notice ??
              (view.phase === 'aside'
                ? t(
                    `${royalOf(nameOf(foe), theirs.royal)} may stand aside for ${asideCards(theirs)} cards.`,
                    `${royalOf(nameOf(foe), theirs.royal)} darf für ${asideCards(theirs)} Karten zur Seite treten.`,
                  )
                : aside || t('Both of you place in secret.', 'Ihr legt beide verdeckt.'))
            }
            who={nameOf(view.turn)}
          />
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
  hit,
  seat,
  name,
  online,
  foe = false,
  active,
  jester,
  cards,
  holds,
  corruption,
}: {
  side: Pick<CrownView['theirs'], 'suit' | 'royal' | 'damage' | 'weapons' | 'armor' | 'corrupt'>
  /** Names the last blow if it hurt. The damage does not tell, because the next royal comes unhurt. */
  hit: string | null
  seat: number
  name: string
  online: boolean
  foe?: boolean
  active: boolean
  jester: boolean
  cards: number
  /** What the others see of these cards. Both new hands are dealt once the report was read. */
  holds?: number
  corruption: number
}) {
  const card = royalCard(side)
  const health = VITALITY[side.royal] ?? 3
  return (
    <section aria-label={name} className="flex h-26 shrink-0 gap-3 px-3 short:h-18 tight:wide:h-20">
      {hit && !foe && <HitFlash key={hit} />}
      <span className="aspect-[5/7] h-full" style={travels(card.id, 'royal')}>
        <span key={side.damage} className={cn('block h-full', side.damage > 0 && 'animate-recoil')}>
          {/* Dark paper means the other side, as in Regicide. */}
          <CardFace card={card} game={foe ? 'regicide' : 'crown'} className="shadow-lift" />
        </span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 text-base leading-tight">
        <p
          data-voice={name}
          data-pile={`seat-${seat}`}
          data-holds={holds}
          className={cn(
            'relative flex justify-between gap-2 rounded-sm px-2 py-0.5',
            active ? 'bg-paper text-ink' : 'bg-panel',
          )}
        >
          {hit && <SeatGlow key={hit} />}
          <strong className="truncate">{name}</strong>
          <span className="shrink-0">
            {online ? `${cardsText(cards)}${jester ? t(', Jester', ', Narr') : ''}` : 'Offline'}
          </span>
        </p>
        <p className="flex">
          <span
            role="img"
            aria-label={t(
              `${Math.max(0, health - side.damage)} of ${health} health`,
              `${Math.max(0, health - side.damage)} von ${health} Leben`,
            )}
            className="flex gap-1"
          >
            {Array.from({ length: health }, (_, i) => (
              <Heart
                // oxlint-disable-next-line react/no-array-index-key
                key={i}
                aria-hidden="true"
                className={cn(
                  'size-6 short:size-5',
                  i < health - side.damage ? 'fill-glow-hearts text-glow-hearts' : 'text-paper/40',
                )}
              />
            ))}
          </span>
          <span className="ml-auto pl-1 text-sm">
            {side.corrupt
              ? t('Corrupt!', 'Verdorben!')
              : t(
                  `Corruption ${corruption} of ${health}`,
                  `Verderbnis ${corruption} von ${health}`,
                )}
          </span>
        </p>
        <div data-pile={`gear-${seat}`} className="flex gap-4">
          <Gear Icon={Sword} stack={side.weapons} what={t('weapons', 'Waffen')} />
          <Gear Icon={Shield} stack={side.armor} what={t('armour', 'Rüstung')} />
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
        {stack.length === 0 ? what : stack.map((card) => card.rank).join(', ')}
      </span>
    </span>
  )
}

/** Cards that lie face down until the round ends. */
function Backs({ count, zone, id, seat }: { count: number; zone: Zone; id: string; seat: number }) {
  const { name, Icon } = ZONE()[zone]
  return (
    <div className="flex h-12 items-center justify-center gap-1 rounded-card bg-black/30 px-1 short:h-9">
      <Icon className="size-4 shrink-0 text-paper-dim" aria-label={name} />
      <span className="flex h-9 short:h-7">
        {Array.from({ length: count }, (_, i) => (
          <span
            // Closed cards have no name, only a number.
            // oxlint-disable-next-line react/no-array-index-key
            key={i}
            data-card={`${id}-${i}`}
            data-from={`seat-${seat}`}
            // When corruption breaks out, they take these cards up.
            data-to={zone === 'corruption' ? `gear-${seat}` : undefined}
            data-closed=""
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
    // Upwards on a phone, where a place is narrow. Side by side where it is low.
    <span className="relative flex h-full w-[72%] max-w-16 flex-col items-center justify-end short:w-full short:max-w-none short:flex-row short:items-end short:justify-center short:gap-px wide:w-full wide:max-w-none wide:flex-row wide:items-end wide:justify-center wide:gap-1">
      {cards.map((card, i) => (
        <span
          key={card?.id ?? `secret-${i}`}
          data-card={card?.id}
          style={card ? travels(card.id) : undefined}
          className={cn(
            'aspect-[5/7] min-h-0 w-full shrink short:max-h-full short:max-w-12 short:min-w-0 short:flex-1 wide:h-full wide:max-w-none wide:flex-initial wide:max-h-22 wide:w-auto wide:min-w-0',
            i > 0 && '-mt-[97%] short:mt-0 wide:mt-0',
            i >= fresh && 'translate-x-1.5',
          )}
        >
          {card ? <CardFace card={card} game="crown" /> : <CardBack game="crown" />}
        </span>
      ))}
    </span>
  )
}

const placedIn = (side: CrownView['mine'] | CrownView['theirs'], zone: Zone) => {
  const cards = zone === 'corruption' ? side.corruption : side.placed[zone]
  return typeof cards === 'number' ? cards : cards.length
}
/** What led from one table to the next. */
export function newsOf(
  before: CrownView | undefined,
  view: CrownView,
  nameOf: (seat: number) => string,
) {
  if (view.report && (view.phase === 'over' || (before && before.round !== view.round)))
    return verdict(view, nameOf)
  if (!before) return t('The cards are on the table.', 'Die Karten liegen bereit.')
  if (before.phase === 'aside') {
    const { royal } = before.turn === view.me ? before.mine : before.theirs
    const steps = stepsSince(before, view).map((step) => asideNews(step, nameOf))
    const stays = t(
      `${royalOf(nameOf(before.turn), royal)} stays.`,
      `${royalOf(nameOf(before.turn), royal)} bleibt.`,
    )
    return [...(steps.length > 0 ? steps : [stays]), ...outbreaks(view, nameOf)].join(' ')
  }
  const own = before.turn === view.me
  const zone = ZONES.find((each) =>
    own
      ? placedIn(view.mine, each) > placedIn(before.mine, each)
      : placedIn(view.theirs, each) > placedIn(before.theirs, each),
  )
  const placed = own && before.mine.hand.find(({ id }) => !view.mine.hand.some((c) => c.id === id))
  const lying = zone ? placedIn(own ? view.mine : view.theirs, zone) : 0
  const where = `${zone ? ZONE()[zone].name : ''}${lying > 1 ? t(`, now ${lying} there`, `, dort liegen jetzt ${lying}`) : ''}`
  const who = nameOf(before.turn)
  return placed
    ? t(
        `${who} place the ${cardName(placed)}: ${where}.`,
        `${who} legst ${cardName(placed)}: ${where}.`,
      )
    : t(
        `${does(who, 'place')} a closed card: ${where}.`,
        `${who} legt eine Karte verdeckt: ${where}.`,
      )
}

const ROYAL = spoken(() => [t('Jack', 'Bube'), t('Queen', 'Dame'), t('King', 'König')])
/** Such as: your Queen. */
function royalOf(name: string, royal: number) {
  const own = name === you()
  return t(
    `${own ? 'Your' : `${name}’s`} ${ROYAL()[royal]}`,
    `${own ? (royal === 1 ? 'Deine' : 'Dein') : /[sßxz]$/i.test(name) ? `${name}’` : `${name}s`} ${ROYAL()[royal]}`,
  )
}

/** Which royal has just stood aside, and what it brought. */
function asideNews(step: CrownView['stepped'][number], nameOf: (seat: number) => string) {
  const who = royalOf(nameOf(step.side), step.royal)
  return t(
    `${who} stands aside and brings ${cardsText(step.drew)}.`,
    `${who} tritt zur Seite und bringt ${cardsText(step.drew)}.`,
  )
}

/** Corruption that breaks out after somebody was asked comes too late for the report of the round. */
function outbreaks(view: CrownView, nameOf: (seat: number) => string) {
  const { mine, theirs, me } = view
  const wasAsked = view.standAside && (view.stepped.length > 0 || mine.royal !== theirs.royal)
  if (!wasAsked || view.phase !== 'playing') return []
  return [mine, theirs].flatMap((side) => {
    const begun = ZONES.some((zone) => zone !== 'corruption' && placedIn(side, zone) > 0)
    if (!side.corrupt || begun) return []
    return side === mine
      ? [t('Your corruption breaks out.', 'Deine Verderbnis bricht aus.')]
      : [
          t(
            `Corruption breaks out for ${nameOf(1 - me)}.`,
            `Bei ${nameOf(1 - me)} bricht die Verderbnis aus.`,
          ),
        ]
  })
}

/** Who lost what in the round that has just been fought. */
function verdict(view: CrownView, nameOf: (seat: number) => string) {
  const report = view.report!
  const lines = ([0, 1] as const).flatMap((side) => {
    const { lost, fallen } = report[side]
    const name = nameOf(side)
    if (fallen !== null)
      return [t(`${royalOf(name, fallen)} falls.`, `${royalOf(name, fallen)} fällt.`)]
    return lost > 0
      ? [
          t(
            `${does(name, 'lose')} ${lost} health.`,
            `${tut(name, 'verlierst', 'verliert')} ${lost} Leben.`,
          ),
        ]
      : []
  })
  return lines.length === 0 ? t('Nobody got through.', 'Niemand kam durch.') : lines.join(' ')
}

/** Both attacks of the last round side by side, each against the defence it met. */
function Report({ view, nameOf }: { view: CrownView; nameOf: (seat: number) => string }) {
  const report = view.report!
  const foe = view.me === 0 ? 1 : 0
  return (
    <div className="flex min-h-0 flex-4 flex-col justify-evenly gap-2 overflow-y-auto px-3 pb-2 short:gap-1">
      <Clash
        title={t(`${nameOf(foe)} against you`, `${nameOf(foe)} gegen dich`)}
        attacker={report[foe]}
        defender={report[view.me]}
        seats={[foe, view.me]}
        keeps={[...view.theirs.weapons, ...view.mine.armor]}
        bad
        closed="attack"
      />
      <Clash
        title={t(`You against ${nameOf(foe)}`, `Du gegen ${nameOf(foe)}`)}
        attacker={report[view.me]}
        defender={report[foe]}
        seats={[view.me, foe]}
        keeps={[...view.mine.weapons, ...view.theirs.armor]}
        closed="defense"
      />
    </div>
  )
}

function Clash({
  title,
  attacker,
  defender,
  seats,
  keeps,
  bad = false,
  closed,
}: {
  title: string
  attacker: CrownReport
  defender: CrownReport
  /** Of the attacker and of the defender. */
  seats: readonly [number, number]
  /** Weapons and armour that stay with them. */
  keeps: readonly Card[]
  bad?: boolean
  /** Where the cards of the other side lay face down. */
  closed: 'attack' | 'defense'
}) {
  const hit = attacker.strength > defender.block
  const notes: ReactNode[] = [
    ...attacker.placed.spell.map((card) => (
      <SpellNote key={card.id} card={card} from={attacker} against={defender} />
    )),
    ...(defender.drew > 0
      ? [t(`The defender draws ${defender.drew}.`, `Wer abwehrt, zieht ${defender.drew}.`)]
      : []),
    ...(attacker.turnedCorrupt ? [t('Corruption breaks out.', 'Die Verderbnis bricht aus.')] : []),
  ]
  return (
    <section className="rounded-card bg-panel px-3 py-2 short:py-1">
      <h3 className="flex items-baseline justify-between text-xl short:text-lg short:leading-tight">
        {title}
        <span className={cn(hit ? (bad ? 'text-glow-hearts' : 'text-light') : 'text-paper-dim')}>
          {hit
            ? t(`−${defender.lost} health`, `−${defender.lost} Leben`)
            : t('Blocked', 'Abgewehrt')}
        </span>
      </h3>
      <div className="mt-1 flex items-center justify-between gap-3 short:mt-0">
        <Force
          Icon={Sword}
          value={attacker.strength}
          seat={seats[0]}
          keeps={keeps}
          placed={attacker.placed.attack}
          lay={closed === 'attack' ? 'foe-attack' : undefined}
          cards={[...attacker.weapons, ...attacker.placed.attack.filter((c) => c.suit !== 'clubs')]}
        />
        <span className="text-base">{t('against', 'gegen')}</span>
        <Force
          Icon={Shield}
          value={defender.block}
          seat={seats[1]}
          keeps={keeps}
          placed={defender.placed.defense}
          lay={closed === 'defense' ? 'foe-defense' : undefined}
          cards={[...defender.armor, ...defender.placed.defense.filter((c) => c.suit !== 'spades')]}
        />
      </div>
      {notes.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-base leading-tight short:mt-0.5">
          {notes.map((note, i) => (
            // oxlint-disable-next-line react/no-array-index-key
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Force({
  Icon,
  value,
  seat,
  keeps,
  placed,
  lay,
  cards,
}: {
  Icon: typeof Sword
  value: number
  seat: number
  keeps: readonly Card[]
  /** The place they come from, if it was the other side that placed them. */
  lay?: string | undefined
  /** These lay face down until now. The others were open already. */
  placed: Card[]
  cards: Card[]
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Icon className="size-5 shrink-0 text-light" aria-hidden="true" />
      <strong className="font-display text-3xl leading-none font-normal lining-nums short:text-2xl">
        {value}
      </strong>
      <span className="flex min-w-0 flex-wrap gap-0.5 short:flex-nowrap">
        {cards.map((card) => {
          const nth = placed.findIndex(({ id }) => id === card.id)
          return (
            <span
              key={card.id}
              role="img"
              aria-label={cardName(card)}
              data-card={card.id}
              data-twin={lay && nth >= 0 ? `${lay}-${nth}` : undefined}
              // The last card was turned over before it could lie. The others were equipped already.
              data-from={`${nth >= 0 ? 'seat' : 'gear'}-${seat}`}
              data-to={keeps.some(({ id }) => id === card.id) ? `gear-${seat}` : undefined}
              style={travels(card.id, ...(nth >= 0 ? ['turned'] : []))}
              className="h-12 w-8 min-w-0 short:h-9 short:w-6"
            >
              <TurnedCard game="crown" turns={!isCalm() && nth >= 0}>
                <CardFace card={card} game="crown" />
              </TurnedCard>
            </span>
          )
        })}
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
    ? t('cancelled by its twin', 'vom Zwilling aufgehoben')
    : suit === 'hearts'
      ? t(`${from.siphoned} into corruption`, `${from.siphoned} in die Verderbnis`)
      : suit === 'diamonds'
        ? against.shattered.length === 0
          ? t('nothing to break', 'nichts zu zerbrechen')
          : t(
              `breaks ${against.shattered.map((c) => c.rank).join(' and ')}`,
              `zerbricht ${against.shattered.map((c) => c.rank).join(' und ')}`,
            )
        : from.placed.spell.filter((c) => c.suit === (suit === 'clubs' ? 'spades' : 'clubs'))
              .length === 1
          ? t('attack and defence drop to 0', 'Angriff und Abwehr fallen auf 0')
          : suit === 'clubs'
            ? t('everything into the attack', 'alles in den Angriff')
            : t('everything into the defence', 'alles in die Abwehr')
  return `${t('Spell', 'Zauber')}, ${suitName(suit ?? 'clubs')} ${card.rank}: ${text}.`
}
