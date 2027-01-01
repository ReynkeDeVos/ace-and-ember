import { t } from '#/lib/language'

import type { CaptureAction, CaptureState } from './capture'
import { cardName, type Card } from './cards'
import type { DeadAction, DeadState } from './dead'
import type { EmissaryAction, EmissaryState } from './emissary'
import type { LoopAction, LoopState } from './loop'
import type { ScoundrelAction, ScoundrelState } from './scoundrel'
import type { TreasureAction, TreasureState } from './treasure'

/** Each move of the games for one in a short sentence, for whoever looks at it again. */

const nameOf = (card: Card | null | undefined) =>
  card ? (card.suit ? cardName(card) : 'Joker') : t('a card', 'eine Karte')
const namesIn = (cards: readonly (Card | null)[], ids: readonly string[]) =>
  cards
    .filter((card) => card && ids.includes(card.id))
    .map(nameOf)
    .join(', ')

export function scoundrelTale(state: ScoundrelState, action: ScoundrelAction): string {
  if (action.type === 'avoid') return t('You avoided the room.', 'Du bist dem Raum ausgewichen.')
  const name = namesIn(state.room, [action.cardId])
  return action.barehanded
    ? t(`You faced with bare hands: ${name}.`, `Mit bloßen Händen: ${name}.`)
    : t(`You took on: ${name}.`, `Deine Wahl: ${name}.`)
}

export function captureTale(state: CaptureState, action: CaptureAction): string {
  if (action.type === 'yield')
    return t(
      `You gave up: ${namesIn(state.hand, [action.cardId])}.`,
      `Hergegeben: ${namesIn(state.hand, [action.cardId])}.`,
    )
  const cards = namesIn(state.hand, action.cardIds)
  if (action.type === 'draw')
    return cards
      ? t(`You threw away: ${cards}.`, `Abgeworfen: ${cards}.`)
      : t('You kept your hand.', 'Du hast deine Hand behalten.')
  const enemy = namesIn(state.row, [action.enemyId])
  return action.type === 'capture'
    ? t(`You caught ${enemy} with ${cards}.`, `${enemy} gefangen mit: ${cards}.`)
    : t(`You sent ${enemy} back for ${cards}.`, `${enemy} zurückgeschickt für: ${cards}.`)
}

export function deadTale(state: DeadState, action: DeadAction, after: DeadState): string {
  const drawn =
    after.step === 'play' && after.drawn
      ? t(` Drawn: ${nameOf(after.drawn)}.`, ` Gezogen: ${nameOf(after.drawn)}.`)
      : ''
  return `${deadMove(state, action)}${drawn}`
}
function deadMove(state: DeadState, action: DeadAction): string {
  switch (action.type) {
    case 'reveal':
      return t('You turned over a zombie.', 'Du hast einen Zombie aufgedeckt.')
    case 'play':
      return t(`You placed: ${nameOf(state.drawn)}.`, `Gelegt: ${nameOf(state.drawn)}.`)
    case 'kill': {
      const zombie = action.zombie === null ? null : state.zombies[action.zombie]?.card
      return zombie
        ? t(`You took down: ${nameOf(zombie)}.`, `Erledigt: ${nameOf(zombie)}.`)
        : t('You let them stand.', 'Du hast alle stehen lassen.')
    }
  }
}

export function emissaryTale(state: EmissaryState, action: EmissaryAction): string {
  const ruler = (place: number) => nameOf(state.rulers[place])
  switch (action.type) {
    case 'visit':
      return t(`You visited: ${ruler(action.place)}.`, `Besucht: ${ruler(action.place)}.`)
    case 'listen':
      return t('The ruler opened a debate.', 'Der Herrscher hat eine Debatte eröffnet.')
    case 'answer':
      return t(
        `${nameOf(state.topic)}, and you answered ${namesIn(state.hand, [action.cardId])}.`,
        `${nameOf(state.topic)}, und deine Antwort war ${namesIn(state.hand, [action.cardId])}.`,
      )
    case 'help':
      return 'place' in action.from
        ? t(
            `You asked for help: ${ruler(action.from.place)}.`,
            `Um Hilfe gebeten: ${ruler(action.from.place)}.`,
          )
        : t('You asked an advisor for help.', 'Du hast einen Berater um Hilfe gebeten.')
    case 'discard':
      return t(
        `You threw away: ${namesIn(state.hand, action.cardIds)}.`,
        `Abgeworfen: ${namesIn(state.hand, action.cardIds)}.`,
      )
  }
}

export function treasureTale(state: TreasureState, action: TreasureAction): string {
  switch (action.type) {
    case 'dig':
      return t('You turned over a card.', 'Du hast eine Karte aufgedeckt.')
    case 'clear':
      return t(
        `You cleared: ${nameOf(state.grid[action.cell]?.card)}.`,
        `Weggeräumt: ${nameOf(state.grid[action.cell]?.card)}.`,
      )
    case 'probe':
      return t('You dug further ahead.', 'Du hast weiter voraus gegraben.')
    case 'fill':
      return t('You filled a tunnel.', 'Du hast einen Gang zugeschüttet.')
    case 'trade':
      return t('You traded diamonds for a spade.', 'Du hast Karo gegen einen Spaten getauscht.')
  }
}

export function loopTale(state: LoopState, action: LoopAction): string {
  switch (action.type) {
    case 'look':
      return t('You looked around.', 'Du hast dich umgesehen.')
    case 'explore': {
      const steps = state.temple[action.from]?.card.rank ?? 0
      return t(
        `You walked ${steps} ${steps === 1 ? 'room' : 'rooms'} on.`,
        `Du bist ${steps} ${steps === 1 ? 'Raum' : 'Räume'} weitergegangen.`,
      )
    }
    case 'mark':
      return t(
        `You made a note of: ${nameOf(state.temple[0]?.card)}.`,
        `Gemerkt: ${nameOf(state.temple[0]?.card)}.`,
      )
    case 'return':
      return t(
        `You put a note back: ${namesIn(state.notes, [action.cardId])}.`,
        `Notiz zurückgelegt: ${namesIn(state.notes, [action.cardId])}.`,
      )
  }
}
