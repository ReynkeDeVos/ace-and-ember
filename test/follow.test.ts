import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { cardsOf, joker, type AnySuit, type Card } from '#/games/cards'
import { TABLE_GAMES } from '#/games/catalog'
import { cuttle, type CuttleState } from '#/games/cuttle'
import { shownOf, timeToFollow, timeToShow } from '#/games/follow'
import {
  createInferno,
  playInferno,
  viewFor as infernoView,
  type InfernoAction,
  type InfernoState,
} from '#/games/inferno'
import { createRegicide, playRegicide, viewFor, type RegicideState } from '#/games/regicide'
import { TABLES } from '#/games/tables'

const css = readFileSync('src/styles.css', 'utf8')

/** The view of the other player before and after a move. */
function seen(before: RegicideState, action: Parameters<typeof playRegicide>[1]) {
  const mover = before.turn
  const result = playRegicide(before, action)
  if (!result.ok) throw new Error(result.reason)
  const other = (mover + 1) % before.hands.length
  return {
    next: result.state,
    mover,
    views: [viewFor(before, other), viewFor(result.state, other)] as const,
  }
}

describe('following the others', () => {
  it.each(TABLE_GAMES)('counts with the pace that %s has on screen', (game) => {
    const block = css.slice(css.indexOf(`[data-game='${game}'] {`))
    expect(/--beat: (\d+)ms/.exec(block)?.[1]).toBe(String(TABLES[game].beat))
  })

  it('shows the cards of an attack and of the hit that follows', () => {
    const start = createRegicide(1, 2)
    const card = start.hands[start.turn]!.find(({ rank, suit }) => rank > 1 && suit !== 'spades')
    const attack = seen(start, { type: 'attack', cardIds: [card!.id] })
    expect(shownOf('regicide', ...attack.views)).toEqual({ seat: attack.mover, cards: [card] })
    // Whoever played it knows it.
    const own = [viewFor(start, attack.mover), viewFor(attack.next, attack.mover)] as const
    expect(shownOf('regicide', ...own)).toBeNull()
    expect(attack.next.phase).toBe('suffer')

    const hand = attack.next.hands[attack.next.turn]!
    const paid = seen(attack.next, { type: 'suffer', cardIds: hand.map(({ id }) => id) })
    expect(shownOf('regicide', ...paid.views)?.cards).toHaveLength(hand.length)
  })

  it('shows nothing when somebody yields', () => {
    const { views } = seen(createRegicide(1, 2), { type: 'yield' })
    expect(shownOf('regicide', ...views)).toBeNull()
  })

  it('gives more time to more cards and to a new royal', () => {
    const start = createRegicide(1, 2)
    const card = start.hands[start.turn]!.find(({ rank }) => rank > 1)!
    const plain = seen(start, { type: 'attack', cardIds: [card.id] })
    const last = seen({ ...start, damage: 19 }, { type: 'attack', cardIds: [card.id] })
    expect(timeToFollow('regicide', ...last.views)).toBeGreaterThan(
      timeToFollow('regicide', ...plain.views),
    )
    expect(timeToShow({ seat: 0, cards: [card, card] })).toBeGreaterThan(
      timeToShow({ seat: 0, cards: [card] }),
    )
  })

  it('shows a spell of Cuttle only when nobody can stop it', () => {
    const ace = { id: 'clubs-1', rank: 1, suit: 'clubs' } as const
    const two = { id: 'hearts-2', rank: 2, suit: 'hearts' } as const
    const deal = (hand: Card[]): CuttleState => ({
      ...cuttle.create(1, 2, { jokers: false }),
      turn: 0,
      players: [
        { hand: [ace], points: [], royals: [] },
        { hand, points: [], royals: [] },
      ],
    })
    const shown = (hand: Card[]) => {
      const before = deal(hand)
      const result = cuttle.play(before, 0, { type: 'oneOff', cardId: ace.id })
      if (!result.ok) throw new Error(result.reason)
      return shownOf('cuttle', cuttle.viewFor(before, 1), cuttle.viewFor(result.state, 1))
    }
    expect(shown([two])).toBeNull()
    expect(shown([])).toEqual({ seat: 0, cards: [ace] })
  })

  it('does not show a card large that lies open after a Seven', () => {
    const shown = cardsOf([8, 4], ['diamonds'])
    const before: CuttleState = {
      ...cuttle.create(1, 2, { jokers: false }),
      turn: 0,
      step: 'seven',
      shown,
    }
    const result = cuttle.play(before, 0, { type: 'points', cardId: shown[0]!.id })
    if (!result.ok) throw new Error(result.reason)
    const views = [cuttle.viewFor(before, 1), cuttle.viewFor(result.state, 1)] as const
    expect(views[1].events[0]).toMatchObject({ type: 'points', card: shown[0] })
    expect(shownOf('cuttle', ...views)).toBeNull()
  })
})

const cardOf = (rank: number, suit: AnySuit) => ({ id: `${suit}-${rank}`, rank, suit })
const playSeen = (state: InfernoState, seat: number, action: InfernoAction) => {
  const result = playInferno(state, seat, action)
  if (!result.ok) throw new Error(result.reason)
  return {
    state: result.state,
    shown: shownOf('inferno', infernoView(state, 1), infernoView(result.state, 1))?.cards,
  }
}

describe('following the others in Inferno', () => {
  it('shows each card of an attack once, when it comes to the table', () => {
    const [mage, found] = [cardOf(3, 'stars'), cardOf(7, 'hearts')]
    const start: InfernoState = {
      ...createInferno(1, 2),
      enemy: cardOf(11, 'clubs'),
      hands: [[mage, cardOf(10, 'hearts')], [cardOf(9, 'spades')]],
      tavern: [found, cardOf(2, 'clubs'), cardOf(4, 'clubs')],
    }
    const attack = playSeen(start, 0, { type: 'attack', cardIds: [mage.id] })
    expect(attack.shown).toEqual([mage])
    expect(playSeen(attack.state, 0, { type: 'choose', cardId: found.id }).shown).toEqual([found])
  })

  it('leaves the Jester on the table when the attack with it comes', () => {
    const [jester, club] = [joker(1), cardOf(5, 'clubs')]
    const start: InfernoState = {
      ...createInferno(1, 3),
      enemy: cardOf(11, 'clubs'),
      hands: [
        [jester, cardOf(10, 'hearts')],
        [cardOf(9, 'spades')],
        [club, cardOf(10, 'diamonds')],
      ],
    }
    const first = playSeen(start, 0, { type: 'attack', cardIds: [jester.id] })
    expect(first.shown).toEqual([jester])
    const claimed = playSeen(first.state, 2, { type: 'claim' })
    expect(claimed.shown).toBeUndefined()
    expect(playSeen(claimed.state, 2, { type: 'attack', cardIds: [club.id] }).shown).toEqual([club])
  })
})
