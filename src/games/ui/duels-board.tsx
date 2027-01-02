import { cn } from 'cn'
import { Droplet, Hand, Heart, Shield, TrendingUp } from 'lucide-react'
import { useState, type ReactElement } from 'react'

import { CardButton } from '#/components/card-button'
import { CardBack, CardFace } from '#/components/card-face'
import { HitFlash, SeatGlow } from '#/components/change'
import { Pile } from '#/components/deck'
import { ActionPanel, BackToTable, Meter } from '#/components/game-frame'
import { SUIT_GLOW, SUIT_INK, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, rankLabel, type Card } from '#/games/cards'
import {
  abilityOf,
  effectAt,
  guardOf,
  handOf,
  ITEM_OF,
  stoppedBy,
  totalOf,
  wardOf,
  type DuelsAction,
  type DuelsEvent,
  type DuelsFighter,
  type DuelsView,
  mostAt,
} from '#/games/duels'
import { HERO_IDS, HEROES, NEMESIS_SUITS, type HeroId } from '#/games/duels-heroes'
import { useCoach } from '#/lib/coach'
import { t } from '#/lib/language'
import { useMat, type Mat } from '#/lib/mat'
import { travels } from '#/lib/motion'
import { useQuietPass } from '#/lib/use-quiet-pass'

import {
  Effects,
  effectText,
  HeroSheet,
  ITEM,
  NEED,
  newcomer,
  savingsOf,
  wardText,
} from './duels-sheet'
import { FieldName } from './mat-parts'
import { cardsText, does, tut, you, namesOf, Waiting, type BoardProps } from './table-parts'

const SLOTS = [0, 1, 2, 3]
const DECK = 52
type ItemMove = Extract<DuelsAction, { type: 'bomb' | 'cloak' | 'potion' | 'crystal' }>
/** A move that lays cards at an ability. */
type Placing = Extract<DuelsAction, { type: 'add' | 'cloak' | 'potion' }>
/** An item card was chosen for what it does. The other cards then mean something else. */
type Mode = { type: ItemMove['type']; cardId: string }

const sorted = (cards: readonly Card[]) =>
  cards.toSorted((a, b) => a.rank - b.rank || (a.suit ?? '').localeCompare(b.suit ?? ''))
const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))
/** The cards that can still be lost. */
export const lifeOf = ({ deckCount, discardCount }: DuelsFighter) => deckCount + discardCount
export const heroName = ({ hero, nemesis }: Pick<DuelsFighter, 'hero' | 'nemesis'>) =>
  hero ? `${nemesis ? t('Dark ', 'Nemesis: ') : ''}${HEROES()[hero].name}` : ''

/** Beside the name of a player, who is called Nemesis then. */
const plainName = ({ hero }: Pick<DuelsFighter, 'hero'>) => (hero ? HEROES()[hero].name : '')

export function DuelsBoard(props: BoardProps<DuelsView, DuelsAction>) {
  return props.view.step === 'pick' ? <HeroChoice {...props} /> : <Arena {...props} />
}

function HeroChoice({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
}: BoardProps<DuelsView, DuelsAction>) {
  const [seen, setSeen] = useState<HeroId | null>(null)
  const nameOf = namesOf(seats, view.me)
  const open = new Set(moves.flatMap((move) => (move.type === 'pick' ? [move.hero] : [])))
  // Against the Nemesis the first choice is your own, the second one is what you fight.
  const nemesis = view.theirs.nemesis && view.mine.hero !== null
  const hero = seen && open.has(seen) ? seen : null
  const abilities = (
    <Button size="small" variant="quiet" disabled={!hero}>
      {t('Abilities', 'Fähigkeiten')}
    </Button>
  )
  return (
    <>
      <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-2 px-3 pb-2 wide:my-auto wide:max-h-104 wide:grid-cols-6 wide:grid-rows-1">
        {HERO_IDS.map((id) => {
          const taken = id === view.mine.hero || id === view.theirs.hero
          return (
            <button
              key={id}
              type="button"
              data-hero={id}
              aria-pressed={hero === id}
              disabled={!open.has(id)}
              onClick={() => setSeen(id)}
              className={cn(
                'relative min-h-0 overflow-hidden rounded-card text-left transition-[translate] duration-200 ease-paper',
                nemesis ? 'bg-night text-paper' : 'bg-paper text-ink',
                hero === id && '-translate-y-1 outline-4 outline-light',
                taken && 'opacity-40',
              )}
            >
              <img
                src={`/art/duels/${id}${nemesis ? '-dark' : ''}.webp`}
                alt=""
                draggable={false}
                className={cn(
                  'absolute inset-x-0 bottom-0 mx-auto',
                  nemesis
                    ? 'size-full object-cover'
                    : 'h-[70%] object-contain object-bottom short:h-[88%]',
                )}
              />
              <span
                className={cn(
                  'absolute inset-x-0 top-0 px-2 pt-1 font-display text-xl',
                  nemesis && 'bg-linear-to-b from-black/80 to-transparent pb-3',
                )}
              >
                {HEROES()[id].name}
                {!nemesis && (
                  <span className="block pt-1 font-sans text-base leading-tight short:hidden">
                    {HEROES()[id].line}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
      {result ? (
        result
      ) : moves.length === 0 ? (
        <Waiting
          hint={notice ?? t('Both of you choose a hero.', 'Ihr wählt beide eine Figur.')}
          who={nameOf(view.turn)}
        />
      ) : (
        <ActionPanel
          hint={
            notice ??
            (hero
              ? nemesis
                ? wardText(HEROES()[hero].nemesis.ward)
                : HEROES()[hero].line
              : nemesis
                ? t('Choose your Nemesis.', 'Wähle deine Nemesis.')
                : t('Choose your hero.', 'Wähle deine Figur.'))
          }
        >
          {hero ? <SheetDrawer fighter={newcomer(hero, nemesis)} trigger={abilities} /> : abilities}
          <Button
            size="small"
            disabled={!hero}
            onClick={() => hero && onAction({ type: 'pick', hero })}
          >
            {hero
              ? t(
                  `${nemesis ? 'Fight' : 'Play'} the ${HEROES()[hero].name}`,
                  `${HEROES()[hero].name} ${nemesis ? 'bekämpfen' : 'spielen'}`,
                )
              : t('Tap a portrait', 'Tippe auf ein Bild')}
          </Button>
        </ActionPanel>
      )}
    </>
  )
}

function SheetDrawer({
  fighter,
  trigger,
}: {
  fighter: Parameters<typeof HeroSheet>[0]['fighter']
  trigger: ReactElement
}) {
  return (
    <Drawer>
      <DrawerTrigger render={trigger} />
      <DrawerContent title={heroName(fighter)} footer={<BackToTable />}>
        <HeroSheet fighter={fighter} />
      </DrawerContent>
    </Drawer>
  )
}

function Arena({
  view,
  moves,
  seats,
  notice,
  onAction,
  result,
}: BoardProps<DuelsView, DuelsAction>) {
  const [picked, setPicked] = useState<string[]>([])
  const [mode, setMode] = useState<Mode | null>(null)
  /** An ability that can be used now or later, and waits for the answer. */
  const [spot, setSpot] = useState<number | null>(null)
  const nameOf = namesOf(seats, view.me)
  const { mine, theirs, hand } = view
  const foe = view.me === 0 ? 1 : 0
  // The coach needs room, and the abilities say more than the pictures of the hand.
  const coached = useCoach() !== null
  const mat = useMat()
  const active = moves.length > 0 && !result
  const defends = active && view.step === 'defend'
  const [only] = moves
  useQuietPass(
    defends && moves.length === 1 && only?.type === 'defend' ? () => onAction(only) : null,
  )
  const item = active && !defends ? mode : null
  const closed = item?.type === 'bomb' || item?.type === 'potion'
  const chosen = active ? hand.filter(({ id }) => picked.includes(id) && id !== item?.cardId) : []
  const ids = chosen.map(({ id }) => id)

  function reset() {
    setPicked([])
    setMode(null)
    setSpot(null)
  }
  // A move that was refused keeps what has been tapped. Every other one changes one of these.
  const place = [view.step, view.turn, view.actions, ...hand.map(({ id }) => id)].join(' ')
  const [moment, setMoment] = useState(place)
  if (moment !== place) {
    setMoment(place)
    reset()
  }
  function tapCard(card: Card) {
    setSpot(null)
    if (card.id === item?.cardId) return reset()
    // Only one card goes under the cloak.
    if (item?.type === 'cloak') return setPicked(ids.includes(card.id) ? [] : [card.id])
    setPicked(ids.includes(card.id) ? ids.filter((id) => id !== card.id) : [...ids, card.id])
  }

  /** What the chosen cards can do at the abilities. */
  const placings = moves.flatMap((move): Placing[] => {
    if (!item) return move.type === 'add' && sameIds(move.cardIds, ids) ? [move] : []
    if (move.type === 'cloak')
      return item.cardId === move.cardId && ids[0] === move.wildId ? [move] : []
    return move.type === 'potion' && item.cardId === move.cardId && move.slot !== null ? [move] : []
  })
  const at = (slot: number) => placings.filter((move) => move.slot === slot)
  const waiting = spot === null ? [] : at(spot)
  const bombs = moves.flatMap((move) =>
    item?.type === 'bomb' && move.type === 'bomb' && move.cardId === item.cardId ? [move] : [],
  )
  const targets = spot === null ? [] : bombs.filter((move) => move.slot === spot)
  const added = item ? 1 : ids.length
  const own = (lies: Mat) => (
    <HeroPost
      tight={coached}
      mat={lies}
      fighter={mine}
      name={you()}
      active={!result && deciding(view) === view.me}
      online
      events={view.events}
      seat={view.me}
    />
  )

  return (
    <>
      {mat ? (
        <div
          className={cn(
            // Every word and card stays readable. Where that needs more room, the hand gets lower.
            'grid min-h-min gap-2.5 px-4',
            mat === 'wide'
              ? 'flex-[2.7] grid-cols-[17.5rem_repeat(4,minmax(0,1fr))] grid-rows-[repeat(2,minmax(min-content,auto))]'
              : cn(
                  'gap-y-2 [@media(max-height:1060px)]:gap-y-1 grid-cols-2 grid-rows-[min-content_repeat(4,minmax(min-content,auto))_min-content]',
                  coached ? 'flex-[6]' : 'flex-[4.6]',
                ),
          )}
        >
          <HeroPost
            tight={coached}
            mat={mat}
            fighter={theirs}
            name={nameOf(foe)}
            active={!result && deciding(view) === foe}
            online={seats[foe]?.online ?? true}
            events={view.events}
            seat={foe}
            foe
            shown={view.shown}
          />
          {SLOTS.map((slot) => {
            const open = bombs.some((move) => move.slot === slot)
            return (
              <AbilityField
                tight={coached}
                key={`foe-${slot}`}
                fighter={theirs}
                slot={slot}
                seat={foe}
                owner={`foe-${slot}`}
                count={theirs.slots[slot]!.length}
                open={open}
                chosen={targets.length > 0 && spot === slot}
                aria-label={`${nameOf(foe)}: ${abilityOf(theirs, slot).name}${lyingText(theirs.slots[slot]!)}`}
                onClick={() => setSpot(slot)}
              />
            )
          })}
          {mat === 'wide' && own(mat)}
          {SLOTS.map((slot) => {
            const options = at(slot)
            const { name, need } = abilityOf(mine, slot)
            const lying = mine.slots[slot]!
            return (
              <AbilityField
                tight={coached}
                key={slot}
                data-spot={slot}
                fighter={mine}
                slot={slot}
                seat={view.me}
                owner={`mine-${slot}`}
                count={lying.length + (options.length > 0 ? added : 0)}
                open={options.length > 0}
                chosen={waiting.length > 0 && spot === slot}
                aria-label={`${name}, ${NEED()[need].long}${lyingText(lying)}`}
                onClick={() => (options.length === 1 ? onAction(options[0]!) : setSpot(slot))}
              />
            )
          })}
          {mat === 'tall' && own(mat)}
        </div>
      ) : (
        <>
          <FighterBar
            fighter={theirs}
            name={nameOf(foe)}
            active={!result && deciding(view) === foe}
            online={seats[foe]?.online ?? true}
            events={view.events}
            seat={foe}
            foe
            shown={view.shown}
          />
          <div
            className={cn(
              'grid h-24 shrink-0 grid-cols-4 gap-2 px-3 pb-2 short:h-17',
              coached && 'tight:wide:h-17',
            )}
          >
            {SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                aria-label={`${nameOf(foe)}: ${abilityOf(theirs, slot).name}${lyingText(theirs.slots[slot]!)}`}
                disabled={!bombs.some((move) => move.slot === slot)}
                onClick={() => setSpot(slot)}
                className={cn(
                  'flex min-h-0 min-w-0 flex-col overflow-hidden rounded-card bg-black/35 p-1.5 text-left short:p-1',
                  bombs.some((move) => move.slot === slot) && 'bg-mid outline-3 outline-light',
                  targets.length > 0 && spot === slot && 'outline-5',
                )}
              >
                <span className="flex w-full items-center gap-1 text-sm leading-tight font-bold">
                  {theirs.nemesis && (
                    <SuitShape
                      suit={NEMESIS_SUITS[slot]!}
                      className={cn('w-3.5', SUIT_GLOW[NEMESIS_SUITS[slot]!])}
                    />
                  )}
                  <span className="truncate">{abilityOf(theirs, slot).name}</span>
                </span>
                <LyingFar cards={theirs.slots[slot]!} owner={`foe-${slot}`} seat={foe} />
              </button>
            ))}
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-4 gap-2 px-3 pb-2">
            {SLOTS.map((slot) => {
              const options = at(slot)
              const { name, need, steps, while: lasting } = abilityOf(mine, slot)
              const lying = mine.slots[slot]!
              const count = lying.length + (options.length > 0 ? added : 0)
              return (
                <button
                  key={slot}
                  type="button"
                  data-spot={slot}
                  aria-label={`${name}, ${NEED()[need].long}${lyingText(lying)}`}
                  disabled={options.length === 0}
                  onClick={() => (options.length === 1 ? onAction(options[0]!) : setSpot(slot))}
                  className={cn(
                    'flex min-h-0 min-w-0 flex-col overflow-hidden rounded-card bg-black/35 p-1 text-left',
                    options.length > 0 && 'bg-mid outline-3 outline-light',
                    waiting.length > 0 && spot === slot && 'outline-5',
                  )}
                >
                  <span className="text-sm leading-[1.05] font-extrabold">{name}</span>
                  <span
                    className={cn(
                      'text-sm leading-tight text-light',
                      lying.length > (coached ? 0 : 1) && 'short:hidden',
                    )}
                  >
                    {NEED()[need].short}
                  </span>
                  <span className="mt-0.5 grid w-full gap-px text-base leading-tight short:text-sm">
                    {/* Cards only get more here, so a number that has been passed cannot come again. */}
                    {steps
                      .filter(({ at: step }) => step > lying.length)
                      .map(({ at: step }, i) => (
                        <span
                          key={step}
                          className={cn(
                            'flex items-center gap-1 rounded-sm',
                            step === count && 'bg-light text-ink',
                            coached && lying.length > 0 && i > 0 && 'short:hidden',
                          )}
                        >
                          <span className="lining-nums opacity-80">{step}</span>
                          <Effects effect={effectAt(mine, slot, step) ?? {}} />
                        </span>
                      ))}
                    {lasting && (
                      <span className={cn('text-sm', coached && 'short:hidden')}>
                        {lasting.shield
                          ? t(`Hits −${lasting.shield}`, `Treffer −${lasting.shield}`)
                          : t(`Others +${lasting.fury}`, `Andere +${lasting.fury}`)}
                      </span>
                    )}
                  </span>
                  <Lying cards={lying} owner={`mine-${slot}`} seat={view.me} />
                </button>
              )
            })}
          </div>

          <FighterBar
            fighter={mine}
            name={you()}
            active={!result && deciding(view) === view.me}
            online
            events={view.events}
            seat={view.me}
          />
        </>
      )}
      <div
        // Your hand waits while you choose what a bomb hits.
        data-kept={targets.length > 0 ? hand.map(({ id }) => id).join(' ') : undefined}
        style={{ gridTemplateColumns: `repeat(${Math.max(5, hand.length)}, minmax(0, 1fr))` }}
        className={cn(
          'grid h-30 shrink-0 card-row mat-row gap-1.5 px-3 pt-2.5 pb-2 [--fit:6.5rem] short:h-22 wide:h-40 tight:wide:h-28',
          'mat:h-auto! mat:min-h-0 mat:flex-1 mat:gap-2 mat:pt-3.5 mat:[--fit:8.5rem]',
          coached && 'tight:h-22 short:h-18',
        )}
      >
        {targets.length > 0
          ? targets.map((move) => {
              const card = theirs.slots[spot!]![move.place]!.card
              return (
                <button
                  key={move.place}
                  type="button"
                  aria-label={t(
                    `Bomb ${card ? cardName(card) : 'the hidden card'}`,
                    `Bombe auf ${card ? cardName(card) : 'die verborgene Karte'}`,
                  )}
                  onClick={() => onAction(move)}
                  className="card-place min-h-0 min-w-0 rounded-card outline-3 outline-light"
                >
                  {card ? <CardFace card={card} game="duels" /> : <CardBack game="duels" />}
                </button>
              )
            })
          : sorted(hand).map((card) => (
              <CardButton
                key={card.id}
                card={card}
                game="duels"
                from={`seat-${view.me}`}
                to={`seat-${view.me}`}
                chosen={ids.includes(card.id) || card.id === item?.cardId}
                // Only a cloak and a crystal need more cards of the hand.
                disabled={!active || (closed && card.id !== item?.cardId)}
                onClick={() => tapCard(card)}
                className="card-place"
              />
            ))}
      </div>
      {result ??
        (active ? (
          panel()
        ) : theirs.nemesis ? (
          <ActionPanel
            hint={
              notice ?? (newsOf(view, nameOf) || t('The duel goes on.', 'Das Duell geht weiter.'))
            }
          >
            <Button disabled>{t('The Nemesis plays', 'Die Nemesis ist am Zug')}</Button>
          </ActionPanel>
        ) : (
          <Waiting
            hint={
              notice ?? (newsOf(view, nameOf) || t('The duel goes on.', 'Das Duell geht weiter.'))
            }
            who={nameOf(deciding(view))}
          />
        ))}
    </>
  )

  function panel() {
    if (defends)
      return (
        <Defence
          view={view}
          chosen={chosen}
          helpless={moves.length === 1}
          notice={notice}
          act={onAction}
        />
      )
    if (waiting.length > 0 && spot !== null) {
      const now = waiting.find((move) => move.fire)
      const later = waiting.find((move) => !move.fire)
      const effect = effectAt(mine, spot, mine.slots[spot]!.length + added)
      return (
        <ActionPanel hint={notice ?? `${abilityOf(mine, spot).name}: ${effectText(effect ?? {})}.`}>
          {later && (
            <Button size="small" variant="quiet" onClick={() => onAction(later)}>
              {t('Wait for more', 'Auf mehr warten')}
            </Button>
          )}
          {now && (
            <Button size="small" onClick={() => onAction(now)}>
              {t('Use it now', 'Jetzt einsetzen')}
            </Button>
          )}
        </ActionPanel>
      )
    }
    if (item) return itemPanel(item)
    const next = mine.hero && HEROES()[mine.hero].levels[mine.level]
    const single = chosen.length === 1 ? chosen[0]! : null
    const total = totalOf([...mine.saved, ...chosen])
    const kind = single?.suit && ITEM_OF[single.suit]
    if (chosen.length === 0)
      return (
        <ActionPanel hint={notice ?? `${newsOf(view, nameOf)} ${actionsText(view.actions)}`}>
          <Button disabled>{t('Choose cards', 'Karten wählen')}</Button>
          <Button variant="quiet" onClick={() => onAction({ type: 'end' })}>
            {t('End turn', 'Zug beenden')}
          </Button>
        </ActionPanel>
      )
    return (
      <ActionPanel
        hint={
          notice ??
          (placings.length > 0
            ? t('Tap a lit ability.', 'Tippe auf eine helle Fähigkeit.')
            : t('No ability takes these cards.', 'Diese Karten passen zu keiner Fähigkeit.'))
        }
      >
        {kind && (
          <Button
            variant="quiet"
            size="small"
            disabled={!moves.some((move) => move.type === kind && move.cardId === single.id)}
            onClick={() => {
              setPicked([])
              setMode({ type: kind, cardId: single.id })
            }}
          >
            {kind === 'potion' && !mine.wound
              ? t('Potion: no wounds', 'Trank: keine Wunden')
              : ITEM()[kind]}
          </Button>
        )}
        <Button
          size="small"
          disabled={!next}
          variant={next && total < next.sum ? 'quiet' : undefined}
          onClick={() => onAction({ type: 'level', cardIds: ids })}
        >
          {next
            ? total < next.sum
              ? t(`Save ${total} of ${next.sum}`, `Sparen: ${total} von ${next.sum}`)
              : t(`Reach level ${mine.level + 1}`, `Stufe ${mine.level + 1} erreichen`)
            : t('Highest level', 'Höchste Stufe')}
        </Button>
      </ActionPanel>
    )
  }

  function itemPanel({ type, cardId }: Mode) {
    const back = (
      <Button variant="quiet" onClick={reset}>
        {t('Back', 'Zurück')}
      </Button>
    )
    const blind = bombs.find((move) => move.slot === null)
    const toHand = moves.find(
      (move) => move.type === 'potion' && move.cardId === cardId && move.slot === null,
    )
    switch (type) {
      case 'bomb':
        return (
          <ActionPanel
            hint={
              notice ??
              (targets.length > 0
                ? t('Which card do you destroy?', 'Welche Karte zerstörst du?')
                : !blind
                  ? t(
                      'Tap a lit ability on the other side.',
                      'Tippe drüben auf eine helle Fähigkeit.',
                    )
                  : bombs.length > 1
                    ? t(
                        'Hit a lit ability or a random card in their hand.',
                        'Triff eine helle Fähigkeit oder eine zufällige Handkarte der Gegenseite.',
                      )
                    : t(
                        'The bomb can only hit a random card in their hand.',
                        'Die Bombe kann nur eine zufällige Handkarte der Gegenseite treffen.',
                      ))
            }
          >
            {back}
            <Button disabled={!blind} onClick={() => blind && onAction(blind)}>
              {t('Hit hand', 'Hand treffen')}
            </Button>
          </ActionPanel>
        )
      case 'cloak':
        return (
          <ActionPanel
            hint={
              notice ??
              (ids.length === 0
                ? t(
                    'Choose a card to hide. It becomes a wild card.',
                    'Wähle eine Karte zum Verbergen. Sie zählt als Joker.',
                  )
                : t('Tap a lit ability.', 'Tippe auf eine helle Fähigkeit.'))
            }
          >
            {back}
          </ActionPanel>
        )
      case 'potion':
        return (
          <ActionPanel
            hint={
              notice ??
              (placings.length > 0
                ? t(
                    'Tap a lit ability or take the healed card into your hand.',
                    'Tippe auf eine helle Fähigkeit oder nimm die geheilte Karte auf die Hand.',
                  )
                : t(
                    'The healed card goes into your hand.',
                    'Die geheilte Karte kommt auf deine Hand.',
                  ))
            }
          >
            {back}
            <Button size="small" disabled={!toHand} onClick={() => toHand && onAction(toHand)}>
              {mine.wound
                ? t(`Take the ${cardName(mine.wound)}`, `${cardName(mine.wound)} nehmen`)
                : t('Into my hand', 'Auf die Hand')}
            </Button>
          </ActionPanel>
        )
      case 'crystal':
        return (
          <ActionPanel
            hint={
              notice ??
              t(
                `Throw away what you do not need. Then you draw until you have ${handOf(mine)} cards.`,
                `Wirf ab, was du nicht brauchst. Dann ziehst du, bis du ${handOf(mine)} Karten hast.`,
              )
            }
          >
            {back}
            <Button onClick={() => onAction({ type: 'crystal', cardId, cardIds: ids })}>
              {ids.length === 0
                ? handOf(mine) >= hand.length
                  ? t('Only draw', 'Nur ziehen')
                  : t('Throw only this one', 'Nur diese abwerfen')
                : t(`Swap ${cardsText(ids.length)}`, `${cardsText(ids.length)} tauschen`)}
            </Button>
          </ActionPanel>
        )
    }
  }
}

const deciding = ({ step, turn }: Pick<DuelsView, 'step' | 'turn'>) =>
  step === 'defend' ? 1 - turn : turn
const actionsText = (actions: number) =>
  t(
    `${actions} ${actions === 1 ? 'action' : 'actions'} left.`,
    `Noch ${actions} ${actions === 1 ? 'Aktion' : 'Aktionen'}.`,
  )

function Defence({
  view: { mine, theirs, threat },
  chosen,
  helpless,
  notice,
  act,
}: {
  view: DuelsView
  chosen: Card[]
  /** No card of this hand can defend. */
  helpless: boolean
  notice?: string | null
  act: (action: DuelsAction) => void
}) {
  const ward = wardOf(mine)
  const { damage, slot } = threat ?? { damage: 0, slot: 0 }
  const stopped = ward && stoppedBy(ward, guardOf(mine), chosen)
  return (
    <ActionPanel
      hint={
        notice ??
        `${abilityOf(theirs, slot).name} ${t('hits for', 'trifft für')} ${damage}. ${ward ? wardText(ward) : ''}`
      }
    >
      <Button size="small" variant="danger" onClick={() => act({ type: 'defend', cardIds: [] })}>
        {t(<>Take {damage}</>, <>{damage} einstecken</>)}
      </Button>
      <Button
        size="small"
        disabled={!stopped}
        onClick={() => act({ type: 'defend', cardIds: chosen.map(({ id }) => id) })}
      >
        {helpless
          ? t('You cannot defend', 'Keine Abwehr möglich')
          : !stopped
            ? chosen.length === 0
              ? t('Defend', 'Abwehren')
              : t('Can’t block', 'Keine Abwehr')
            : stopped >= damage
              ? t('Stop it all', 'Alles abwehren')
              : t(
                  `Stop ${stopped}, take ${damage - stopped}`,
                  `${stopped} abwehren, ${damage - stopped} einstecken`,
                )}
      </Button>
    </ActionPanel>
  )
}

type Lain = readonly { card: Card | null; wild: boolean }[]
const lyingText = (cards: Lain) =>
  cards
    .map(({ card }) => `, ${card ? cardName(card) : t('a hidden card', 'eine verborgene Karte')}`)
    .join('')

/** Cards at an ability. Each covers the one before, but not its number and suit. */
function Lying({ cards, owner, seat }: { cards: Lain; owner: string; seat: number }) {
  return (
    <span className="mt-1 flex min-h-0 w-full flex-1 flex-col short:mt-0.5">
      {cards.map(({ card, wild }, i) => (
        <span
          key={card?.id ?? `${owner}-${i}`}
          data-card={card?.id ?? `${owner}-${i}`}
          data-from={`hand-${seat}`}
          data-to={`seat-${seat}`}
          data-closed={card ? undefined : ''}
          style={travels(card?.id ?? `${owner}-${i}`)}
          className={cn(
            'relative h-12 min-h-5 w-full shrink short:h-10',
            i > 0 && '-mt-5 short:-mt-3',
          )}
        >
          {card ? <CardFace card={card} game="duels" /> : <CardBack game="duels" />}
          {wild && card && (
            <span className="absolute inset-0 grid place-content-center rounded-card bg-glow-spades/70 text-sm font-extrabold text-ink">
              {t('Any', 'Joker')}
            </span>
          )}
        </span>
      ))}
    </span>
  )
}

/** The same on the other side, where there is less room. More than two cards are only strips. */
function LyingFar({ cards, owner, seat }: { cards: Lain; owner: string; seat: number }) {
  return (
    <span className="mt-1 grid min-h-0 w-full flex-1 auto-rows-fr grid-cols-2 gap-0.5 short:mt-0.5">
      {cards.map(({ card }, i) => (
        <span
          key={card?.id ?? `${owner}-${i}`}
          data-card={card?.id ?? `${owner}-${i}`}
          data-from={`hand-${seat}`}
          data-to={`seat-${seat}`}
          data-closed={card ? undefined : ''}
          style={travels(card?.id ?? `${owner}-${i}`)}
          className="relative min-h-0 min-w-0"
        >
          {!card ? (
            <CardBack game="duels" />
          ) : cards.length > 2 ? (
            <Strip card={card} className="size-full" />
          ) : (
            <CardFace card={card} game="duels" />
          )}
        </span>
      ))}
    </span>
  )
}

/** Only the number and the suit of a card. */
function Strip({ card, className }: { card: Card; className?: string }) {
  return (
    <span
      className={cn(
        'flex items-center justify-center gap-0.5 rounded-sm bg-paper px-1 text-base leading-tight font-extrabold text-ink lining-nums',
        className,
      )}
    >
      {rankLabel(card)}
      <SuitShape suit={card.suit!} className={cn('w-3.5', SUIT_INK[card.suit!])} />
    </span>
  )
}

/** An ability as it is printed on the play mat: what it needs, what it does, and the cards on it. */
function AbilityField({
  tight,
  fighter,
  slot,
  seat,
  owner,
  count,
  open,
  chosen,
  ...button
}: {
  /** The words of the coach take room, so short steps share a line on an upright mat. */
  tight: boolean
  fighter: DuelsFighter
  slot: number
  seat: number
  /** Closed cards get their name from it. */
  owner: string
  /** So many cards lie here, with those that are chosen. */
  count: number
  open: boolean
  chosen: boolean
  'data-spot'?: number
  'aria-label': string
  onClick: () => void
}) {
  const { name, need, steps, while: lasting } = abilityOf(fighter, slot)
  const cards = fighter.slots[slot]!
  const suit = NEMESIS_SUITS[slot]!
  return (
    <button
      type="button"
      disabled={!open}
      {...button}
      className={cn(
        'flex min-h-0 min-w-0 flex-col gap-1.5 overflow-hidden rounded-card bg-black/35 px-2.5 pt-2 pb-2.5 text-left outline-1 -outline-offset-1 outline-paper/12 tall:gap-1 tall:pt-1.5 tall:pb-1.5 [@media(max-height:1060px)]:tall:py-1 slim:px-2',
        open && 'bg-mid outline-3 outline-light hover:brightness-110',
        chosen && 'outline-5',
      )}
    >
      <FieldName
        aside={
          fighter.nemesis ? (
            <SuitShape suit={suit} className={cn('w-4.5', SUIT_GLOW[suit])} />
          ) : (
            <span className="text-light slim:text-sm slim:tracking-tight">
              {NEED()[need].short}
            </span>
          )
        }
      >
        {name}
      </FieldName>
      {/* Upright the cards lie beside the words, because the places are flat there. */}
      <span className="flex min-h-0 w-full flex-1 gap-1.5 wide:flex-col">
        <span
          className={cn(
            'min-w-0 content-start gap-1 text-base leading-[1.1] wide:shrink-0 tall:flex-1 tall:gap-0.5',
            tight
              ? 'flex flex-wrap gap-x-3! wide:flex-col'
              : // A lower tablet has no room for a line each either.
                'grid [@media(max-height:1060px)]:tall:flex [@media(max-height:1060px)]:tall:flex-wrap [@media(max-height:1060px)]:tall:gap-x-3',
          )}
        >
          {steps.map(({ at }) => (
            <span
              key={at}
              className={cn(
                'flex items-start gap-1.5 rounded-sm',
                at === count && cards.length < at && 'bg-light text-ink',
                // Cards only get more here, so a number that has been passed cannot come again.
                at <= cards.length && !fighter.nemesis && 'opacity-45 tall:hidden',
              )}
            >
              <span className="grid h-[1.15em] min-w-[1.15em] shrink-0 place-content-center rounded-xs font-extrabold lining-nums outline-1 outline-current/50">
                {fighter.nemesis && at === mostAt(fighter, slot) ? `${at}+` : at}
              </span>
              <span>{effectText(effectAt(fighter, slot, at) ?? {})}</span>
            </span>
          ))}
          {lasting && (
            <span className="text-light">
              {lasting.shield
                ? t(
                    `With cards here: hits −${lasting.shield}`,
                    `Mit Karten hier: Treffer −${lasting.shield}`,
                  )
                : t(
                    `With cards here: others +${lasting.fury}`,
                    `Mit Karten hier: Andere +${lasting.fury}`,
                  )}
            </span>
          )}
        </span>
        {/* Across they lie below the words. Their room is kept from the start, so no row jumps later. */}
        <span className="flex min-h-0 items-end gap-1 wide:min-h-13 wide:w-full wide:flex-1 tall:max-w-3/5 tall:justify-end">
          {cards.map(({ card, wild }, i) => (
            <span
              key={card?.id ?? `${owner}-${i}`}
              data-card={card?.id ?? `${owner}-${i}`}
              data-from={`hand-${seat}`}
              data-to={`seat-${seat}`}
              data-closed={card ? undefined : ''}
              style={travels(card?.id ?? `${owner}-${i}`)}
              // Upright the width is fixed, so the words beside it know how much is theirs.
              className="relative aspect-[5/7] h-full max-h-28 min-w-5 shrink tall:h-auto tall:max-h-full tall:w-10 [@media(max-height:1060px)]:tall:w-8"
            >
              {card ? <CardFace card={card} game="duels" /> : <CardBack game="duels" />}
              {wild && card && (
                <span className="absolute inset-x-0 bottom-0 rounded-b-card bg-glow-spades/90 text-center text-sm font-extrabold text-ink">
                  {t('Any', 'Joker')}
                </span>
              )}
            </span>
          ))}
        </span>
      </span>
    </button>
  )
}

/** A hero on the play mat, with everything that counts for them: life, wounds, hand, defence and level. */
function HeroPost({
  tight,
  mat,
  fighter,
  name,
  active,
  online,
  foe = false,
  events,
  seat,
  shown,
}: Parameters<typeof FighterBar>[0] & { mat: Mat; tight: boolean }) {
  const savings = savingsOf(fighter)
  const ward = wardOf(fighter)
  const { hero, level, woundCount, handCount, deckCount } = fighter
  const life = lifeOf(fighter)
  const happened = (type: DuelsEvent['type']) =>
    events.some((event) => event.type === type && event.seat === seat)
  const hurt = happened('hit')
  const struck = events.findLast(
    (event) => event.seat === seat && event.type === (hurt ? 'hit' : 'ward'),
  )
  return (
    <SheetDrawer
      fighter={fighter}
      trigger={
        <button
          type="button"
          data-pile={`hand-${seat}`}
          data-holds={foe ? handCount : undefined}
          data-draws={`seat-${seat}`}
          data-voice={name}
          aria-label={t(
            `${name}: ${plainName(fighter)}, ${life} life. Show abilities`,
            `${name}: ${plainName(fighter)}, ${life} Leben. Fähigkeiten zeigen`,
          )}
          className={cn(
            'relative grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 rounded-card p-2 text-left transition-[filter] duration-150 hover:brightness-110',
            mat === 'wide' ? 'min-h-0 grid-rows-[minmax(0,1fr)_auto_auto]' : 'col-span-2',
            active ? 'bg-paper text-ink [&_[role=meter]]:bg-ink/60' : 'bg-panel',
          )}
        >
          {hurt && !foe && <HitFlash key={woundCount} />}
          {struck && (
            <SeatGlow key={JSON.stringify(events)} n={struck.n} stopped={struck.type === 'ward'} />
          )}
          <span
            key={`${woundCount} ${happened('fire') ? events.length : 0}`}
            className={cn(
              'relative w-22 overflow-hidden rounded-card',
              mat === 'wide' ? 'min-h-0' : cn('row-span-3', tight ? 'h-20' : 'h-24'),
              foe ? 'bg-night' : 'bg-light',
              hurt ? 'animate-recoil' : happened('fire') && 'animate-lunge',
            )}
          >
            <img
              src={`/art/duels/${hero}${foe ? '-dark' : ''}.webp`}
              alt=""
              className={cn(
                'absolute max-w-none',
                foe
                  ? 'inset-0 size-full object-cover object-[60%_30%]'
                  : 'top-0 left-1/2 w-[125%] -translate-x-1/2',
              )}
            />
          </span>
          <span
            className={cn(
              'flex min-w-0 gap-0.5 text-base leading-tight',
              mat === 'wide' ? 'flex-col' : 'flex-wrap items-baseline gap-x-3',
            )}
          >
            <strong className="truncate text-lg leading-tight">
              {online ? name : `${name}, offline`}
            </strong>
            <span className="truncate">{plainName(fighter)}</span>
            {level > 0 && <span>{t(`Level ${level}`, `Stufe ${level}`)}</span>}
            <span
              className={cn(
                'flex flex-wrap gap-x-3 gap-y-0.5 text-lg leading-none font-bold lining-nums',
                mat === 'wide' ? 'mt-auto' : 'ml-auto',
              )}
            >
              <Count Icon={Heart} n={life} label={t('life', 'Leben')} />
              <Count Icon={Droplet} n={woundCount} label={t('wounds', 'Wunden')} />
              <Count Icon={Hand} n={handCount} label={t('cards in hand', 'Karten auf der Hand')} />
              {savings && (
                <Count
                  Icon={TrendingUp}
                  n={`${savings.has}/${savings.goal}`}
                  label={t('saved for the next level', 'gespart für die nächste Stufe')}
                />
              )}
            </span>
          </span>
          <Pile
            game="duels"
            name={`seat-${seat}`}
            empty={deckCount === 0}
            className={cn(
              'aspect-[5/7] self-start',
              mat === 'wide' ? 'h-20 max-h-full' : cn('row-span-3', tight ? 'h-20' : 'h-24'),
            )}
          />
          <span className={cn(mat === 'wide' ? 'col-span-3' : 'col-start-2')}>
            {shown && shown.length > 0 ? (
              <span
                role="img"
                aria-label={t(
                  `Open hand: ${shown.map(cardName).join(', ')}`,
                  `Offene Hand: ${shown.map(cardName).join(', ')}`,
                )}
                className="flex gap-0.5"
              >
                {sorted(shown).map((card) => (
                  <Strip
                    key={card.id}
                    card={card}
                    className="outline-1 -outline-offset-1 outline-ink/40"
                  />
                ))}
              </span>
            ) : (
              <Meter value={life} max={DECK} label={t(`${name}: life`, `${name}: Leben`)} />
            )}
          </span>
          {ward && (
            <span
              className={cn(
                'flex gap-1.5 text-base leading-[1.15]',
                mat === 'wide' ? 'col-span-3' : 'col-start-2',
              )}
            >
              <Shield className="mt-px size-4.5 shrink-0" aria-hidden="true" />
              {wardText(ward)}
            </span>
          )}
        </button>
      }
    />
  )
}

function FighterBar({
  fighter,
  name,
  active,
  online,
  foe = false,
  events,
  seat,
  shown,
}: {
  fighter: DuelsFighter
  name: string
  active: boolean
  online: boolean
  foe?: boolean
  events: readonly DuelsEvent[]
  seat: number
  /** The open hand of a Nemesis. */
  shown?: readonly Card[]
}) {
  const savings = savingsOf(fighter)
  const { hero, level, woundCount, handCount, deckCount } = fighter
  const life = lifeOf(fighter)
  const happened = (type: DuelsEvent['type']) =>
    events.some((event) => event.type === type && event.seat === seat)
  const hurt = happened('hit')
  const struck = events.findLast(
    (event) => event.seat === seat && event.type === (hurt ? 'hit' : 'ward'),
  )
  return (
    <SheetDrawer
      fighter={fighter}
      trigger={
        <button
          type="button"
          data-pile={`hand-${seat}`}
          data-holds={foe ? handCount : undefined}
          data-draws={`seat-${seat}`}
          data-voice={name}
          aria-label={t(
            `${name}: ${plainName(fighter)}, ${life} life. Show abilities`,
            `${name}: ${plainName(fighter)}, ${life} Leben. Fähigkeiten zeigen`,
          )}
          className={cn(
            'relative mx-3 mb-2 flex h-17 shrink-0 items-stretch gap-2.5 rounded-card pr-2 text-left short:h-11 short:gap-1.5',
            active ? 'bg-paper text-ink' : 'bg-panel',
          )}
        >
          {hurt && !foe && <HitFlash key={woundCount} />}
          {struck && (
            <SeatGlow key={JSON.stringify(events)} n={struck.n} stopped={struck.type === 'ward'} />
          )}
          <span
            key={`${woundCount} ${happened('fire') ? events.length : 0}`}
            className={cn(
              'relative w-14 shrink-0 overflow-hidden rounded-card short:w-11',
              foe ? 'bg-night' : 'bg-light',
              hurt ? 'animate-recoil' : happened('fire') && 'animate-lunge',
            )}
          >
            <img
              src={`/art/duels/${hero}${foe ? '-dark' : ''}.webp`}
              alt=""
              className={cn(
                'absolute max-w-none',
                foe
                  ? 'inset-0 size-full object-cover object-[60%_30%]'
                  : 'top-0 left-1/2 w-[125%] -translate-x-1/2',
              )}
            />
          </span>
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 text-base leading-tight short:grid short:grid-cols-[minmax(0,1fr)_auto] short:content-center short:items-center">
            <span className="flex items-baseline gap-2 short:gap-1">
              <strong className="truncate">{online ? name : `${name}, offline`}</strong>
              <span className="truncate text-sm">
                <span className="short:hidden">
                  {plainName(fighter)}
                  {level > 0 && ', '}
                </span>
                {level > 0 && t(`level ${level}`, `Stufe ${level}`)}
              </span>
            </span>
            <span
              className={cn(
                'block short:order-last short:col-span-2',
                active && '[&_[role=meter]]:bg-ink/60',
              )}
            >
              {shown && shown.length > 0 ? (
                <span
                  role="img"
                  aria-label={t(
                    `Open hand: ${shown.map(cardName).join(', ')}`,
                    `Offene Hand: ${shown.map(cardName).join(', ')}`,
                  )}
                  className="flex gap-0.5"
                >
                  {sorted(shown).map((card) => (
                    <Strip
                      key={card.id}
                      card={card}
                      // The bar is as light as the cards while it is active.
                      className={cn(
                        'outline-1 -outline-offset-1 outline-ink/40',
                        shown.length > 5 && 'px-0.5 text-sm',
                      )}
                    />
                  ))}
                </span>
              ) : (
                <Meter value={life} max={DECK} label={t(`${name}: life`, `${name}: Leben`)} />
              )}
            </span>
            <span className="flex gap-3 text-sm leading-none font-bold lining-nums short:gap-1.5">
              <Count Icon={Heart} n={life} label={t('life', 'Leben')} />
              <Count Icon={Droplet} n={woundCount} label={t('wounds', 'Wunden')} />
              {!shown?.length && (
                <Count
                  Icon={Hand}
                  n={handCount}
                  label={t('cards in hand', 'Karten auf der Hand')}
                />
              )}
              {savings && savings.has > 0 && (
                <Count
                  Icon={TrendingUp}
                  n={`${savings.has}/${savings.goal}`}
                  label={t('saved for the next level', 'gespart für die nächste Stufe')}
                />
              )}
            </span>
          </span>
          <Pile
            game="duels"
            name={`seat-${seat}`}
            empty={deckCount === 0}
            className="my-auto h-12 w-8.5 short:h-9 short:w-6.5"
          />
        </button>
      }
    />
  )
}
function Count({ Icon, n, label }: { Icon: typeof Heart; n: number | string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 short:gap-0.5">
      <Icon className="size-4" aria-label={label} /> {n}
    </span>
  )
}

/** What has just happened, in one or two short sentences. */
export function newsOf(view: DuelsView, nameOf: (seat: number) => string): string {
  const { events, mine, theirs, me } = view
  const lines = events.flatMap(({ type, seat, n, slot, cards }): string[] => {
    const name = nameOf(seat)
    const sheet = seat === me ? mine : theirs
    switch (type) {
      case 'fire':
        return slot === null
          ? []
          : [
              t(
                `${does(name, 'use')} ${abilityOf(sheet, slot).name}.`,
                `${tut(name, 'nutzt', 'nutzt')} ${abilityOf(sheet, slot).name}.`,
              ),
            ]
      case 'hit':
        return [
          t(`${does(name, 'take')} ${n} damage.`, `${tut(name, 'nimmst', 'nimmt')} ${n} Schaden.`),
        ]
      case 'ward':
        return [t(`${does(name, 'stop')} ${n}.`, `${tut(name, 'wehrst', 'wehrt')} ${n} ab.`)]
      case 'spoil':
        return [
          t(
            `${does(name, 'lose')} ${cardsText(n)}.`,
            `${tut(name, 'verlierst', 'verliert')} ${cardsText(n)}.`,
          ),
        ]
      case 'save':
        return [
          t(
            `${does(name, 'save')} ${cardsText(n)} for a level.`,
            `${tut(name, 'sparst', 'spart')} ${cardsText(n)} für eine Stufe.`,
          ),
        ]
      case 'level':
        return [
          t(
            `${does(name, 'reach')} level ${n}.`,
            `${tut(name, 'erreichst', 'erreicht')} Stufe ${n}.`,
          ),
        ]
      case 'item': {
        const suit = cards[0]?.suit
        return suit
          ? [
              t(
                `${does(name, 'use')} a ${ITEM()[ITEM_OF[suit]].toLowerCase()}.`,
                `${tut(name, 'nutzt', 'nutzt')} ${suit === 'clubs' ? 'eine' : 'einen'} ${ITEM()[ITEM_OF[suit]]}.`,
              ),
            ]
          : []
      }
      case 'reveal':
        return [
          t(`${does(name, 'show')} all cards.`, `${tut(name, 'zeigst', 'zeigt')} alle Karten.`),
        ]
      default:
        return []
    }
  })
  return (lines.length > 0 ? lines : events.flatMap(quietNews(view, nameOf))).slice(-2).join(' ')
}

/** What is only worth a word when nothing else happened. */
const quietNews =
  ({ mine, theirs, me }: DuelsView, nameOf: (seat: number) => string) =>
  ({ type, seat, n, slot }: DuelsView['events'][number]): string[] => {
    const name = nameOf(seat)
    const sheet = seat === me ? mine : theirs
    switch (type) {
      case 'add':
        return slot === null || !sheet.hero
          ? []
          : [
              t(
                `${does(name, 'add')} ${cardsText(n)} to ${abilityOf(sheet, slot).name}.`,
                `${tut(name, 'legst', 'legt')} ${cardsText(n)} an ${abilityOf(sheet, slot).name}.`,
              ),
            ]
      case 'heal':
      case 'mend':
        return [
          t(
            `${does(name, 'heal')} ${cardsText(n)}.`,
            `${tut(name, 'heilst', 'heilt')} ${cardsText(n)}.`,
          ),
        ]
      case 'draw':
        return [
          t(
            `${does(name, 'draw')} ${cardsText(n)}.`,
            `${tut(name, 'ziehst', 'zieht')} ${cardsText(n)}.`,
          ),
        ]
      case 'pick':
        // The Nemesis does not choose, you do.
        if (sheet.nemesis) return []
        return [t(`${does(name, 'choose')} a hero.`, `${tut(name, 'wählst', 'wählt')} eine Figur.`)]
      default:
        return []
    }
  }
