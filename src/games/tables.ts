import { z } from 'zod'

import { t } from '#/lib/language'

import type { MoveResult } from './cards'
import type { TableGame } from './catalog'
import {
  collapsiTalk,
  crownTalk,
  cupTalk,
  cuttleTalk,
  duel52Talk,
  duelsTalk,
  ginTalk,
  infernoTalk,
  regicideTalk,
  type Remark,
} from './chatter'
import { collapsi, SIMPLE } from './collapsi'
import { crown, PLAIN_CROWN } from './crown'
import {
  collapsiCues,
  crownCues,
  cupCues,
  cuttleCues,
  duel52Cues,
  duelsCues,
  ginCues,
  infernoCues,
  regicideCues,
  type Cue,
} from './cues'
import type { CuttleView } from './cuttle'
import { cuttleForAll, PLAIN_CUTTLE } from './cuttle-cup'
import type { DuelRules } from './duel'
import type { Duel52View } from './duel52'
import { duel52ForAll, PLAIN_TABLE } from './duel52-cup'
import { duels, PLAIN_DUEL } from './duels'
import { PLAIN_GIN } from './gin'
import { ginForAll } from './gin-teams'
import { inferno, newsOf, royalJoins as infernoRoyalJoins } from './inferno'
import {
  createRegicide,
  playRegicide,
  regicideActionSchema,
  regicideSchema,
  regicideViewSchema,
  royalJoins,
  viewFor,
} from './regicide'
import {
  crownNews,
  cuttleShown,
  eventNews,
  infernoNews,
  infernoShown,
  regicideNews,
  regicideShown,
  type Shown,
} from './shown'

/**
 * A game as a table sees it. The table stores and sends the parts without knowing their form, and
 * each game checks what comes back to it.
 */
export interface TableRules {
  seats: readonly number[]
  /** Reads the options, or falls back to the plain game. */
  options: (value: unknown) => object
  /** The same for a table of people, where some options for one player make no sense. */
  sharedOptions: (value: unknown) => object
  create: (seed: number, seats: number, options: unknown, first?: number) => object
  /** A stored game, or null when it is damaged or from an older version. */
  read: (state: unknown) => object | null
  /** The seat that has to decide. Null when the game is over. */
  turnOf: (state: unknown) => number | null
  /** Everyone who may decide now. More than one where games run beside each other. */
  turnsOf: (state: unknown) => number[]
  play: (state: unknown, seat: number, action: unknown) => MoveResult<object>
  viewFor: (state: unknown, seat: number) => object
  /** The moves of the seat that has to decide. */
  movesOf: (state: unknown) => object[]
  /** What this seat can do now. */
  movesFor: (state: unknown, seat: number) => object[]
  /** Does a move of the one seat change the table of the other? */
  sharesTable: (state: unknown, a: number, b: number) => boolean
  /** Nothing is left to play for this seat, although the others may go on. */
  isDone: (state: unknown, seat: number) => boolean
  /** Only for a game that is over. */
  hasWon: (state: unknown, seat: number) => boolean
  /** What a move sounds like for everyone at the table. */
  cues: (before: unknown, after: unknown) => Cue[]
  /** What the computer players could say about it. Both views belong to the same seat. */
  talk: (before: unknown, after: unknown) => Remark[]
  /** The same `--beat` as in styles.css, which the server cannot read. */
  beat: number
  /** Cards of somebody else that would be small, or gone before they are seen. */
  shown: (before: unknown, after: unknown) => Shown | null
  /** How many things there are to take in after a move. */
  news: (before: unknown, after: unknown) => number
  /** An exact kill moves the royal to your side, which looks different from a fall. */
  exact: (before: unknown, after: unknown) => boolean
}

/** What a game tells about a move, from two views of its own. */
interface Telling<V> {
  cues: (before: V, after: V) => Cue[]
  talk: (before: V, after: V) => Remark[]
  beat: number
  shown: (before: V | undefined, after: V) => Shown | null
  news: (before: V | undefined, after: V) => number
  exact: (before: V | undefined, after: V) => boolean
}

function table<S extends object, A extends object, V extends object, O extends object>(
  rules: DuelRules<S, A, V, O>,
  plain: O,
  { cues, talk, beat, shown, news, exact }: Telling<V>,
  shared: (options: O) => O = (options) => options,
): TableRules {
  const state = (value: unknown) => rules.stateSchema.parse(value)
  const options = (value: unknown) => rules.optionsSchema.safeParse(value).data ?? plain
  const turnsOf = (now: S) => {
    const turn = rules.turnOf(now)
    return rules.turnsOf?.(now) ?? (turn === null ? [] : [turn])
  }
  const reads =
    <T>(tell: (before: V | undefined, after: V) => T, nothing: T) =>
    (before: unknown, after: unknown): T => {
      const view = rules.viewSchema.safeParse(after).data
      return view ? tell(rules.viewSchema.safeParse(before).data, view) : nothing
    }
  return {
    seats: rules.seats,
    options,
    sharedOptions: (value) => shared(options(value)),
    create: (seed, seats, value, first) => rules.create(seed, seats, options(value), first),
    read: (value) => rules.stateSchema.safeParse(value).data ?? null,
    turnOf: (value) => rules.turnOf(state(value)),
    turnsOf: (value) => turnsOf(state(value)),
    play(value, seat, action) {
      const move = rules.actionSchema.safeParse(action).data
      return move
        ? rules.play(state(value), seat, move)
        : {
            ok: false,
            reason: t(
              'This phone needs the newest version. Load the page again.',
              'Dieses Handy braucht die neueste Version. Lade die Seite neu.',
            ),
          }
    },
    viewFor: (value, seat) => rules.viewFor(state(value), seat),
    movesOf: (value) => rules.movesOf(state(value)),
    movesFor(value, seat) {
      const now = state(value)
      return turnsOf(now).includes(seat) ? rules.movesOf(now, seat) : []
    },
    sharesTable: (value, a, b) => rules.sharesTable?.(state(value), a, b) ?? true,
    isDone(value, seat) {
      const now = state(value)
      return rules.turnOf(now) === null || (rules.isOut?.(now, seat) ?? false)
    },
    hasWon: (value, seat) => rules.outcomeFor(state(value), seat) === 'won',
    cues: reads((before, after) => (before ? cues(before, after) : []), []),
    talk: reads((before, after) => (before ? talk(before, after) : []), []),
    beat,
    shown: reads(shown, null),
    news: reads(news, 0),
    exact: reads(exact, false),
  }
}

/** Regicide is played with each other. Its board knows by itself what is possible. */
const regicide: DuelRules<
  ReturnType<typeof createRegicide>,
  Parameters<typeof playRegicide>[1],
  ReturnType<typeof viewFor>
> = {
  stateSchema: regicideSchema,
  actionSchema: regicideActionSchema,
  viewSchema: regicideViewSchema,
  optionsSchema: z.object({}),
  seats: [2, 3, 4],
  create: (seed, seats) => createRegicide(seed, seats),
  turnOf: ({ phase, turn }) => (phase === 'won' || phase === 'lost' ? null : turn),
  outcomeFor: ({ phase }) => (phase === 'won' || phase === 'lost' ? phase : null),
  play: (state, seat, action) =>
    state.turn === seat
      ? playRegicide(state, action)
      : { ok: false, reason: t('It is not your turn.', 'Du bist nicht am Zug.') },
  viewFor,
  movesOf: () => [],
}

/** For games in which nobody plays a card from a hidden hand that the table does not show by itself. */
const nothing = () => null
const never = () => false

export const TABLES: Record<TableGame, TableRules> = {
  regicide: table(
    regicide,
    {},
    {
      cues: (_, after) => regicideCues(after),
      talk: regicideTalk,
      beat: 420,
      shown: regicideShown,
      news: regicideNews,
      exact: (_, { events }) => royalJoins(events),
    },
  ),
  inferno: table(
    inferno,
    {},
    {
      cues: infernoCues,
      talk: infernoTalk,
      beat: 420,
      shown: infernoShown,
      news: infernoNews,
      exact: (before, after) => infernoRoyalJoins(newsOf(before, after)),
    },
  ),
  gin: table(ginForAll, PLAIN_GIN, {
    cues: ginCues,
    talk: ginTalk,
    beat: 300,
    shown: nothing,
    news: () => 1,
    exact: never,
  }),
  cuttle: table(cuttleForAll, PLAIN_CUTTLE, {
    cues: cupCues<CuttleView>(cuttleCues),
    talk: cupTalk(cuttleTalk),
    beat: 320,
    shown: cuttleShown,
    news: eventNews,
    exact: never,
  }),
  duel52: table(duel52ForAll, PLAIN_TABLE, {
    cues: cupCues<Duel52View>(duel52Cues),
    talk: cupTalk(duel52Talk),
    beat: 280,
    shown: nothing,
    news: eventNews,
    exact: never,
  }),
  crown: table(crown, PLAIN_CROWN, {
    cues: crownCues,
    talk: crownTalk,
    beat: 360,
    shown: nothing,
    news: crownNews,
    exact: never,
  }),
  duels: table(
    duels,
    PLAIN_DUEL,
    {
      cues: duelsCues,
      talk: duelsTalk,
      beat: 300,
      shown: nothing,
      news: eventNews,
      exact: never,
    },
    // Nobody would move for a Nemesis.
    () => PLAIN_DUEL,
  ),
  collapsi: table(collapsi, SIMPLE, {
    cues: collapsiCues,
    talk: collapsiTalk,
    beat: 240,
    shown: nothing,
    news: () => 1,
    exact: never,
  }),
}

/**
 * Has only a game beside your own moved on? Views keep all they show of others under `across`, and a
 * tournament lists under `done` who has won. Your cards lie still then, and nothing has to be animated.
 */
export const isAcross = (before: unknown, after: unknown) => ownPart(before) === ownPart(after)
const ownPart = (view: unknown) =>
  JSON.stringify(view, (key, value: unknown) =>
    key === 'across' || key === 'done' ? undefined : value,
  )

const stageSchema = z.object({ phase: z.string() })
/** Whether the game that a player sees has ended. */
export const isOver = (view: unknown) =>
  ['won', 'lost', 'over'].includes(stageSchema.safeParse(view).data?.phase ?? '')

export const isExactKill = (game: TableGame, before: unknown, after: unknown): boolean =>
  TABLES[game].exact(before, after)
