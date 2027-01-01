import { royalsWon, type CaptureAction, type CaptureState } from './capture'
import { hasWalked, type CollapsiView } from './collapsi'
import type { CrownView } from './crown'
import { isCupView, type CupView } from './cup'
import type { CuttleView } from './cuttle'
import type { DeadAction, DeadState } from './dead'
import type { Duel52View } from './duel52'
import type { DuelsView } from './duels'
import type { EmissaryAction, EmissaryState } from './emissary'
import type { GinView } from './gin'
import type { GinTeamsView } from './gin-teams'
import { newsOf, type InfernoView } from './inferno'
import { landingOf, type LoopAction, type LoopState } from './loop'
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
  | 'step'
  | 'sink'
  | 'foot'
  | 'stones'
  | 'knock'
  | 'bell'
  | 'book'
  | 'page'
  | 'creak'
  | 'spell'
  | 'glass'
  | 'blade'
  | 'cloth'
  | 'bomb'

/**
 * A sound and when it plays, counted in beats of the game. It lands with the motion it belongs to.
 * The pitch is in semitones above the recording.
 */
export type Cue = [sound: Sound, beat: number, pitch?: number]

/** A few notes of the wooden bars, one after the other. */
const tune = (notes: number[], from: number, apart: number): Cue[] =>
  notes.map((note, i) => ['step', from + i * apart, note])

export function regicideCues({ events, phase }: Pick<RegicideView, 'events' | 'phase'>): Cue[] {
  const cues = events.flatMap((event): Cue[] => {
    switch (event.type) {
      case 'attack':
        return [
          ['slide', 0],
          // The heavier the blow, the deeper it sounds.
          ['strike', 0.8, -Math.min(5, event.damage / 4)],
          // Cards go back into the tavern.
          ...(event.healed > 0 ? [['turn', 1.55, -3] satisfies Cue] : []),
        ]
      // Cut in two, the royal comes down. Or it arrives in the tavern, on your side.
      case 'defeated':
        return [event.exact ? ['bell', 2.3] : ['fall', 2]]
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
  // In the middle of the lunge, which waits until the royal has reeled from a blow.
  if (phase === 'suffer' || phase === 'lost')
    cues.push(['hit', events.some(({ type }) => type === 'attack') ? 2.8 : 2.5])
  return cues
}

export function infernoCues(
  before: Pick<InfernoView, 'events'> | null,
  after: Pick<InfernoView, 'events' | 'phase'>,
): Cue[] {
  const news = newsOf(before, after)
  const attacks = news.some(({ type }) => type === 'attack')
  const cues = news.flatMap((event): Cue[] => {
    switch (event.type) {
      case 'attack': {
        const strike: Cue[] = [['strike', 0.8, -Math.min(5, event.damage / 4)]]
        if (event.healed > 0) strike.push(['turn', 1.55, -3])
        // A Jester alone has no cards that were laid down before.
        if (event.as) strike.push(['slide', 0])
        return strike
      }
      // The top of the tavern is turned, page by page.
      case 'looked':
        return [['spell', attacks ? 1.6 : 0.6, -4]]
      case 'defeated':
        return [event.exact ? ['bell', 2.3] : ['fall', 2]]
      case 'blocked':
        return [['block', 1.6]]
      // The card slides over to the enemy, deep and quiet.
      case 'fed':
        return [['slide', attacks ? 2.6 : 1, -7]]
      case 'formed':
      case 'joined':
      case 'jester':
      case 'yield':
      case 'suffered':
      case 'claimed':
        return [['slide', 0]]
    }
  })
  if (after.phase === 'suffer' || after.phase === 'lost') cues.push(['hit', attacks ? 2.8 : 2.5])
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
    else if (kind === 'weapon') cues.push(['slide', 0], ['blade', 0.8])
    else cues.push(['strike', 0.3])
    if (after.health < before.health) cues.push(['hit', 1])
  }
  return cues
}

/** From one footprint in the temple to the next, in beats. */
export const LOOP_STEP = 0.55

/** What is heard while the footprints walk, as the cards move, and once they have arrived. */
export function loopCues(
  before: LoopState,
  action: LoopAction,
  after: LoopState,
): { walking: Cue[]; moving: Cue[]; arriving: Cue[] } {
  const arriving: Cue[] = []
  if (after.loot.length > before.loot.length) arriving.push(['coins', 0])
  // Together with the red flash.
  if (after.phase === 'trapped') arriving.push(['trap', 1])
  const walking: Cue[] =
    action.type === 'explore'
      ? // One step for each room, heard as the footprint reaches it.
        Array.from({ length: landingOf(before, action.from) }, (_, i) => [
          'foot',
          (i + 1) * LOOP_STEP,
        ])
      : []
  return { walking, moving: [[action.type === 'look' ? 'turn' : 'slide', 0]], arriving }
}

export function captureCues(
  before: CaptureState,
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
        // A noble is what the hunt is about. A beast only changes to your side.
        [royalsWon(after) > royalsWon(before) ? 'coins' : 'cloth', 1.4],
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
      return [['page', 0]]
    case 'listen':
      return []
    case 'answer':
      return [
        ['slide', 0],
        // A lost debate closes the book. A court that is won over rings once more, and higher.
        [after.last?.won || after.at === null ? 'bell' : 'book', 0.9],
        ...(after.at === null ? [['bell', 1.4, 5] satisfies Cue] : []),
      ]
    case 'help':
      return [['page', 0]]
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
            ['stones', 0.6],
          ]
        : [['turn', 0]]
    case 'clear':
      return [[after.diamonds.length > before.diamonds.length ? 'coins' : 'stones', 0.2]]
    case 'fill':
      return [['stones', 0, -5]]
    case 'trade':
      return [['coins', 0]]
  }
}

export function deadCues(_before: DeadState, action: DeadAction, after: DeadState): Cue[] {
  const lost: Cue[] = after.phase === 'lost' ? [['hit', 1.5]] : []
  switch (action.type) {
    case 'reveal':
      return [['creak', 0], ...lost]
    case 'play':
      return [['slide', 0], ...lost]
    case 'kill':
      return action.zombie === null ? lost : [['strike', 0], ['fall', 0.9], ...lost]
  }
}

/** Each step of a pawn sounds a little higher than the one before. */
const LADDER = [0, 2, 4, 7]

export function collapsiCues(before: CollapsiView, after: CollapsiView): Cue[] {
  if (before.step === 'scored' && after.step !== 'scored') return [['shuffle', 0]]
  const steps = after.path && hasWalked(before, after) ? after.path.tiles.length - 1 : 0
  const cues: Cue[] = Array.from({ length: steps }, (_, i) => [
    'step',
    i + 0.8,
    LADDER[i % LADDER.length],
  ])
  // The stone that was left sinks when the pawn is gone.
  if (steps > 0) cues.push(['sink', 1.3])
  if (steps > 0 && after.options.shift) cues.push(['stones', steps + 1])
  // A pawn takes its place at the start.
  if (
    steps === 0 &&
    after.pawns.some(
      (stone, seat) => stone !== null && !after.out.includes(seat) && before.pawns[seat] === null,
    )
  )
    cues.push(['step', 0.3])
  if (after.step === 'scored' && before.step !== 'scored')
    cues.push(...tune([0, 4, 7, 12], steps + 1.5, 0.5))
  else if (after.out.length > before.out.length) cues.push(...tune([4, 0, -5], steps + 1.5, 0.7))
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
      ['knock', 0],
      [after.result?.kind === 'void' ? 'slide' : 'coins', 2],
    ]
  if (after.hands !== before.hands) return [['shuffle', 0]]
  return after.step === before.step && after.turn === before.turn ? [] : [['slide', 0]]
}

export function crownCues(before: CrownView, after: CrownView): Cue[] {
  // A royal stands aside: first its cards, then the next one.
  if (before.phase === 'aside' && after.stepped && after.round === before.round)
    return [
      ['slide', 0],
      ['turn', 1],
    ]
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
      case 'discard':
      case 'recover':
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
        return [['spell', i + 0.4]]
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
export function duelsCues(before: Pick<DuelsView, 'step'>, after: DuelsView): Cue[] {
  // Both have a hero, so the hands are dealt.
  if (before.step === 'pick' && after.step !== 'pick') return [['shuffle', 0]]
  return after.events.flatMap(({ type }, i): Cue[] => {
    const sound = DUELS_SOUNDS[type]
    return sound ? [[sound, i * 0.7]] : []
  })
}

const DUEL_SOUNDS: Partial<Record<Duel52View['events'][number]['type'], Sound>> = {
  draw: 'slide',
  play: 'slide',
  flip: 'turn',
  attack: 'strike',
  hurt: 'hit',
  killed: 'fall',
  trap: 'trap',
  bomb: 'bomb',
  pair: 'slide',
  freeze: 'glass',
  heal: 'drink',
  move: 'slide',
  peek: 'turn',
  recruit: 'slide',
  cast: 'spell',
  hero: 'strike',
  fort: 'block',
  lane: 'coins',
}
/** The sounds of a game whose duels can belong to a cup. A move in another duel makes no sound here. */
export const cupCues =
  <View extends { phase: string }>(cuesOf: (view: View) => Cue[]) =>
  (before: View | CupView<View>, after: View | CupView<View>): Cue[] => {
    if (!isCupView(after)) return cuesOf(after)
    const old = isCupView(before) ? before.mine : null
    if (!after.mine || JSON.stringify(old) === JSON.stringify(after.mine)) return []
    return old?.n === after.mine.n && old.view.phase !== 'over'
      ? cuesOf(after.mine.view)
      : [['shuffle', 0]]
  }

export function duel52Cues({ events }: Pick<Duel52View, 'events'>): Cue[] {
  return events.flatMap(({ type }, i): Cue[] => {
    const sound = DUEL_SOUNDS[type]
    return sound ? [[sound, i * 0.7]] : []
  })
}
