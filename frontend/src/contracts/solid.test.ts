import { expect, it } from 'vitest'
import { Solid3DSceneSchema } from './scenes.ts'

it('từ chối khối thiếu kích thước', () => {
  const scene = (dimensions: object) =>
    Solid3DSceneSchema.safeParse({ engine: 'solid3d', solid: 'cylinder', dimensions })

  expect(scene({ radius: 2, height: 3 }).success).toBe(true)
  expect(scene({ radius: 2 }).error?.issues.map(({ message }) => message)).toEqual([
    'Khối "cylinder" thiếu kích thước "height".',
  ])
})
