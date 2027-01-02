import { cn } from 'cn'
import { useState } from 'react'

import { CardBack, CardFace, TurnedCard, useTurning } from '#/components/card-face'
import { Deck, Pile } from '#/components/deck'
import { ActionPanel } from '#/components/game-frame'
import { Button } from '#/components/ui/button'
import { cardName, rankName, newSeed, type Card } from '#/games/cards'
import { deadCues } from '#/games/cues'
import {
  createDead,
  doorOf,
  killBlocked,
  killed,
  lineOf,
  pilesFor,
  playDead,
  supportFor,
  topOf,
  victims,
  ZOMBIES,
  type DeadAction,
  type DeadState,
} from '#/games/dead'
import { deadTale } from '#/games/tales'
import { useCoach } from '#/lib/coach'
import { t } from '#/lib/language'
import { travels } from '#/lib/motion'
import { getProfile, updateProfile } from '#/lib/profile'
import { useRounds } from '#/lib/use-rounds'

import { SoloEnding, SoloFrame, useSolo, type SoloRules } from './solo'

const RULES: SoloRules<DeadState, DeadAction> = {
  create: () => createDead(newSeed(), getProfile().jokers),
  play: playDead,
  isFresh: ({ zombies }) => zombies.every(({ open }) => !open),
  endOf: (state) =>
    state.phase === 'playing'
      ? null
      : { won: state.phase === 'won', score: state.phase === 'won' ? state.deck.length : null },
  cues: deadCues,
  tell: deadTale,
}

/** Where each zombie stands in the field of five by five. The cabin fills the middle. */
const placeOf = (zombie: number) => {
  const along = (zombie % 3) + 2
  return zombie < 3
    ? { gridRow: 1, gridColumn: along }
    : zombie < 6
      ? { gridRow: along, gridColumn: 5 }
      : zombie < 9
        ? { gridRow: 5, gridColumn: along }
        : { gridRow: along, gridColumn: 1 }
}
const nameOf = (card: Card) => (card.suit ? cardName(card) : 'Joker')

export function DeadGame() {
  const [round, restart] = useRounds('dead')
  return <Night key={round} onRestart={restart} />
}

function Night({ onRestart }: { onRestart: () => void }) {
  const { state, final, dealt, end, act, replay } = useSolo('dead', RULES)
  const [pile, setPile] = useState<number | null>(null)
  const [zombie, setZombie] = useState<number | null>(null)
  const fitting = state.step === 'play' && state.drawn ? pilesFor(state, state.drawn) : []
  const targets =
    state.step === 'kill' ? victims(state) : pile === null ? [] : targetsAt(state, pile)
  /** The three piles in front of the zombie that is looked at. */
  const line = zombie === null ? [] : lineOf(zombie)
  const target = zombie !== null && targets.includes(zombie) ? zombie : (targets[0] ?? null)

  const selected = state.step === 'kill' ? target : zombie

  function play(action: DeadAction) {
    if (!act(action)) return
    setPile(null)
    setZombie(null)
  }

  return (
    <SoloFrame game="dead" what="night" over={!!end} replay={replay} onRestart={onRestart}>
      <div className="relative grid min-h-0 flex-1 grid-cols-5 grid-rows-5 gap-1.5 px-3 pb-6">
        <p className="flex flex-col items-center justify-center text-center text-sm leading-tight">
          {dealt && (
            <Pile
              game="dead"
              empty={state.deck.length === 0}
              className="mb-1.5 h-11 w-8 short:h-8 short:w-6"
            />
          )}
          {t(`${state.deck.length} left`, `noch ${state.deck.length}`)}
        </p>
        <p
          style={{ gridColumn: 5, gridRow: 1 }}
          className="flex flex-col items-center justify-center text-center text-sm leading-tight"
        >
          <strong className="font-display text-3xl leading-none font-normal lining-nums">
            {killed(state)}
          </strong>
          {t(`of ${ZOMBIES} down`, `von ${ZOMBIES}`)}
        </p>
        {state.zombies.map(({ card, open, dead }, i) => (
          <button
            key={card.id}
            type="button"
            data-spot={`zombie-${i}`}
            style={placeOf(i)}
            disabled={
              !!end ||
              dead ||
              (!open && state.step !== 'reveal') ||
              (state.step === 'kill' && !targets.includes(i))
            }
            aria-pressed={selected === i}
            aria-label={
              dead
                ? t('Beaten zombie', 'Besiegter Zombie')
                : open
                  ? nameOf(card)
                  : t('Zombie, face down', 'Zombie, verdeckt')
            }
            onClick={() =>
              open ? setZombie(zombie === i ? null : i) : play({ type: 'reveal', zombie: i })
            }
            className={cn(
              'relative card-place min-h-0 min-w-0 rounded-card',
              !open && state.step === 'reveal' && !end && 'animate-beckon text-accent',
              selected === i
                ? 'z-10 outline-4 outline-light'
                : targets.includes(i) && 'z-10 outline-3 outline-danger',
            )}
          >
            {!dead && <Zombie card={card} open={open} />}
          </button>
        ))}
        <div className="col-[2/5] row-[2/5] -m-0.5 rounded-card bg-mid/45" />
        {state.cabin.map((cards, i) => {
          const card = topOf(cards)
          const fits = fitting.includes(i)
          return (
            <button
              // The nine places of the cabin never move.
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              type="button"
              style={{ gridRow: Math.floor(i / 3) + 2, gridColumn: (i % 3) + 2 }}
              disabled={!!end || !fits}
              aria-pressed={pile === i}
              aria-label={t(
                `${nameOf(card)}, pile of ${cards.length}`,
                `${nameOf(card)}, Stapel aus ${cards.length}`,
              )}
              onClick={() => {
                setPile(pile === i ? null : i)
                setZombie(null)
              }}
              className={cn(
                'relative card-place min-h-0 min-w-0 rounded-card transition-[translate] duration-200 ease-paper',
                (line.includes(i) || (target !== null && lineOf(target).includes(i))) &&
                  // Blue, which no card here has, so it never looks like a place to lay a card.
                  'outline-3 outline-[#7fb0ff]',
                fits && 'outline-3 outline-light/70',
                pile === i && 'z-10 -translate-y-1.5 outline-5 outline-light',
              )}
            >
              {cards.length > 1 && (
                <span className="absolute inset-0 translate-y-1 rounded-card bg-paper-dim shadow-paper" />
              )}
              {dealt && (
                <span
                  key={card.id}
                  data-card={card.id}
                  // The next card on this pile covers it.
                  style={travels(card.id, 'still')}
                  className={cn(
                    'relative block size-full transition-[filter] duration-200',
                    state.step === 'play' && !fits && !line.includes(i) && 'brightness-60',
                  )}
                >
                  <CardFace card={card} game="dead" />
                </span>
              )}
            </button>
          )
        })}
        {!dealt && <Deck game="dead" />}
      </div>

      {end ? (
        <DeadEnding state={final} won={end.won} onRestart={onRestart} />
      ) : (
        <div inert={!dealt} className="contents until-dealt">
          <Moves
            state={state}
            pile={pile}
            zombie={zombie}
            target={target}
            multiple={targets.length > 1}
            play={play}
            onRestart={onRestart}
          />
        </div>
      )}
    </SoloFrame>
  )
}

/** The zombies that would fall if the drawn card went on this pile. */
const targetsAt = (state: DeadState, at: number) => victims({ ...state, at })

function Moves({
  state,
  pile,
  zombie,
  target,
  multiple,
  play,
  onRestart,
}: {
  state: DeadState
  pile: number | null
  zombie: number | null
  multiple: boolean
  target: number | null
  play: (action: DeadAction) => void
  onRestart: () => void
}) {
  const coach = useCoach()
  if (state.step === 'reveal') {
    const fresh = !coach && state.zombies.every(({ open }) => !open)
    return (
      <ActionPanel
        hint={
          fresh
            ? t(
                'Turn over any zombie to begin, or choose how many Jokers help you.',
                'Decke zum Start einen Zombie auf, oder wähle, wie viele Joker dir helfen.',
              )
            : zombie === null
              ? t('Turn over the next zombie.', 'Decke den nächsten Zombie auf.')
              : adviceFor(state, zombie)
        }
      >
        {fresh ? (
          [2, 1, 0].map((jokers) => (
            <Button
              key={jokers}
              size="small"
              variant={state.jokers === jokers ? 'glow' : 'quiet'}
              aria-pressed={state.jokers === jokers}
              onClick={() => {
                if (state.jokers === jokers) return
                updateProfile({ jokers })
                onRestart()
              }}
            >
              <span>
                {jokers === 1 ? '1 Joker' : t(`${jokers} Jokers`, `${jokers} Joker`)}
                <span className="block text-sm leading-tight font-medium">
                  {
                    [
                      t('Hardest', 'Am schwersten'),
                      t('Harder', 'Schwerer'),
                      t('Standard', 'Standard'),
                    ][jokers]
                  }
                </span>
              </span>
            </Button>
          ))
        ) : (
          <Button disabled>
            {t(
              <>{state.zombies.filter(({ open }) => !open).length} still hidden</>,
              <>noch {state.zombies.filter(({ open }) => !open).length} verdeckt</>,
            )}
          </Button>
        )}
      </ActionPanel>
    )
  }

  if (state.step === 'kill') {
    const foe = target === null ? null : state.zombies[target]?.card
    return (
      <ActionPanel
        hint={
          foe && target !== null
            ? t(
                `${supportFor(state, target).map(nameOf).join(' and ')} strike the ${nameOf(foe)}.${multiple ? ' Tap the other target to switch.' : ''}`,
                `${supportFor(state, target).map(nameOf).join(' und ')} treffen ${nameOf(foe)}.${multiple ? ' Tippe zum Wechseln aufs andere Ziel.' : ''}`,
              )
            : ''
        }
      >
        <Button variant="quiet" onClick={() => play({ type: 'kill', zombie: null })}>
          {t('Let it stand', 'Stehen lassen')}
        </Button>
        <Button onClick={() => play({ type: 'kill', zombie: target })}>
          {t(
            <>Strike the {foe && ['Jack', 'Queen', 'King'][foe.rank - 11]}</>,
            <>{foe && rankName(foe.rank)} erledigen</>,
          )}
        </Button>
      </ActionPanel>
    )
  }

  const { drawn } = state
  if (!drawn) return null
  const foe = target === null || pile === null ? null : state.zombies[target]?.card
  return (
    <ActionPanel
      aside={
        <span
          key={drawn.id}
          data-card={drawn.id}
          style={travels(drawn.id)}
          className="block size-full"
        >
          <CardFace card={drawn} game="dead" className="shadow-lift" />
        </span>
      }
      hint={
        zombie !== null
          ? adviceFor(state, zombie)
          : pile === null
            ? drawn.suit
              ? t(
                  'Same colour: equal or lower. Other colour: equal or higher.',
                  'Rot auf Rot, Schwarz auf Schwarz: kleiner. Sonst größer. Gleich geht immer.',
                )
              : t('A Joker fits on every pile.', 'Ein Joker passt auf jeden Stapel.')
            : foe
              ? multiple
                ? t(
                    'You can strike one of two zombies.',
                    'Du kannst einen von zwei Zombies treffen.',
                  )
                : t(`You can strike the ${nameOf(foe)}.`, `Du kannst ${nameOf(foe)} treffen.`)
              : t('No zombie falls from here.', 'Von hier fällt kein Zombie.')
      }
    >
      <Button
        disabled={pile === null}
        onClick={() => pile !== null && play({ type: 'play', pile })}
      >
        {pile === null
          ? t('Choose a pile', 'Wähle einen Stapel')
          : t('Play it here', 'Hier ablegen')}
      </Button>
    </ActionPanel>
  )
}

/** What a zombie needs, and how close you are. */
function adviceFor(state: DeadState, zombie: number) {
  const { card } = state.zombies[zombie]!
  const blocked = killBlocked(card, supportFor(state, zombie))
  const door = topOf(state.cabin[doorOf(zombie)]!)
  return (
    blocked ??
    t(
      `Ready to fall. Play a card on the ${nameOf(door)} beside it.`,
      `Kann fallen. Spiele eine Karte auf ${nameOf(door)} daneben.`,
    )
  )
}

function DeadEnding({
  state,
  won,
  onRestart,
}: {
  state: DeadState
  won: boolean
  onRestart: () => void
}) {
  const standing = state.zombies.find(({ dead, open }) => open && !dead) ?? state.zombies[0]!
  const hero = won ? topOf(state.cabin[state.at ?? 4]!) : standing.card
  return (
    <SoloEnding
      what="night"
      onRestart={onRestart}
      won={won}
      title={
        won
          ? t('You live to see dawn', 'Du erlebst den Morgen')
          : t('The cabin falls', 'Die Hütte fällt')
      }
      last={
        won
          ? t('The last zombie drops.', 'Der letzte Zombie sinkt zu Boden.')
          : state.end === 'empty'
            ? t('No cards left to fight with.', 'Du hast keine Karten mehr zum Kämpfen.')
            : t(
                `No pile takes the ${state.drawn ? nameOf(state.drawn) : 'card'}.`,
                `${state.drawn ? nameOf(state.drawn) : 'Die Karte'} passt auf keinen Stapel.`,
              )
      }
      scores={[
        won
          ? {
              value: state.deck.length,
              label:
                state.deck.length === 1
                  ? t('card to spare', 'Karte übrig')
                  : t('cards to spare', 'Karten übrig'),
            }
          : {
              value: killed(state),
              label: t(`of ${ZOMBIES} zombies fell`, `von ${ZOMBIES} Zombies gefallen`),
            },
      ]}
      hero={<CardFace card={hero} game="dead" className="shadow-lift" />}
    >
      {won && state.jokers < 2 && (
        <p>
          {state.jokers === 0
            ? t('And that with no Joker.', 'Und das ohne Joker.')
            : t('And that with just one Joker.', 'Und das mit nur einem Joker.')}
        </p>
      )}
    </SoloEnding>
  )
}

function Zombie({ card, open }: { card: Card; open: boolean }) {
  const [turning, turned] = useTurning(open)
  return (
    <span
      style={travels(card.id, 'monster', ...(turning ? ['turned'] : []))}
      className="block size-full"
    >
      {open ? (
        <TurnedCard game="dead" turns={turning} onTurned={turned}>
          <CardFace card={card} game="dead" />
        </TurnedCard>
      ) : (
        <CardBack game="dead" />
      )}
    </span>
  )
}
