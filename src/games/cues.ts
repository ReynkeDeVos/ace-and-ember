import type { CaptureAction, CaptureState } from './capture'
import type { CollapsiView } from './collapsi'
import type { CrownView } from './crown'
import type { CuttleView } from './cuttle'
import type { DeadAction, DeadState } from './dead'
import type { Duel52View } from './duel52'
import type { CupView } from './duel52-cup'
import type { DuelsView } from './duels'
import type { EmissaryAction, EmissaryState } from './emissary'
import type { GinView } from './gin'
import type { GinTeamsView } from './gin-teams'
import type { LoopAction, LoopState } from './loop'
import type { RegicideView } from './regicide'
import { kindOf, type ScoundrelAction, type ScoundrelState } from './scoundrel'
import type { TreasureAction, TreasureState } from './treasure'

export type Sound =
  | 'slide'
  | 'shuffle'
  | 'turn'
  | 'strike'
  | 'hit'
  | 'fall'
  | 'block'
  | 'coins'
  | 'drink'
  | 'trap'
  | 'win'
  | 'lose'

/** A sound and when it plays, counted in beats of the game. It lands with the motion it belongs to. */
export type Cue = [sound: Sound, beat: number]

export function regicideCues({ events, phase }: Pick<RegicideView, 'events' | 'phase'>): Cue[] {
  const cues = events.flatMap((event): Cue[] => {
    switch (event.type) {
      case 'attack':
        return [
          ['slide', 0],
          ['strike', 0.8],
        ]
      case 'defeated':
        return [[event.exact ? 'coins' : 'fall', 1.2]]
      case 'blocked':
        return [['block', 1.6]]
      // The new hand is heard card by card, see withCardMotion.
      case 'refill':
        return []
      case 'jester':
      case 'yield':
      case 'suffered':
        return [['slide', 0]]
    }
  })
  if (phase === 'suffer' || phase === 'lost') cues.push(['hit', 2])
  return cues
}

export function scoundrelCues(
  before: ScoundrelState,
  action: ScoundrelAction,
  after: ScoundrelState,
): Cue[] {
  const cues: Cue[] = []
  // An avoided room is heard through the new cards.
  if (action.type === 'take') {
    const card = before.room.find((other) => other?.id === action.cardId)
    const kind = card && kindOf(card)
    if (kind === 'potion') cues.push(['drink', 0.3])
    else if (kind === 'weapon') cues.push(['slide', 0], ['block', 0.8])
    else cues.push(['strike', 0.3])
    if (after.health < before.health) cues.push(['hit', 1])
  }
  return cues
}

export function loopCues(before: LoopState, action: LoopAction, after: LoopState): Cue[] {
  const cues: Cue[] = [[action.type === 'look' ? 'turn' : 'slide', 0]]
  if (after.loot.length > before.loot.length) cues.push(['coins', 2])
  if (after.phase === 'trapped') cues.push(['trap', 2])
  return cues
}

export function captureCues(
  _before: CaptureState,
  action: CaptureAction,
  after: CaptureState,
): Cue[] {
  switch (action.type) {
    case 'draw':
      return []
    case 'capture':
      return [
        ['slide', 0],
        ['strike', 0.6],
        ['coins', 1.4],
      ]
    case 'yield':
      return after.phase === 'lost'
        ? [['hit', 0.6]]
        : [
            ['hit', 0.6],
            ['fall', 1.2],
          ]
    case 'sacrifice':
      return [
        ['slide', 0],
        ['block', 0.8],
      ]
  }
}

export function emissaryCues(
  _before: EmissaryState,
  action: EmissaryAction,
  after: EmissaryState,
): Cue[] {
  switch (action.type) {
    case 'visit':
      return [['turn', 0]]
    case 'listen':
      return []
    case 'answer':
      return [
        ['slide', 0],
        [after.last?.won || after.at === null ? 'coins' : 'block', 0.9],
      ]
    case 'help':
      return [['drink', 0]]
    case 'discard':
      return [['slide', 0]]
  }
}

export function treasureCues(
  before: TreasureState,
  action: TreasureAction,
  after: TreasureState,
): Cue[] {
  if (after.end === 'dug' || after.end === 'blast')
    return [
      ['turn', 0],
      ['trap', 1],
    ]
  switch (action.type) {
    case 'dig':
    case 'probe':
      return after.spades < before.spades
        ? [
            ['turn', 0],
            ['strike', 0.8],
          ]
        : [['turn', 0]]
    case 'clear':
      return [[after.diamonds.length > before.diamonds.length ? 'coins' : 'strike', 0.2]]
    case 'fill':
      return [['fall', 0]]
    case 'trade':
      return [['coins', 0]]
  }
}

export function deadCues(_before: DeadState, action: DeadAction, after: DeadState): Cue[] {
  const lost: Cue[] = after.phase === 'lost' ? [['hit', 1.5]] : []
  switch (action.type) {
    case 'reveal':
      return [['turn', 0], ...lost]
    case 'play':
      return [['slide', 0], ...lost]
    case 'kill':
      return action.zombie === null ? lost : [['strike', 0], ['fall', 0.9], ...lost]
  }
}

export function collapsiCues(before: CollapsiView, after: CollapsiView): Cue[] {
  const steps = after.path && after.path !== before.path ? after.path.tiles.length - 1 : 0
  const cues: Cue[] = Array.from({ length: steps }, (_, i) => ['slide', i])
  // The stone that was left falls when the pawn is gone.
  if (steps > 0) cues.push(['fall', 1.5])
  if (after.step === 'scored' && before.step !== 'scored') cues.push(['coins', steps + 1])
  return cues
}

export function ginCues(before: GinView | GinTeamsView, after: GinView | GinTeamsView): Cue[] {
  if ('teams' in before || 'teams' in after) {
    if (!('teams' in before && 'teams' in after)) return []
    if (after.round !== before.round) return [['shuffle', 0]]
    // The last hand of a deal ends beside mine.
    return after.gain && !before.gain && before.hand.result
      ? [['coins', 0]]
      : ginCues(before.hand, after.hand)
  }
  if (after.step === 'scored' && before.step !== 'scored')
    return [
      ['block', 0],
      [after.result?.kind === 'void' ? 'slide' : 'coins', 2],
    ]
  if (after.hands !== before.hands) return [['shuffle', 0]]
  return after.step === before.step && after.turn === before.turn ? [] : [['slide', 0]]
}

export function crownCues(before: CrownView, after: CrownView): Cue[] {
  if (after.round === before.round && after.phase === before.phase) return [['slide', 0]]
  const lost = after.report?.some((side) => side.lost > 0)
  return [
    ['turn', 0],
    ['strike', 1],
    [lost ? 'hit' : 'block', 1.8],
  ]
}

export function cuttleCues({ events }: Pick<CuttleView, 'events'>): Cue[] {
  return events.flatMap(({ type }, i): Cue[] => {
    switch (type) {
      case 'points':
      case 'draw':
      case 'royal':
        return [['slide', i]]
      case 'scuttle':
        return [
          ['slide', i],
          ['fall', i + 0.8],
        ]
      case 'steal':
        return [['coins', i + 0.6]]
      case 'oneOff':
        return [['turn', i]]
      case 'counter':
      case 'fizzled':
      case 'returned':
        return [['block', i + 0.4]]
      case 'resolved':
        return [['drink', i + 0.4]]
      case 'pass':
        return []
    }
  })
}

const DUELS_SOUNDS: Partial<Record<DuelsView['events'][number]['type'], Sound>> = {
  add: 'slide',
  fire: 'strike',
  item: 'turn',
  save: 'coins',
  level: 'coins',
  spoil: 'trap',
  heal: 'drink',
  draw: 'slide',
  ward: 'block',
  hit: 'hit',
  reveal: 'turn',
  mend: 'drink',
}
export const duelsCues = ({ events }: Pick<DuelsView, 'events'>): Cue[] =>
  events.flatMap(({ type }, i): Cue[] => {
    const sound = DUELS_SOUNDS[type]
    return sound ? [[sound, i * 0.7]] : []
  })

const DUEL_SOUNDS: Partial<Record<Duel52View['events'][number]['type'], Sound>> = {
  draw: 'slide',
  play: 'slide',
  flip: 'turn',
  attack: 'strike',
  hurt: 'hit',
  killed: 'fall',
  trap: 'trap',
  bomb: 'trap',
  pair: 'slide',
  freeze: 'block',
  heal: 'drink',
  move: 'slide',
  peek: 'turn',
  recruit: 'slide',
  cast: 'drink',
  hero: 'strike',
  fort: 'block',
  lane: 'coins',
}
/** A move in another duel of a tournament makes no sound here. */
export function cupCues(before: CupView | Duel52View, after: CupView | Duel52View): Cue[] {
  if (!('cup' in after)) return duel52Cues(after)
  const old = 'cup' in before ? before.mine : null
  if (!after.mine || JSON.stringify(old) === JSON.stringify(after.mine)) return []
  return old?.n === after.mine.n && old.view.phase !== 'over'
    ? duel52Cues(after.mine.view)
    : [['shuffle', 0]]
}

export function duel52Cues({ events }: Pick<Duel52View, 'events'>): Cue[] {
  return events.flatMap(({ type }, i): Cue[] => {
    const sound = DUEL_SOUNDS[type]
    return sound ? [[sound, i * 0.7]] : []
  })
}
