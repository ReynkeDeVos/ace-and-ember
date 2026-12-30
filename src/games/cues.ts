import type { LoopAction, LoopState } from './loop'
import type { RegicideView } from './regicide'
import { kindOf, type ScoundrelAction, type ScoundrelState } from './scoundrel'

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
