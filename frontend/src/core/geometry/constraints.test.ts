import { describe, expect, it } from 'vitest'
import { paramOf, pointAt, snapToGrid, type Path } from './constraints.ts'

const segment: Path = { kind: 'line', p: { x: 0, y: 0 }, d: { x: 4, y: 0 }, bounded: true }
const line: Path = { ...segment, bounded: false }
const circle: Path = { kind: 'circle', center: { x: 1, y: 1 }, radius: 2 }

/** Chiếu một điểm bất kỳ lên đường — đúng thao tác xảy ra khi học sinh kéo. */
const project = (path: Path, x: number, y: number) => pointAt(path, paramOf(path, { x, y }))

describe('ràng buộc kéo thả', () => {
  it('điểm trên đoạn thẳng được chiếu vuông góc xuống đoạn', () => {
    expect(project(segment, 1, 3)).toEqual({ x: 1, y: 0 })
  })

  it('điểm trên đoạn thẳng không vượt qua hai đầu mút', () => {
    expect(project(segment, 9, 1)).toEqual({ x: 4, y: 0 })
    expect(project(segment, -9, 1)).toEqual({ x: 0, y: 0 })
  })

  it('điểm trên đường thẳng được đi ra ngoài hai điểm dựng', () => {
    expect(project(line, 9, 1)).toEqual({ x: 9, y: 0 })
  })

  it('điểm trên đường tròn luôn cách tâm đúng bán kính', () => {
    const point = project(circle, 1, 9)
    expect(point.x).toBeCloseTo(1)
    expect(point.y).toBeCloseTo(3)
  })

  it('đoạn suy biến thành một điểm không sinh ra NaN', () => {
    const degenerate: Path = { ...segment, d: { x: 0, y: 0 } }
    expect(project(degenerate, 5, 5)).toEqual({ x: 0, y: 0 })
  })

  it('hút điểm về mắt lưới gần nhất', () => {
    expect(snapToGrid({ x: 1.6, y: -2.4 })).toEqual({ x: 2, y: -2 })
  })
})
