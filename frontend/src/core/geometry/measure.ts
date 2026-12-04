import type { Point2D } from '../../contracts/index.ts'

export function distance(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Số đo góc `avb` (0–180 độ), hoặc `null` nếu một cạnh có độ dài 0. */
export function angleAt(a: Point2D, v: Point2D, b: Point2D): number | null {
  const u = { x: a.x - v.x, y: a.y - v.y }
  const w = { x: b.x - v.x, y: b.y - v.y }
  const cross = u.x * w.y - u.y * w.x
  const dot = u.x * w.x + u.y * w.y
  if (distance(a, v) === 0 || distance(b, v) === 0) return null
  // atan2 chính xác hơn arccos khi góc gần 0 hoặc 180 độ.
  return (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI
}

/** Diện tích đa giác theo công thức dây giày (Shoelace) – học từ euclid.js. */
export function polygonArea(vertices: readonly Point2D[]): number {
  let doubled = 0
  vertices.forEach((current, index) => {
    const next = vertices[(index + 1) % vertices.length]!
    doubled += current.x * next.y - next.x * current.y
  })
  return Math.abs(doubled) / 2
}
