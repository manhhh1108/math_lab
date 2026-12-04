import type { Point2D } from '../../contracts/index.ts'

/** Đường thẳng qua `p` theo hướng `d`; `bounded` nghĩa là đoạn từ `p` tới `p + d`. */
export interface LinePath {
  kind: 'line'
  p: Point2D
  d: Point2D
  bounded: boolean
}

export interface CirclePath {
  kind: 'circle'
  center: Point2D
  radius: number
}

export type Path = LinePath | CirclePath

/**
 * Vị trí trên đường gần `target` nhất, dưới dạng **một con số**: tỉ lệ dọc theo
 * đường thẳng, hoặc góc trên đường tròn. Lưu con số này thay cho toạ độ thì
 * điểm giữ nguyên chỗ tương đối khi chính đường đó di chuyển.
 *
 * Ràng buộc viết thành hàm thuần tuý – học từ `useMovablePoint` của Mafs.
 */
export function paramOf(path: Path, target: Point2D): number {
  if (path.kind === 'circle') {
    return Math.atan2(target.y - path.center.y, target.x - path.center.x)
  }
  const { p, d, bounded } = path
  const lengthSquared = d.x * d.x + d.y * d.y
  if (lengthSquared === 0) return 0

  // Hình chiếu vuông góc: tích vô hướng chia bình phương độ dài.
  const t = ((target.x - p.x) * d.x + (target.y - p.y) * d.y) / lengthSquared
  return bounded ? Math.min(1, Math.max(0, t)) : t
}

export function pointAt(path: Path, param: number): Point2D {
  return path.kind === 'circle'
    ? {
        x: path.center.x + path.radius * Math.cos(param),
        y: path.center.y + path.radius * Math.sin(param),
      }
    : { x: path.p.x + param * path.d.x, y: path.p.y + param * path.d.y }
}

/** Mắt lưới nguyên gần nhất. */
export function snapToGrid(target: Point2D): Point2D {
  return { x: Math.round(target.x), y: Math.round(target.y) }
}
