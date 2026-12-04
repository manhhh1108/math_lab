import type { Point2D } from '../../contracts/index.ts'

/* ------------------------------------------------------- Mô hình diện tích */

export interface AreaPiece {
  name: 'a²' | 'ab' | 'b²'
  x: number
  y: number
  width: number
  height: number
}

/**
 * Hình vuông cạnh `a + b` bị hai vách chia thành bốn mảnh. `t` từ 0 tới 1 tách các
 * mảnh ra xa nhau để thấy có **hai** mảnh `ab`.
 */
export function squareOfSumPieces(a: number, b: number, t: number): AreaPiece[] {
  const start = a + (a + b) * 0.15 * t
  return [
    { name: 'a²', x: 0, y: 0, width: a, height: a },
    { name: 'ab', x: start, y: 0, width: b, height: a },
    { name: 'ab', x: 0, y: start, width: a, height: b },
    { name: 'b²', x: start, y: start, width: b, height: b },
  ]
}

/**
 * Bốn tam giác vuông bằng nhau đặt trong hình vuông cạnh `a + b`.
 *
 * Khi `t = 0` chúng chừa lại hình vuông cạnh `c`; khi `t = 1` chúng chừa lại hai hình
 * vuông cạnh `a` và `b`. Tam giác chỉ trượt đi nên phần chừa lại có diện tích không
 * đổi, suy ra `c² = a² + b²`.
 */
export function pythagorasTriangles(a: number, b: number, t: number): Point2D[][] {
  const s = a + b
  const slide = (dx: number, dy: number, corners: [number, number][]) =>
    corners.map(([x, y]) => ({ x: x + dx * t, y: y + dy * t }))
  return [
    slide(0, 0, [[0, 0], [a, 0], [0, b]]),
    slide(0, b, [[s, 0], [s, a], [a, 0]]),
    slide(-b, -a, [[s, s], [b, s], [s, a]]),
    slide(a, 0, [[0, s], [0, b], [b, s]]),
  ]
}

/* ---------------------------------------------------------- Cân thăng bằng */

export interface BalanceSide {
  /** Số hộp giống nhau, mỗi hộp nặng `x`. */
  x: number
  /** Số quả cân nặng 1 đơn vị. */
  ones: number
}

/** Nhiều hơn nữa thì hình trên đĩa cân không còn chỗ. */
const MAX_ON_PAN = 20

export type SideName = 'left' | 'right'

/** Phương trình bậc nhất dưới dạng hai đĩa cân. */
export class Balance {
  readonly left: BalanceSide
  readonly right: BalanceSide
  /** Khối lượng thật của một hộp: nghiệm của phương trình ban đầu. */
  private readonly boxWeight: number

  constructor(left: BalanceSide, right: BalanceSide) {
    this.left = { ...left }
    this.right = { ...right }
    this.boxWeight = (right.ones - left.ones) / (left.x - right.x)
  }

  /** −1: đĩa trái nhẹ hơn, 0: thăng bằng, 1: đĩa trái nặng hơn. */
  get tilt(): -1 | 0 | 1 {
    const difference =
      (this.left.x - this.right.x) * this.boxWeight + this.left.ones - this.right.ones
    if (Math.abs(difference) < 1e-9) return 0
    return difference < 0 ? -1 : 1
  }

  get text(): string {
    return `${describe(this.left)} ${['<', '=', '>'][this.tilt + 1]} ${describe(this.right)}`
  }

  get isSolved(): boolean {
    const alone = (one: BalanceSide, other: BalanceSide) =>
      one.x === 1 && one.ones === 0 && other.x === 0
    return this.tilt === 0 && (alone(this.left, this.right) || alone(this.right, this.left))
  }

  /** Số lớn nhất chia hết mọi thứ trên cả hai đĩa; `null` nếu không chia đều được. */
  get divisor(): number | null {
    if (this.tilt !== 0) return null
    const found = [this.left.x, this.left.ones, this.right.x, this.right.ones].reduce(gcd)
    return found > 1 ? found : null
  }

  /** Thêm hoặc bớt một vật ở **một** đĩa. Trả về `false` nếu không còn gì để bớt hoặc đĩa đã đầy. */
  change(side: SideName, kind: keyof BalanceSide, amount: 1 | -1): boolean {
    const next = this[side][kind] + amount
    if (next < 0 || next > MAX_ON_PAN) return false
    this[side][kind] = next
    return true
  }

  divide(): void {
    const { divisor } = this
    if (!divisor) return
    for (const side of [this.left, this.right]) {
      side.x /= divisor
      side.ones /= divisor
    }
  }
}

function describe({ x, ones }: BalanceSide): string {
  const terms = []
  if (x > 0) terms.push(x === 1 ? 'x' : `${x}x`)
  if (ones > 0 || x === 0) terms.push(String(ones))
  return terms.join(' + ')
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}
