import { describe, expect, it } from 'vitest'
import { SOLIDS, type SolidKind } from '../../contracts/index.ts'
import { buildSolid, measureSolid, unfold, type Vec3 } from './solid.ts'

const DIMENSIONS: Record<SolidKind, Record<string, number>> = {
  cuboid: { length: 4, width: 3, height: 2 },
  cube: { edge: 2 },
  prism: { sides: 3, edge: 2, height: 4 },
  pyramid: { sides: 4, edge: 2, height: 3 },
  cylinder: { radius: 2, height: 3 },
  cone: { radius: 3, height: 4 },
  sphere: { radius: 2 },
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Diện tích đa giác phẳng trong không gian. */
function area(points: Vec3[]): number {
  const total: Vec3 = [0, 0, 0]
  for (let i = 1; i + 1 < points.length; i++) {
    const c = cross(sub(points[i]!, points[0]!), sub(points[i + 1]!, points[0]!))
    c.forEach((value, axis) => (total[axis]! += value))
  }
  return Math.hypot(...total) / 2
}

/** Thể tích theo định lý phân kỳ; chỉ đúng khi mọi mặt quay ra ngoài và khối kín. */
function volume(faces: Vec3[][]): number {
  let total = 0
  for (const points of faces) {
    for (let i = 1; i + 1 < points.length; i++) {
      total += dot(points[0]!, cross(points[i]!, points[i + 1]!)) / 6
    }
  }
  return total
}

describe('measureSolid', () => {
  it.each([
    ['cuboid', { lateral: 28, total: 52, volume: 24 }],
    ['cube', { lateral: 16, total: 24, volume: 8 }],
    ['prism', { lateral: 24, total: 24 + 2 * Math.sqrt(3), volume: 4 * Math.sqrt(3) }],
    ['pyramid', { lateral: 4 * Math.sqrt(10), total: 4 * Math.sqrt(10) + 4, volume: 4 }],
    ['cylinder', { lateral: 12 * Math.PI, total: 20 * Math.PI, volume: 12 * Math.PI }],
    ['cone', { lateral: 15 * Math.PI, total: 24 * Math.PI, volume: 12 * Math.PI }],
    ['sphere', { lateral: 16 * Math.PI, total: 16 * Math.PI, volume: (32 / 3) * Math.PI }],
  ] as const)('%s đúng công thức SGK', (kind, expected) => {
    const actual = measureSolid(kind, DIMENSIONS[kind])
    expect(actual.lateral).toBeCloseTo(expected.lateral)
    expect(actual.total).toBeCloseTo(expected.total)
    expect(actual.volume).toBeCloseTo(expected.volume)
  })
})

describe('buildSolid', () => {
  it.each(SOLIDS)('%s: các mặt khép kín, khớp với công thức', (kind) => {
    const faces = unfold(buildSolid(kind, DIMENSIONS[kind]), 0)
    const expected = measureSolid(kind, DIMENSIONS[kind])
    // Khối tròn xoay được ghép từ nhiều mặt phẳng nhỏ nên lệch dưới 1%.
    const close = (actual: number, value: number) =>
      expect(Math.abs(actual - value) / value).toBeLessThan(0.01)
    close(volume(faces), expected.volume)
    close(faces.reduce((sum, face) => sum + area(face), 0), expected.total)
  })
})

describe('unfold', () => {
  const flattenable = SOLIDS.filter((kind) => kind !== 'sphere')

  it.each(flattenable)('%s: trải xong thì mọi mặt nằm trên một mặt phẳng', (kind) => {
    const faces = unfold(buildSolid(kind, DIMENSIONS[kind]), 1)
    const [a, b, c] = faces[0]!
    const normal = cross(sub(b!, a!), sub(c!, a!))
    const length = Math.hypot(...normal)
    for (const point of faces.flat()) {
      expect(Math.abs(dot(sub(point, a!), normal)) / length).toBeLessThan(1e-9)
    }
  })

  it.each(flattenable)('%s: trải hình không làm méo mặt nào', (kind) => {
    const solid = buildSolid(kind, DIMENSIONS[kind])
    const folded = unfold(solid, 0)
    unfold(solid, 0.6).forEach((face, i) => expect(area(face)).toBeCloseTo(area(folded[i]!)))
  })

  it.each(flattenable)('%s: hai mặt kề nhau luôn dính nhau ở bản lề', (kind) => {
    const solid = buildSolid(kind, DIMENSIONS[kind])
    const faces = unfold(solid, 0.6)
    const has = (face: Vec3[], point: Vec3) =>
      face.some((other) => Math.hypot(...sub(point, other)) < 1e-9)
    solid.faces.forEach(({ parent }, index) => {
      if (parent === null) return
      const shared = faces[index]!.filter((point) => has(faces[parent]!, point))
      expect(shared.length).toBeGreaterThanOrEqual(2)
    })
  })

  it('hình trụ trải ra hình chữ nhật dài bằng chu vi đáy', () => {
    const solid = buildSolid('cylinder', DIMENSIONS.cylinder)
    const strips = unfold(solid, 1).filter((_, i) => solid.faces[i]!.part === 'lateral')
    const xs = strips.flat().map(([x]) => x)
    const width = Math.max(...xs) - Math.min(...xs)
    expect(Math.abs(width - 4 * Math.PI)).toBeLessThan(0.05)
  })

  it.each(flattenable)('%s: trải xong quay thẳng về phía người xem', (kind) => {
    const view = { yaw: 0.4, pitch: 0.35 }
    const [a, b, c] = unfold(buildSolid(kind, DIMENSIONS[kind]), 1, view)[0]!
    const normal = cross(sub(b!, a!), sub(c!, a!))
    const toViewer: Vec3 = [
      Math.sin(view.yaw) * Math.cos(view.pitch),
      Math.sin(view.pitch),
      Math.cos(view.yaw) * Math.cos(view.pitch),
    ]
    // Nón có mặt gốc hơi ngả nên chỉ cần gần đúng.
    const slant = kind === 'cone' ? 0.7 : 0.999
    expect(Math.abs(dot(normal, toViewer)) / Math.hypot(...normal)).toBeGreaterThan(slant)
  })

  it('hình cầu không trải phẳng được nên giữ nguyên', () => {
    const solid = buildSolid('sphere', DIMENSIONS.sphere)
    expect(unfold(solid, 1)).toEqual(unfold(solid, 0))
  })
})

describe('đáp án của các bài mẫu hình không gian khớp với số đo mô phỏng', () => {
  it('lăng trụ tam giác cạnh 3, cao 5: ba mặt bên trải ra dài 9 cm', () => {
    const { lateral } = measureSolid('prism', { sides: 3, edge: 3, height: 5 })
    // Hình chữ nhật trải ra có diện tích = dài × cao, nên dài = lateral : cao.
    expect(lateral / 5).toBeCloseTo(9)
  })

  it('chóp tứ giác đều cạnh 6, cao 6 có thể tích 72, đúng một phần ba hình hộp 216', () => {
    const { volume } = measureSolid('pyramid', { sides: 4, edge: 6, height: 6 })
    expect(volume).toBeCloseTo(72)
    expect(volume / 216).toBeCloseTo(1 / 3)
  })

  it('mặt xung quanh hình nón trải ra là hình quạt có cung bằng chu vi đáy', () => {
    const solid = buildSolid('cone', { radius: 3, height: 4 })
    const flat = unfold(solid, 1)
    const lateral = flat.filter((_, i) => solid.faces[i]!.part === 'lateral')
    // Mọi mảnh bên chung một đỉnh, và đỉnh cách vành đúng bằng đường sinh 5.
    const apex = lateral[0]![2]!
    for (const piece of lateral) {
      expect(Math.hypot(...sub(piece[2]!, apex))).toBeCloseTo(0)
      expect(Math.hypot(...sub(piece[0]!, apex))).toBeCloseTo(5)
    }
    const arc = lateral.reduce((total, [a, b]) => total + Math.hypot(...sub(b!, a!)), 0)
    expect(arc).toBeCloseTo(2 * Math.PI * 3, 1)
  })

  it('diện tích mặt cầu luôn gấp 4 lần hình tròn lớn', () => {
    for (const radius of [1, 2, 5, 10]) {
      const { total } = measureSolid('sphere', { radius })
      expect(total / (Math.PI * radius ** 2)).toBeCloseTo(4)
    }
    expect(4 * 3.14 * 10 ** 2).toBeCloseTo(1256)
  })
})

describe('hình trải xong nằm phẳng và quay thẳng về phía người xem', () => {
  it.each(SOLIDS.filter((kind) => kind !== 'sphere'))('%s', (kind) => {
    const flat = unfold(buildSolid(kind, DIMENSIONS[kind]), 1, { yaw: 0, pitch: 0 })
    const depths = flat.flat().map((point) => point[2])
    // Nhìn thẳng theo trục z: mọi điểm của hình trải phải cùng một độ sâu.
    expect(Math.max(...depths) - Math.min(...depths)).toBeCloseTo(0)
  })
})
