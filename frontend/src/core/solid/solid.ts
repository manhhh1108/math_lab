import type { SolidKind } from '../../contracts/index.ts'

/** Trục x sang phải, y lên trên, z hướng về phía người xem. */
export type Vec3 = [number, number, number]

export interface SolidFace {
  /** Các đỉnh khi khối còn gấp kín, ngược chiều kim đồng hồ nhìn từ bên ngoài. */
  points: Vec3[]
  part: 'base' | 'lateral'
  /** `outline[i]`: có vẽ nét cạnh từ đỉnh `i` tới đỉnh kế tiếp không. */
  outline: boolean[]
  /** Mặt mà mặt này dính vào khi trải; `null` là mặt gốc đứng yên. */
  parent: number | null
  /** Cạnh chung với mặt cha, đóng vai trò bản lề. */
  hinge?: [Vec3, Vec3]
}

/** Mặt cha luôn đứng trước mặt con trong `faces`. */
export interface Solid {
  faces: SolidFace[]
  /** Góc (radian) phải dựng mặt gốc lên để nó quay về phía trước. */
  standUp: number
}

export interface SolidMeasures {
  lateral: number
  total: number
  volume: number
}

/** Hướng nhìn: lệch sang phải và cao lên bao nhiêu radian so với chính diện. */
export interface Viewpoint {
  yaw: number
  pitch: number
}

type Dimensions = Readonly<Record<string, number>>

/** Đường tròn được thay bằng đa giác đều nhiều cạnh, sai số chiều dài khoảng 0,04%. */
const CIRCLE_SIDES = 64

/* ----------------------------------------------------- Diện tích, thể tích */

export function measureSolid(kind: SolidKind, dimensions: Dimensions): SolidMeasures {
  const size = (key: string) => dimensions[key] ?? 0
  const h = size('height')
  const r = size('radius')
  const edge = size('edge')
  const n = sideCount(dimensions)
  /** Trung đoạn của đáy: khoảng cách từ tâm tới một cạnh đáy. */
  const apothem = edge / (2 * Math.tan(Math.PI / n))

  /** Khối có hai đáy bằng nhau: hộp, lăng trụ, trụ. */
  const upright = (perimeter: number, base: number): SolidMeasures => ({
    lateral: perimeter * h,
    total: perimeter * h + 2 * base,
    volume: base * h,
  })
  /** Khối có một đỉnh nhọn: chóp, nón. `slant` là trung đoạn hoặc đường sinh. */
  const pointed = (perimeter: number, base: number, slant: number): SolidMeasures => ({
    lateral: (perimeter * slant) / 2,
    total: (perimeter * slant) / 2 + base,
    volume: (base * h) / 3,
  })

  switch (kind) {
    case 'cuboid':
      return upright(2 * (size('length') + size('width')), size('length') * size('width'))
    case 'cube':
      return { lateral: 4 * edge ** 2, total: 6 * edge ** 2, volume: edge ** 3 }
    case 'prism':
      return upright(n * edge, (n * edge * apothem) / 2)
    case 'pyramid':
      return pointed(n * edge, (n * edge * apothem) / 2, Math.hypot(h, apothem))
    case 'cylinder':
      return upright(2 * Math.PI * r, Math.PI * r ** 2)
    case 'cone':
      return pointed(2 * Math.PI * r, Math.PI * r ** 2, Math.hypot(h, r))
    case 'sphere': {
      const surface = 4 * Math.PI * r ** 2
      return { lateral: surface, total: surface, volume: (surface * r) / 3 }
    }
  }
}

/* --------------------------------------------------------------- Dựng khối */

export function buildSolid(kind: SolidKind, dimensions: Dimensions): Solid {
  const size = (key: string) => dimensions[key] ?? 0
  const n = sideCount(dimensions)
  const regularBase = () => polygon(n, size('edge') / (2 * Math.sin(Math.PI / n)))

  switch (kind) {
    case 'cuboid':
      return upright(rectangle(size('length'), size('width')), size('height'), false)
    case 'cube':
      return upright(rectangle(size('edge'), size('edge')), size('edge'), false)
    case 'prism':
      return upright(regularBase(), size('height'), false)
    case 'cylinder':
      return upright(polygon(CIRCLE_SIDES, size('radius')), size('height'), true)
    case 'pyramid':
      return pyramid(regularBase(), size('height'))
    case 'cone':
      return cone(polygon(CIRCLE_SIDES, size('radius')), size('height'))
    case 'sphere':
      return sphere(size('radius'))
  }
}

/** Đỉnh đáy `[x, z]`; cạnh đầu tiên nằm phía trước, đi dần sang phải rồi ra sau. */
type Base = [number, number][]

function sideCount({ sides = 4 }: Dimensions): number {
  return Math.min(12, Math.max(3, Math.round(sides)))
}

function rectangle(length: number, width: number): Base {
  const x = length / 2
  const z = width / 2
  return [[-x, z], [x, z], [x, -z], [-x, -z]]
}

function polygon(sides: number, radius: number): Base {
  return Array.from({ length: sides }, (_, k) => {
    const angle = ((k - 0.5) * 2 * Math.PI) / sides
    return [radius * Math.sin(angle), radius * Math.cos(angle)]
  })
}

/**
 * Thứ tự trải các mặt bên: bắt đầu từ mặt trước, trải dần sang phải và sang trái,
 * nên đường cắt nằm phía sau. Trả về `[mặt bên, mặt bên mà nó dính vào]`.
 */
function chain(count: number): [number, number | null][] {
  const half = Math.floor(count / 2)
  const order: [number, number | null][] = [[0, null]]
  for (let i = 1; i <= half; i++) order.push([i, i - 1])
  for (let i = count - 1; i > half; i--) order.push([i, (i + 1) % count])
  return order
}

/** Dựng dải mặt bên trải nối tiếp nhau, dùng chung cho lăng trụ, trụ và nón. */
function lateralChain(
  base: Base,
  smooth: boolean,
  pointsOf: (left: [number, number], right: [number, number]) => Vec3[],
): SolidFace[] {
  const count = base.length
  const half = Math.floor(count / 2)
  const order = chain(count)
  return order.map(([side, parentSide]) => {
    const points = pointsOf(base[side]!, base[(side + 1) % count]!)
    const last = points.length - 1
    // Cạnh 1 là cạnh bên phải, cạnh cuối là cạnh bên trái.
    const isRight = parentSide !== null && side <= half
    const hinge: [Vec3, Vec3] = isRight ? [points[last]!, points[0]!] : [points[1]!, points[2]!]
    // Mặt cong chỉ vẽ nét ở vành đáy và ở đường cắt.
    const outline = points.map((_, edge) => {
      if (!smooth) return true
      if (edge === 1) return side === half
      if (edge === last) return side === half + 1
      return true
    })
    return {
      points,
      part: 'lateral',
      outline,
      parent: parentSide === null ? null : order.findIndex(([each]) => each === parentSide),
      ...(parentSide === null ? {} : { hinge }),
    }
  })
}

const baseFace = (points: Vec3[], hinge: [Vec3, Vec3]): SolidFace => ({
  points,
  part: 'base',
  outline: points.map(() => true),
  parent: 0,
  hinge,
})

function upright(base: Base, height: number, smooth: boolean): Solid {
  const at = (y: number) => ([x, z]: [number, number]): Vec3 => [x, y, z]
  const bottom = at(-height / 2)
  const top = at(height / 2)
  const faces = lateralChain(base, smooth, (left, right) => [
    bottom(left),
    bottom(right),
    top(right),
    top(left),
  ])
  faces.push(
    baseFace(base.map(top), [top(base[0]!), top(base[1]!)]),
    baseFace(base.map(bottom).reverse(), [bottom(base[0]!), bottom(base[1]!)]),
  )
  return { faces, standUp: 0 }
}

function cone(base: Base, height: number): Solid {
  const apex: Vec3 = [0, height / 2, 0]
  const bottom = ([x, z]: [number, number]): Vec3 => [x, -height / 2, z]
  const faces = lateralChain(base, true, (left, right) => [bottom(left), bottom(right), apex])
  faces.push(baseFace(base.map(bottom).reverse(), [bottom(base[0]!), bottom(base[1]!)]))
  // Mặt gốc (tam giác phía trước) ngả ra sau chứ không đứng thẳng như mặt bên của
  // trụ. Phải dựng nó lên đúng góc ngả này thì hình quạt trải xong mới nhìn thẳng.
  // Cạnh đáy phía trước đối xứng qua trục z nên khoảng cách từ tâm tới nó là z.
  const toFront = (base[0]![1] + base[1]![1]) / 2
  return { faces, standUp: Math.atan2(toFront, height) }
}

/** Hình chóp đều trải thành hình sao: đáy ở giữa, các mặt bên bật ra xung quanh. */
function pyramid(base: Base, height: number): Solid {
  const apex: Vec3 = [0, height / 2, 0]
  const corners = base.map(([x, z]): Vec3 => [x, -height / 2, z])
  const sides = corners.map((left, i): SolidFace => {
    const right = corners[(i + 1) % corners.length]!
    return {
      points: [left, right, apex],
      part: 'lateral',
      outline: [true, true, true],
      parent: 0,
      hinge: [left, right],
    }
  })
  const bottom: SolidFace = {
    points: corners.toReversed(),
    part: 'base',
    outline: corners.map(() => true),
    parent: null,
  }
  return { faces: [bottom, ...sides], standUp: Math.PI / 2 }
}

/** Ghép từ các mảnh kinh tuyến – vĩ tuyến; không mảnh nào có bản lề. */
function sphere(radius: number): Solid {
  const rows = 24
  const columns = 48
  const point = (row: number, column: number): Vec3 => {
    const latitude = (row / rows - 0.5) * Math.PI
    const longitude = (column / columns) * 2 * Math.PI
    const ring = radius * Math.cos(latitude)
    return [
      ring * Math.sin(longitude),
      radius * Math.sin(latitude),
      ring * Math.cos(longitude),
    ]
  }
  const faces: SolidFace[] = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      faces.push({
        points: [
          point(row, column),
          point(row, column + 1),
          point(row + 1, column + 1),
          point(row + 1, column),
        ],
        part: 'lateral',
        // Chỉ vẽ đường xích đạo.
        outline: [row === rows / 2, false, false, false],
        parent: null,
      })
    }
  }
  return { faces, standUp: 0 }
}

/* --------------------------------------------------------------- Trải hình */

/**
 * Vị trí các mặt khi đã trải được `t` (0 là gấp kín, 1 là phẳng hẳn).
 *
 * Các mặt nối nhau thành **cây bản lề**. Mỗi mặt quay quanh cạnh chung với mặt
 * cha một góc vừa đủ để hai mặt nằm ngang nhau, sau đó đi theo mọi chuyển động
 * của mặt cha – giống cánh tay, cổ tay và ngón tay.
 *
 * Mặt gốc quay dần về phía `view`, nên hình trải xong được nhìn thẳng, không méo.
 */
export function unfold(
  { faces, standUp }: Solid,
  t: number,
  view: Viewpoint = { yaw: 0, pitch: 0 },
): Vec3[][] {
  const center: Vec3 = [0, 0, 0]
  const place: ((point: Vec3) => Vec3)[] = []
  faces.forEach((face, index) => {
    if (face.parent === null || !face.hinge) {
      place[index] = (point) => {
        const tilted = rotate(point, center, [1, 0, 0], (standUp - view.pitch) * t)
        return rotate(tilted, center, [0, 1, 0], view.yaw * t)
      }
      return
    }
    const [start, end] = face.hinge
    const axis = normalize(subtract(end, start))
    const own = normalOf(face.points)
    const target = normalOf(faces[face.parent]!.points)
    // Góc có dấu, quay pháp tuyến của mặt này trùng với pháp tuyến của mặt cha.
    const angle = Math.atan2(dot(axis, cross(own, target)), dot(own, target))
    const followParent = place[face.parent]!
    place[index] = (point) => followParent(rotate(point, start, axis, angle * t))
  })
  return faces.map(({ points }, index) => points.map(place[index]!))
}

/* ------------------------------------------------------------------ Vectơ */

const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

function normalize(v: Vec3): Vec3 {
  const length = Math.hypot(...v) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}

function normalOf([a, b, c]: Vec3[]): Vec3 {
  return normalize(cross(subtract(b!, a!), subtract(c!, a!)))
}

/** Quay điểm quanh trục đi qua `origin` theo công thức Rodrigues. */
function rotate(point: Vec3, origin: Vec3, axis: Vec3, angle: number): Vec3 {
  const p = subtract(point, origin)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const side = cross(axis, p)
  const along = dot(axis, p) * (1 - cos)
  const turned = (i: 0 | 1 | 2) => origin[i] + p[i] * cos + side[i] * sin + axis[i] * along
  return [turned(0), turned(1), turned(2)]
}
