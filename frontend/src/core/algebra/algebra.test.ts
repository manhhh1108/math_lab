import { describe, expect, it } from 'vitest'
import { polygonArea } from '../geometry/measure.ts'
import { Balance, pythagorasTriangles, squareOfSumPieces } from './algebra.ts'

describe('bình phương của một tổng', () => {
  it('bốn mảnh ghép kín hình vuông cạnh a + b', () => {
    const pieces = squareOfSumPieces(3, 2, 0)
    expect(pieces.map(({ name, width, height }) => [name, width * height])).toEqual([
      ['a²', 9],
      ['ab', 6],
      ['ab', 6],
      ['b²', 4],
    ])
    expect(Math.max(...pieces.map(({ x, width }) => x + width))).toBe(5)
  })

  it('tách các mảnh không làm đổi diện tích', () => {
    const area = (t: number) =>
      squareOfSumPieces(3, 2, t).reduce((sum, { width, height }) => sum + width * height, 0)
    expect(area(1)).toBe(area(0))
    expect(squareOfSumPieces(3, 2, 1)[3]!.x).toBeGreaterThan(3)
  })
})

describe('ghép hình Pythagore', () => {
  it.each([0, 1])('bốn tam giác luôn nằm trong hình vuông và bằng nhau (t = %s)', (t) => {
    for (const triangle of pythagorasTriangles(3, 4, t)) {
      expect(polygonArea(triangle)).toBeCloseTo(6)
      for (const { x, y } of triangle) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0)
        expect(Math.max(x, y)).toBeLessThanOrEqual(7)
      }
    }
  })

  it('lúc đầu chừa hình vuông cạnh c, lúc sau chừa a² và b²', () => {
    // Đỉnh nhọn của bốn tam giác là bốn góc của hình vuông cạnh c.
    const [first] = pythagorasTriangles(3, 4, 0)
    expect(Math.hypot(first![1]!.x - first![2]!.x, first![1]!.y - first![2]!.y)).toBe(5)

    // Sau khi dời: hai hình chữ nhật 3 × 4 và 4 × 3 chỉ chạm nhau ở điểm (3; 4).
    const box = (triangles: ReturnType<typeof pythagorasTriangles>) => {
      const points = triangles.flat()
      const xs = points.map(({ x }) => x)
      const ys = points.map(({ y }) => y)
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    }
    const [one, two, three, four] = pythagorasTriangles(3, 4, 1)
    expect(box([one!, three!])).toEqual([0, 3, 0, 4])
    expect(box([two!, four!])).toEqual([3, 7, 4, 7])
  })
})

describe('cân thăng bằng', () => {
  const start = () => new Balance({ x: 3, ones: 2 }, { x: 1, ones: 10 })

  it('viết phương trình và cho biết cân nghiêng bên nào', () => {
    const balance = start()
    expect([balance.text, balance.tilt]).toEqual(['3x + 2 = x + 10', 0])
    balance.change('left', 'ones', -1)
    expect([balance.text, balance.tilt]).toEqual(['3x + 1 < x + 10', -1])
    balance.change('right', 'ones', -1)
    expect(balance.tilt).toBe(0)
  })

  it('giải được bằng cách làm như nhau ở hai bên', () => {
    const balance = start()
    for (const side of ['left', 'right'] as const) {
      balance.change(side, 'x', -1)
      balance.change(side, 'ones', -1)
      balance.change(side, 'ones', -1)
    }
    expect(balance.text).toBe('2x = 8')
    expect(balance.divisor).toBe(2)
    balance.divide()
    expect([balance.text, balance.isSolved]).toEqual(['x = 4', true])
  })

  it('không bớt được thứ không có, và không chia khi cân đang lệch', () => {
    const balance = new Balance({ x: 2, ones: 0 }, { x: 0, ones: 8 })
    expect(balance.change('left', 'ones', -1)).toBe(false)
    expect(balance.change('right', 'ones', -1)).toBe(true)
    expect(balance.divisor).toBeNull()
  })

  it('hai bên trống thì viết 0 = 0', () => {
    expect(new Balance({ x: 1, ones: 0 }, { x: 0, ones: 0 }).text).toBe('x = 0')
  })
})
