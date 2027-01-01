import { cn } from 'cn'
import { Check } from 'lucide-react'
import { useState } from 'react'

import { CardButton } from '#/components/card-button'
import { CardFace } from '#/components/card-face'
import { Deck, Pile } from '#/components/deck'
import { Hero } from '#/components/ending'
import { ActionPanel } from '#/components/game-frame'
import { SUIT_GLOW, SUIT_INK, SuitShape } from '#/components/suit-shape'
import { Button } from '#/components/ui/button'
import { cardName, newSeed, SUITS, suitName, type Card, type Suit } from '#/games/cards'
import { emissaryCues } from '#/games/cues'
import {
  createEmissary,
  goalOf,
  helpBlocked,
  isPlayable,
  KINGDOMS,
  playEmissary,
  scoreOf,
  trumpOf,
  wins,
  type EmissaryAction,
  type EmissaryState,
  type Helper,
} from '#/games/emissary'
import { emissaryTale } from '#/games/tales'
import { useCoach } from '#/lib/coach'
import { spoken, t } from '#/lib/language'
import { travels } from '#/lib/motion'
import { useRounds } from '#/lib/use-rounds'

import { SoloEnding, SoloFrame, useSolo, type SoloRules } from './solo'

const RULES: SoloRules<EmissaryState, EmissaryAction> = {
  create: () => createEmissary(newSeed()),
  play: playEmissary,
  isFresh: ({ at, won, deck }) => at === null && won.length === 0 && deck.length === 24,
  endOf: (state) =>
    state.phase === 'playing' ? null : { won: state.phase === 'won', score: scoreOf(state) },
  cues: emissaryCues,
  tell: emissaryTale,
}

const HELP = spoken((): Record<Suit, { short: string; long: string }> => ({
  clubs: {
    short: t('Draw per club', 'Pro Kreuz 1'),
    long: t(
      'Draw one card for each club in your hand.',
      'Zieh für jedes Kreuz auf deiner Hand eine Karte.',
    ),
  },
  diamonds: {
    short: t('Trade two', '2 tauschen'),
    long: t('Draw two cards, then throw two away.', 'Zieh zwei Karten, dann wirf zwei ab.'),
  },
  hearts: {
    short: t('Drop trumps', 'Trumpf weg'),
    long: t('Throw away every trump in your hand.', 'Wirf jeden Trumpf aus deiner Hand ab.'),
  },
  spades: {
    short: t('Swap ruler', 'Hof tauschen'),
    long: t(
      'Swap this ruler with one you have not visited yet.',
      'Tausche diesen Herrscher gegen einen, den du noch nicht besucht hast.',
    ),
  },
}))
/** The same in German, where the plural has its own form. */
const mal = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`
const times = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function EmissaryGame() {
  const [round, restart] = useRounds('emissary')
  return <Journey key={round} onRestart={restart} />
}

function Journey({ onRestart }: { onRestart: () => void }) {
  const { state, final, dealt, end, act, replay } = useSolo('emissary', RULES)
  const [ids, setIds] = useState<string[]>([])
  const [place, setPlace] = useState<number | null>(null)
  const coached = useCoach() !== null
  /** Spades: the helper waits until another ruler is chosen. */
  const [helper, setHelper] = useState<Helper | null>(null)
  const chosen = state.hand.filter((card) => ids.includes(card.id))
  const { topic } = state
  /** The last move was an answer, so its debate is worth a look. */
  const answered =
    state.last !== null &&
    replay.before !== null &&
    JSON.stringify(replay.before.last) !== JSON.stringify(state.last)
  const trump = trumpOf(state)
  const swaps = helper !== null && suitOf(state, helper) === 'spades'

  function play(action: EmissaryAction) {
    if (!act(action)) return
    setIds([])
    setPlace(null)
    setHelper(null)
  }
  function toggle(card: Card) {
    const next = chosen.includes(card)
      ? ids.filter((id) => id !== card.id)
      : state.discarding
        ? [...chosen.slice(-1).map((c) => c.id), card.id]
        : [card.id]
    setIds(next)
  }

  return (
    <SoloFrame game="emissary" what="journey" over={!!end} replay={replay} onRestart={onRestart}>
      <ol
        aria-label={t('Kingdoms', 'Königreiche')}
        className="grid h-21 shrink-0 card-row grid-cols-8 gap-1.5 px-3 [--fit:4.5rem] wide:h-29 wide:gap-3 tight:wide:h-24"
      >
        {state.rulers.map((ruler, i) => {
          const won = state.won.includes(i)
          const spent = state.spent.includes(i)
          const here = state.at === i
          const asked = helper !== null && 'place' in helper && helper.place === i
          const helps =
            won && !spent && !helpBlocked(state) && (ruler.suit !== 'spades' || canSwap(state))
          const open =
            !end &&
            // A ruler who was asked can be tapped again to think better of it.
            (asked || (swaps ? !won && !here : state.at === null ? !won : helps))
          return (
            <li key={ruler.id} className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)]">
              <span className="text-center text-base leading-5 font-extrabold lining-nums">
                {goalOf(i)}
              </span>
              <button
                type="button"
                disabled={!open}
                aria-pressed={place === i}
                aria-label={t(
                  `${cardName(ruler)}, wants ${times(goalOf(i), 'win')}${won ? (spent ? ', has helped' : ', supports you') : ''}`,
                  `${cardName(ruler)}, will ${mal(goalOf(i), 'Sieg', 'Siege')}${won ? (spent ? ', hat geholfen' : ', steht dir bei') : ''}`,
                )}
                onClick={() => {
                  setPlace(asked || place === i ? null : i)
                  if (won) setHelper(asked ? null : { place: i })
                }}
                className={cn(
                  'relative card-place min-h-0 self-start rounded-sm outline-light transition-[translate,opacity] duration-200',
                  (place === i || asked || here) && 'translate-y-1 outline-3',
                  spent && 'opacity-40',
                )}
              >
                <span style={travels(ruler.id)} className="block size-full">
                  <CardFace card={ruler} game="emissary" />
                </span>
                {won && (
                  <Check
                    aria-hidden="true"
                    className="absolute -right-1 -bottom-1 size-4.5 rounded-full bg-light p-0.5 text-ink"
                  />
                )}
              </button>
            </li>
          )
        })}
      </ol>

      <Court state={state} place={place} answered={answered} dealt={dealt} />

      <Advisors
        state={state}
        over={!!end}
        helper={helper}
        onChoose={(from) => {
          setHelper(
            helper && suitOf(state, helper) === suitOf(state, from) && !('place' in helper)
              ? null
              : from,
          )
          setPlace(null)
        }}
      />

      <div
        style={{
          '--half': Math.max(4, Math.ceil(state.hand.length / 2)),
          '--all': Math.max(4, state.hand.length),
        }}
        className={cn(
          'relative grid min-h-0 flex-1 card-row auto-rows-fr grid-cols-[repeat(var(--half),minmax(0,1fr))] gap-2 px-3 pt-4 pb-3 short:grid-cols-[repeat(var(--all),minmax(0,1fr))] short:gap-1 [--fit:8rem]',
          // Below the coach there is only room for one row on a taller screen too.
          coached && 'tight:grid-cols-[repeat(var(--all),minmax(0,1fr))] tight:gap-1',
        )}
      >
        {!dealt && <Deck game="emissary" />}
        {(dealt ? state.hand : [])
          .toSorted((a, b) => (a.suit ?? '').localeCompare(b.suit ?? '') || a.rank - b.rank)
          .map((card) => (
            <CardButton
              key={card.id}
              card={card}
              game="emissary"
              chosen={chosen.includes(card)}
              dim={!!topic && !isPlayable(state, card)}
              disabled={!!end || (!topic && !state.discarding)}
              onClick={() => toggle(card)}
              className="card-place"
            >
              {card.suit === trump && (
                // In a single row the word is wider than a card, so there it is only a bar.
                <span
                  className={cn(
                    'absolute inset-x-0 -bottom-1.5 mx-auto w-fit overflow-hidden rounded-sm bg-light px-1 text-xs leading-4 font-extrabold text-ink short:h-1.5 short:w-full short:text-transparent',
                    coached && 'tight:h-1.5 tight:w-full tight:text-transparent',
                  )}
                >
                  {t('Trump', 'Trumpf')}
                </span>
              )}
            </CardButton>
          ))}
      </div>

      {end ? (
        <EmissaryEnding state={final} won={end.won} onRestart={onRestart} />
      ) : (
        <div inert={!dealt} className="contents">
          <Moves state={state} chosen={chosen} place={place} helper={helper} play={play} />
        </div>
      )}
    </SoloFrame>
  )
}

/** At the last court nobody is left to take its place. */
const canSwap = (state: EmissaryState) =>
  state.rulers.some((_, i) => i !== state.at && !state.won.includes(i))
const suitOf = (state: EmissaryState, helper: Helper) =>
  'suit' in helper ? helper.suit : state.rulers[helper.place]?.suit

/** The ruler you talk to, what is still to win here, and the last debate. */
function Court({
  state,
  place,
  answered,
  dealt,
}: {
  state: EmissaryState
  place: number | null
  answered: boolean
  dealt: boolean
}) {
  const at = state.at ?? (place !== null && !state.won.includes(place) ? place : null)
  const ruler = at === null ? null : state.rulers[at]
  const { topic, last } = state
  const supporter = state.rulers[state.won.at(-1) ?? -1]
  if (at === null || !ruler)
    return (
      <section className="mt-3 flex h-40 shrink-0 items-center px-5 short:h-28 wide:h-46 tight:wide:h-34">
        <p className="flex-1 text-xl text-balance">
          {t(
            <>
              {supporter?.suit && (
                <strong className="block">The {cardName(supporter)} supports you now.</strong>
              )}
              Look at your hand. Which court could you leave with exactly the wins it wants?
            </>,
            <>
              {supporter?.suit && (
                <strong className="block">{cardName(supporter)} steht dir jetzt bei.</strong>
              )}{' '}
              Schau auf deine Hand. Welchen Hof könntest du mit genau den Siegen verlassen, die er
              will?
            </>,
          )}
        </p>
        {dealt && <Pile game="emissary" empty={false} className="h-20 w-14" />}
      </section>
    )
  const goal = goalOf(at)
  const suit = ruler.suit ?? 'clubs'
  return (
    <section
      aria-label={t('Court', 'Hof')}
      className="mt-3 flex h-40 shrink-0 gap-3 px-4 short:h-28 wide:h-46 tight:wide:h-34"
    >
      <div className="aspect-[5/7] h-full">
        <CardFace
          key={ruler.id}
          card={ruler}
          game="emissary"
          className="animate-lift-up shadow-lift"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <p className="flex items-center gap-2 text-lg leading-tight font-bold">
          <SuitShape suit={suit} className={cn('w-7', SUIT_GLOW[suit])} />
          {t(`${suitName(suit)} are trump`, `${suitName(suit)} ist Trumpf`)}
        </p>
        <div>
          <p className="text-lg leading-tight">
            <strong className="font-display text-3xl font-normal lining-nums">
              {state.scored.length}
            </strong>{' '}
            {t(`of ${times(goal, 'win')}`, `von ${mal(goal, 'Sieg', 'Siegen')}`)}
          </p>
          <span aria-hidden="true" className="mt-1 flex gap-1">
            {Array.from({ length: Math.max(goal, state.scored.length) }, (_, i) => (
              <span
                // oxlint-disable-next-line react/no-array-index-key
                key={i}
                className={cn(
                  'h-2.5 min-w-1 flex-1 rounded-xs',
                  i >= goal ? 'bg-danger' : i < state.scored.length ? 'bg-light' : 'bg-black/50',
                )}
              />
            ))}
          </span>
          <p className="mt-2 flex items-center gap-2 text-base leading-none text-paper-dim">
            {dealt && (
              <Pile game="emissary" empty={state.deck.length === 0} className="-my-1 h-7 w-5" />
            )}
            {t(`${state.deck.length} in the deck`, `${state.deck.length} im Deck`)}
          </p>
        </div>
      </div>
      <div className="flex h-full w-20 shrink-0 flex-col items-center justify-end gap-1.5">
        {topic ? (
          <>
            <span className="text-base leading-4">{t('Topic', 'Thema')}</span>
            <span
              key={topic.id}
              data-card={topic.id}
              style={travels(topic.id)}
              className="aspect-[5/7] w-full"
            >
              <CardFace card={topic} game="emissary" className="shadow-lift" />
            </span>
          </>
        ) : last && answered ? (
          <>
            <span
              className={cn(
                'text-base leading-4 font-extrabold',
                last.won ? 'text-light' : 'text-glow-hearts',
              )}
            >
              {last.won ? t('Won', 'Gewonnen') : t('Lost', 'Verloren')}
            </span>
            <span className="relative aspect-[5/7] w-full">
              <span
                style={travels(last.topic.id)}
                className="absolute inset-0 origin-bottom-left -rotate-8"
              >
                <CardFace card={last.topic} game="emissary" />
              </span>
              <span
                style={travels(last.answer.id)}
                className={cn(
                  'absolute inset-0 translate-x-2 rotate-6',
                  !last.won && 'brightness-60',
                )}
              >
                <CardFace card={last.answer} game="emissary" className="shadow-lift" />
              </span>
            </span>
          </>
        ) : null}
      </div>
    </section>
  )
}

function Advisors({
  state,
  over,
  helper,
  onChoose,
}: {
  state: EmissaryState
  over: boolean
  helper: Helper | null
  onChoose: (helper: Helper) => void
}) {
  // The coach explains them, and on short screens the hand needs the room.
  const coached = useCoach() !== null
  return (
    <div
      role="group"
      aria-label={t('Advisors', 'Berater')}
      className="mt-3 grid shrink-0 grid-cols-4 gap-2 px-3"
    >
      {SUITS.map((suit) => {
        const tired = state.tired.includes(suit)
        const chosen = helper !== null && 'suit' in helper && helper.suit === suit
        return (
          <Button
            key={suit}
            size="small"
            variant={chosen ? 'glow' : 'quiet'}
            aria-pressed={chosen}
            disabled={
              tired || over || !!helpBlocked(state) || (suit === 'spades' && !canSwap(state))
            }
            aria-label={t(
              `${suitName(suit)} advisor: ${HELP()[suit].long}`,
              `Berater ${suitName(suit)}: ${HELP()[suit].long}`,
            )}
            onClick={() => onChoose({ suit })}
          >
            <span className="grid justify-items-center gap-0.5 text-sm leading-tight">
              <SuitShape
                suit={suit}
                className={cn('size-5', chosen ? SUIT_INK[suit] : SUIT_GLOW[suit])}
              />
              <span className={cn(coached && 'tight:hidden')}>
                {tired ? t('Has helped', 'Hat geholfen') : HELP()[suit].short}
              </span>
            </span>
          </Button>
        )
      })}
    </div>
  )
}

function Moves({
  state,
  chosen,
  place,
  helper,
  play,
}: {
  state: EmissaryState
  chosen: Card[]
  place: number | null
  helper: Helper | null
  play: (action: EmissaryAction) => void
}) {
  const { topic } = state
  const [card] = chosen
  if (helper && !helpBlocked(state)) {
    const suit = suitOf(state, helper) ?? 'clubs'
    const needsRuler = suit === 'spades'
    const target = place !== null && !state.won.includes(place) ? place : null
    const other = target === null ? null : state.rulers[target]
    const forGood = 'place' in helper
    return (
      <ActionPanel
        hint={
          needsRuler && !other
            ? t(
                'Tap the ruler above who should come here instead.',
                'Tippe oben den Herrscher an, der stattdessen hierherkommen soll.',
              )
            : needsRuler && other
              ? t(
                  `The ${cardName(other)} takes this seat. ${suitName(other.suit ?? 'clubs')} become trump.`,
                  `${cardName(other)} nimmt diesen Platz ein. ${suitName(other.suit ?? 'clubs')} wird Trumpf.`,
                )
              : `${HELP()[suit].long}${forGood ? t(' This ruler helps only once.', ' Dieser Herrscher hilft nur einmal.') : ''}`
        }
      >
        <Button
          disabled={needsRuler && target === null}
          onClick={() =>
            play({
              type: 'help',
              from: helper,
              ...(target === null ? {} : { swapWith: target }),
            })
          }
        >
          {t('Ask for help', 'Um Hilfe bitten')}
        </Button>
      </ActionPanel>
    )
  }
  if (state.at === null) {
    const ruler = place === null ? null : state.rulers[place]
    return (
      <ActionPanel
        hint={
          ruler && place !== null
            ? t(
                `Win exactly ${goalOf(place)} of ${state.hand.length} debates.`,
                `Gewinne genau ${goalOf(place)} von ${state.hand.length} Debatten.`,
              )
            : t(
                'Tap a ruler above. The number is what they want.',
                'Tippe oben einen Herrscher an. Die Zahl ist, was er will.',
              )
        }
      >
        <Button
          disabled={place === null}
          onClick={() => place !== null && play({ type: 'visit', place })}
        >
          {ruler
            ? t(`Visit the ${cardName(ruler)}`, `${cardName(ruler)} besuchen`)
            : t('Choose a court', 'Wähle einen Hof')}
        </Button>
      </ActionPanel>
    )
  }
  if (state.discarding) {
    const need = Math.min(2, state.hand.length)
    return (
      <ActionPanel hint={t('Choose two cards to throw away.', 'Wähle zwei Karten zum Abwerfen.')}>
        <Button
          disabled={chosen.length !== need}
          onClick={() => play({ type: 'discard', cardIds: chosen.map((c) => c.id) })}
        >
          {t(
            <>
              Throw away {chosen.length} of {need}
            </>,
            <>
              {chosen.length} von {need} abwerfen
            </>,
          )}
        </Button>
      </ActionPanel>
    )
  }
  if (!topic) {
    const missing = goalOf(state.at) - state.scored.length
    const lost = missing < 0 || missing > state.hand.length
    return (
      <ActionPanel
        hint={
          lost
            ? missing < 0
              ? t(
                  'Too many wins. This court can no longer be won over.',
                  'Zu viele Siege. Dieser Hof ist nicht mehr zu gewinnen.',
                )
              : t(
                  'Not enough debates left. Ask someone for more cards.',
                  'Zu wenige Debatten übrig. Bitte jemanden um mehr Karten.',
                )
            : missing === 0
              ? t('From here on, lose every debate.', 'Verliere ab jetzt jede Debatte.')
              : missing === state.hand.length
                ? t('From here on, win every debate.', 'Gewinne ab jetzt jede Debatte.')
                : t(
                    `${times(missing, 'more win')} with ${times(state.hand.length, 'card')}.`,
                    `Noch ${mal(missing, 'Sieg', 'Siege')} mit ${mal(state.hand.length, 'Karte', 'Karten')}.`,
                  )
        }
      >
        <Button onClick={() => play({ type: 'listen' })}>
          {t('Hear the next topic', 'Nächstes Thema hören')}
        </Button>
      </ActionPanel>
    )
  }
  const playable = card && isPlayable(state, card)
  return (
    <ActionPanel
      hint={
        !card
          ? t(
              `The topic is the ${cardName(topic)}. Answer with the same suit if you can.`,
              `Das Thema ist ${cardName(topic)}. Antworte mit derselben Farbe, wenn du kannst.`,
            )
          : !playable
            ? t(
                `You have to answer with ${suitName(topic.suit ?? 'clubs')}.`,
                `Du musst mit ${suitName(topic.suit ?? 'clubs')} antworten.`,
              )
            : t(
                `The ${cardName(card)} ${wins(topic, card, trumpOf(state)) ? 'wins' : 'loses'} this debate.`,
                `${cardName(card)} ${wins(topic, card, trumpOf(state)) ? 'gewinnt' : 'verliert'} diese Debatte.`,
              )
      }
    >
      <Button
        disabled={!playable}
        onClick={() => card && play({ type: 'answer', cardId: card.id })}
      >
        {playable
          ? wins(topic, card, trumpOf(state))
            ? t('Answer and win', 'Antworten und gewinnen')
            : t('Answer and lose', 'Antworten und verlieren')
          : t('Choose an answer', 'Wähle eine Antwort')}
      </Button>
    </ActionPanel>
  )
}

function EmissaryEnding({
  state,
  won,
  onRestart,
}: {
  state: EmissaryState
  won: boolean
  onRestart: () => void
}) {
  const ruler = state.rulers[state.at ?? 0]
  const goal = goalOf(state.at ?? 0)
  return (
    <SoloEnding
      what="journey"
      onRestart={onRestart}
      won={won}
      title={
        won
          ? t('Peace at eight courts', 'Frieden an acht Höfen')
          : t('You are sent away', 'Du wirst fortgeschickt')
      }
      last={
        won
          ? t('The last ruler nods.', 'Der letzte Herrscher nickt.')
          : // With cards in the hand, the court only ends when no topic is left.
            state.hand.length > 0
            ? t(
                'No card is left to talk about.',
                'Es gibt keine Karte mehr, über die ihr reden könnt.',
              )
            : t(
                `${times(state.scored.length, 'win')}, but the court wanted ${goal}.`,
                `${mal(state.scored.length, 'Sieg', 'Siege')}, aber der Hof wollte ${goal}.`,
              )
      }
      hero={
        ruler && (
          <Hero won={won}>
            <CardFace card={ruler} game="emissary" className="shadow-lift" />
          </Hero>
        )
      }
    >
      <p>
        {won
          ? t(
              `Score ${scoreOf(state)} of ${KINGDOMS * 2}. Every ruler you had to ask costs one point.`,
              `${scoreOf(state)} von ${KINGDOMS * 2} Punkten. Jeder Herrscher, den du bitten musstest, kostet einen Punkt.`,
            )
          : t(
              `${times(state.won.length, 'kingdom')} of ${KINGDOMS} supported you.`,
              `${state.won.length} von ${KINGDOMS} Königreichen standen dir bei.`,
            )}
      </p>
    </SoloEnding>
  )
}
