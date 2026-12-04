import { expect, it } from 'vitest'
import { AlgebraSceneSchema } from './scenes.ts'

it.each([
  ['3x + 2 = x + 10', { x: 3, ones: 2 }, { x: 1, ones: 10 }, true],
  ['2x + 1 = 2x + 5 vô nghiệm', { x: 2, ones: 1 }, { x: 2, ones: 5 }, false],
  ['2x = 2x vô số nghiệm', { x: 2, ones: 0 }, { x: 2, ones: 0 }, false],
  ['x + 5 = 2 có nghiệm âm', { x: 1, ones: 5 }, { x: 0, ones: 2 }, false],
])('%s', (_, left, right, valid) => {
  const scene = { engine: 'algebra', model: 'balance', left, right }
  expect(AlgebraSceneSchema.safeParse(scene).success).toBe(valid)
})
