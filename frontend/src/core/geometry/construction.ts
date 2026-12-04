import type { ConstructionStep, Point2D } from '../../contracts/index.ts'
import {
  paramOf,
  pointAt,
  snapToGrid,
  type CirclePath,
  type LinePath,
  type Path,
} from './constraints.ts'
import { DependencyGraph } from './DependencyGraph.ts'
import { angleAt, distance, polygonArea } from './measure.ts'

export type MeasureUnit = 'length' | 'angle' | 'area' | 'ratio'

export type GeometryValue =
  | ({ kind: 'point' } & Point2D)
  | LinePath
  | CirclePath
  | { kind: 'polygon'; vertices: Point2D[] }
  /** `at` là chỗ đặt nhãn số đo trên hình. */
  | { kind: 'measure'; amount: number; unit: MeasureUnit; at: Point2D }

type ValueOf<K extends GeometryValue['kind']> = Extract<GeometryValue, { kind: K }>

const EPSILON = 1e-9

/**
 * Mô hình hình học động: giữ toạ độ, ràng buộc và số đo, hoàn toàn không biết
 * tới JSXGraph. Kịch bản phải qua `ExperimentSpecSchema` trước khi vào đây.
 *
 * Đối tượng không xác định (giao điểm của hai đường song song…) có giá trị
 * `null`, và mọi đối tượng dựng từ nó cũng `null` cho tới khi nó xuất hiện lại.
 */
export class GeometryModel {
  private readonly steps = new Map<string, ConstructionStep>()
  private readonly graph: DependencyGraph
  private readonly values = new Map<string, GeometryValue | null>()
  private readonly snap: boolean

  /** Vị trí học sinh đã kéo tới: toạ độ của `point`, tham số của `pointOn`. */
  private readonly positions = new Map<string, Point2D>()
  private readonly params = new Map<string, number>()

  constructor(
    steps: readonly ConstructionStep[],
    options: { snapToGrid?: boolean } = {},
  ) {
    this.snap = options.snapToGrid ?? false
    for (const step of steps) this.steps.set(step.id, step)
    this.graph = new DependencyGraph(
      steps.map(({ id, inputs }) => ({ id, parents: inputs })),
    )
    this.reset()
  }

  value(id: string): GeometryValue | null {
    return this.values.get(id) ?? null
  }

  isDraggable(id: string): boolean {
    const step = this.steps.get(id)
    return !!step && !step.locked && (step.type === 'point' || step.type === 'pointOn')
  }

  /** Kéo một điểm; trả về id các đối tượng đã tính lại. */
  drag(id: string, target: Point2D): string[] {
    const step = this.steps.get(id)
    if (!step || !this.isDraggable(id)) return []

    if (step.type === 'point') {
      this.positions.set(id, this.snap ? snapToGrid(target) : { ...target })
    } else {
      const path = this.value(step.inputs[0]!)
      if (!path) return []
      this.params.set(id, paramOf(path as Path, target))
    }

    const affected = this.graph.affectedBy(id)
    for (const each of affected) this.recompute(each)
    return affected
  }

  reset(): void {
    this.positions.clear()
    this.params.clear()
    // Hợp đồng bắt buộc "dựng trước, dùng sau" nên thứ tự khai báo là đủ.
    for (const id of this.steps.keys()) this.recompute(id)
  }

  private recompute(id: string): void {
    const step = this.steps.get(id)!
    const inputs = step.inputs.map((input) => this.value(input))
    this.values.set(
      id,
      inputs.includes(null) ? null : this.compute(step, inputs as GeometryValue[]),
    )
  }

  private compute(step: ConstructionStep, inputs: GeometryValue[]): GeometryValue | null {
    const points = inputs as ValueOf<'point'>[]
    const [a, b, c] = points
    const home = { x: Number(step.options.x), y: Number(step.options.y) }

    switch (step.type) {
      case 'point':
        return point(this.positions.get(step.id) ?? home)
      case 'pointOn': {
        const path = inputs[0] as Path
        const param = this.params.get(step.id) ?? paramOf(path, home)
        this.params.set(step.id, param)
        return point(pointAt(path, param))
      }
      case 'segment':
        return lineFrom(a!, minus(b!, a!), true)
      case 'line':
        return lineFrom(a!, minus(b!, a!))
      case 'circle':
        return {
          kind: 'circle',
          center: a!,
          radius: b ? distance(a!, b) : Number(step.options.radius),
        }
      case 'polygon':
        return { kind: 'polygon', vertices: points }
      case 'midpoint':
        return point(middle([a!, b!]))
      case 'perpendicular': {
        const { d } = inputs[0] as LinePath
        return lineFrom(b!, unit({ x: -d.y, y: d.x }))
      }
      case 'parallel':
        return lineFrom(b!, unit((inputs[0] as LinePath).d))
      case 'angleBisector':
        return bisector(a!, b!, c!)
      case 'intersection':
        return intersect(inputs[0] as Path, inputs[1] as Path, Number(step.options.index ?? 0))
      case 'distance':
        return { kind: 'measure', unit: 'length', amount: distance(a!, b!), at: middle([a!, b!]) }
      case 'angle': {
        const amount = angleAt(a!, b!, c!)
        const direction = bisector(a!, b!, c!)
        if (amount === null || !direction) return null
        return {
          kind: 'measure',
          unit: 'angle',
          amount,
          at: pointAt(direction, 1),
        }
      }
      case 'area': {
        const { vertices } = inputs[0] as ValueOf<'polygon'>
        return {
          kind: 'measure',
          unit: 'area',
          amount: polygonArea(vertices),
          at: middle(vertices),
        }
      }
      case 'sum': {
        const measures = inputs as ValueOf<'measure'>[]
        return {
          kind: 'measure',
          unit: measures[0]!.unit,
          amount: measures.reduce((total, { amount }) => total + amount, 0),
          at: home,
        }
      }
      case 'ratio': {
        const [top, bottom] = inputs as ValueOf<'measure'>[]
        // Mẫu bằng 0 thì tỉ số không xác định; nhãn tự ẩn như mọi đối tượng `null`.
        return bottom!.amount < EPSILON
          ? null
          : { kind: 'measure', unit: 'ratio', amount: top!.amount / bottom!.amount, at: home }
      }
    }
  }
}

function point({ x, y }: Point2D): ValueOf<'point'> {
  return { kind: 'point', x, y }
}

function minus(a: Point2D, b: Point2D): Point2D {
  return { x: a.x - b.x, y: a.y - b.y }
}

function unit({ x, y }: Point2D): Point2D {
  const length = Math.hypot(x, y)
  return length === 0 ? { x: 0, y: 0 } : { x: x / length, y: y / length }
}

function middle(points: readonly Point2D[]): Point2D {
  const total = points.reduce((sum, { x, y }) => ({ x: sum.x + x, y: sum.y + y }), { x: 0, y: 0 })
  return { x: total.x / points.length, y: total.y / points.length }
}

/** `null` khi hai điểm dựng trùng nhau: không có đường thẳng xác định. */
function lineFrom(p: Point2D, d: Point2D, bounded = false): LinePath | null {
  return d.x === 0 && d.y === 0
    ? null
    : { kind: 'line', p: { x: p.x, y: p.y }, d, bounded }
}

/** Phân giác góc `avb`: cộng hai vectơ đơn vị dọc theo hai cạnh. */
function bisector(a: Point2D, v: Point2D, b: Point2D): LinePath | null {
  const u = unit(minus(a, v))
  const w = unit(minus(b, v))
  const sum = { x: u.x + w.x, y: u.y + w.y }
  if (distance(a, v) === 0 || distance(b, v) === 0) return null
  // Góc bẹt: hai vectơ triệt tiêu nhau, phân giác là đường vuông góc.
  return lineFrom(v, Math.hypot(sum.x, sum.y) < EPSILON ? { x: -u.y, y: u.x } : unit(sum))
}

function intersect(first: Path, second: Path, index: number): ValueOf<'point'> | null {
  if (first.kind === 'circle' && second.kind === 'circle') {
    return circlesIntersection(first, second, index)
  }
  if (first.kind === 'circle') return intersect(second, first, index)

  const t =
    second.kind === 'circle'
      ? lineCircleParam(first, second, index)
      : lineLineParam(first, second)
  if (t === null || !within(first, t)) return null

  const found = pointAt(first, t)
  if (second.kind === 'line' && !within(second, paramOf({ ...second, bounded: false }, found))) {
    return null
  }
  return point(found)
}

function within({ bounded }: LinePath, t: number): boolean {
  return !bounded || (t >= -EPSILON && t <= 1 + EPSILON)
}

function lineLineParam(first: LinePath, second: LinePath): number | null {
  const cross = first.d.x * second.d.y - first.d.y * second.d.x
  // So tương đối theo độ dài để hai đường gần song song vẫn phân biệt đúng.
  const scale = Math.hypot(first.d.x, first.d.y) * Math.hypot(second.d.x, second.d.y)
  if (Math.abs(cross) <= EPSILON * scale) return null
  const gap = minus(second.p, first.p)
  return (gap.x * second.d.y - gap.y * second.d.x) / cross
}

/** Giải phương trình bậc hai |p + t·d − tâm|² = r²; `index` 0 là nghiệm nhỏ. */
function lineCircleParam({ p, d }: LinePath, circle: CirclePath, index: number): number | null {
  const f = minus(p, circle.center)
  const a = d.x * d.x + d.y * d.y
  const halfB = f.x * d.x + f.y * d.y
  const delta = halfB * halfB - a * (f.x * f.x + f.y * f.y - circle.radius ** 2)
  if (delta < -EPSILON * a) return null
  const root = Math.sqrt(Math.max(0, delta))
  return (-halfB + (index === 0 ? -root : root)) / a
}

/** `index` 0 là giao điểm bên trái khi đi từ tâm thứ nhất sang tâm thứ hai. */
function circlesIntersection(
  first: CirclePath,
  second: CirclePath,
  index: number,
): ValueOf<'point'> | null {
  const gap = distance(first.center, second.center)
  if (gap === 0) return null
  const along = (gap ** 2 + first.radius ** 2 - second.radius ** 2) / (2 * gap)
  const heightSquared = first.radius ** 2 - along ** 2
  if (heightSquared < -EPSILON) return null

  const height = Math.sqrt(Math.max(0, heightSquared)) * (index === 0 ? 1 : -1)
  const e = unit(minus(second.center, first.center))
  return point({
    x: first.center.x + along * e.x - height * e.y,
    y: first.center.y + along * e.y + height * e.x,
  })
}
