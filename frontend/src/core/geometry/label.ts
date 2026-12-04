import type { Point2D } from '../../contracts/index.ts'

/**
 * Hướng đặt tên điểm sao cho chữ không bị nét vẽ đè lên: đi ngược với "hướng
 * trung bình" của các cạnh xuất phát từ điểm đó.
 */
export function labelDirection(point: Point2D, neighbours: readonly Point2D[]): Point2D {
  const units = neighbours.flatMap((other) => {
    const d = { x: other.x - point.x, y: other.y - point.y }
    const length = Math.hypot(d.x, d.y)
    return length > 0 ? [{ x: d.x / length, y: d.y / length }] : []
  })
  const first = units[0]
  if (!first) return { x: 0, y: 1 }

  const x = -units.reduce((sum, unit) => sum + unit.x, 0)
  const y = -units.reduce((sum, unit) => sum + unit.y, 0)
  const length = Math.hypot(x, y)
  // Các cạnh triệt tiêu nhau (trung điểm của một đoạn): đi vuông góc với đoạn.
  return length < 0.05 ? { x: -first.y, y: first.x } : { x: x / length, y: y / length }
}
