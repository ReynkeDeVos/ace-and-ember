import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import type { Card } from '#/games/cards'
import { TABLE_GAMES } from '#/games/catalog'
import { cuttle, type CuttleState } from '#/games/cuttle'
import { BEATS, shownOf, timeToFollow, timeToShow } from '#/games/follow'
import { createRegicide, playRegicide, viewFor, type RegicideState } from '#/games/regicide'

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
    expect(/--beat: (\d+)ms/.exec(block)?.[1]).toBe(String(BEATS[game]))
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
      ...cuttle.create(1, 2, {}),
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
})
