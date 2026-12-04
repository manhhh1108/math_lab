import { describe, expect, it } from 'vitest'
import { angleAt, distance, polygonArea } from './measure.ts'

const p = (x: number, y: number) => ({ x, y })

describe('đo hình', () => {
  it('độ dài theo định lý Pythagore', () => {
    expect(distance(p(0, 0), p(3, 4))).toBe(5)
  })

  it('góc vuông bằng 90 độ, không phụ thuộc thứ tự hai cạnh', () => {
    expect(angleAt(p(1, 0), p(0, 0), p(0, 2))).toBeCloseTo(90)
    expect(angleAt(p(0, 2), p(0, 0), p(1, 0))).toBeCloseTo(90)
  })

  it('góc bẹt bằng 180 độ', () => {
    expect(angleAt(p(-1, 0), p(0, 0), p(5, 0))).toBeCloseTo(180)
  })

  it('góc không xác định khi một cạnh co về đỉnh', () => {
    expect(angleAt(p(0, 0), p(0, 0), p(1, 0))).toBeNull()
  })

  it('diện tích giống nhau dù liệt kê đỉnh theo chiều nào', () => {
    const square = [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]
    expect(polygonArea(square)).toBe(4)
    expect(polygonArea([...square].reverse())).toBe(4)
  })

  it('diện tích đa giác lõm', () => {
    expect(polygonArea([p(0, 0), p(4, 0), p(4, 4), p(2, 1), p(0, 4)])).toBe(10)
  })
})
