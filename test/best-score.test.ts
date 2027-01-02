import { expect, test } from 'vitest'

import { describeScore, scoreOf } from '#/games/best-score'
import * as inferno from '#/games/inferno'
import * as regicide from '#/games/regicide'

const score = (phase: string, jestersUsed: number, defeated: number) =>
  scoreOf({ phase, jestersUsed }, defeated)

// Records hold only this number, so what it means must never change.
test.each([
  ['Regicide', regicide.ENEMIES, regicide.SOLO_JESTERS, 12],
  ['Inferno', inferno.ENEMIES, inferno.SOLO_JESTERS, 15],
])('%s: fewer Jesters make a better medal', (_, enemies, jesters, all) => {
  const won = Array.from({ length: jesters + 1 }, (_used, used) => score('won', used, enemies))
  expect(won).toEqual([all + 2, all + 1, all])
  expect(won.map((each) => describeScore(each, enemies))).toEqual([
    'Gold victory',
    'Silver victory',
    'Bronze victory',
  ])
  expect(describeScore(score('lost', 0, all - 1), enemies)).toContain(`${all - 1}`)
})
