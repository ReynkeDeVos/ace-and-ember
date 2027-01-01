import { expect, test } from 'vitest'

import { dealOrder, dealStep } from '#/lib/deal-order'

test('cards go round the table in turn', () => {
  expect(dealOrder(2, [2, 2])).toEqual([null, 0, 1, null, 0, 1])
})

test('everybody gets as many cards as they hold, also when the hands differ', () => {
  const order = dealOrder(11, [10])
  expect(order.filter((to) => to === null)).toHaveLength(11)
  expect(order.filter((to) => to === 0)).toHaveLength(10)
  // Nobody gets three in a row.
  expect(order.some((to, i) => to === order[i + 1] && to === order[i + 2])).toBe(false)
})

test('alone, the cards come one after the other', () => {
  expect(dealOrder(3, [])).toEqual([null, null, null])
  expect(dealOrder(0, [])).toEqual([])
})

test('a deal with others hardly takes longer than one alone', () => {
  const alone = 10 * dealStep(10, 1, 155)
  expect(20 * dealStep(20, 2, 155)).toBeCloseTo(alone)
  expect(40 * dealStep(40, 4, 155)).toBeLessThanOrEqual(2100)
})
