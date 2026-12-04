import { describe, expect, it } from 'vitest'
import { labelDirection } from './label.ts'

describe('labelDirection', () => {
  it('đẩy tên đỉnh ra phía ngoài tam giác', () => {
    const { x, y } = labelDirection({ x: -4, y: -2 }, [
      { x: -1, y: 2.5 },
      { x: 4, y: -2 },
    ])
    expect(x).toBeLessThan(0)
    expect(y).toBeLessThan(0)
    expect(Math.hypot(x, y)).toBeCloseTo(1)
  })

  it('điểm nằm giữa một đoạn thì tên nằm vuông góc với đoạn đó', () => {
    const direction = labelDirection({ x: 0, y: 0 }, [
      { x: -2, y: 0 },
      { x: 2, y: 0 },
    ])
    expect(direction.x).toBeCloseTo(0)
    expect(Math.abs(direction.y)).toBeCloseTo(1)
  })

  it('điểm đứng một mình thì tên nằm phía trên', () => {
    expect(labelDirection({ x: 1, y: 1 }, [])).toEqual({ x: 0, y: 1 })
  })

  it('bỏ qua điểm nối đang trùng vị trí', () => {
    expect(labelDirection({ x: 1, y: 1 }, [{ x: 1, y: 1 }])).toEqual({ x: 0, y: 1 })
  })
})
