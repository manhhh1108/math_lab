import { describe, expect, it } from 'vitest'
import type { ConstructionStep } from '../../contracts/index.ts'
import { PARALLELOGRAM_AREA_SPEC } from '../../contracts/fixtures-geometry.ts'
import { GeometryModel } from './construction.ts'

const step = (
  id: string,
  type: ConstructionStep['type'],
  inputs: string[] = [],
  options: Record<string, unknown> = {},
  locked = false,
): ConstructionStep => ({ id, type, inputs, options, locked })

const point = (id: string, x: number, y: number) => step(id, 'point', [], { x, y })

/** Tam giác A(0;4) B(-3;0) C(3;0) — nền chung của phần lớn test. */
const TRIANGLE = [point('A', 0, 4), point('B', -3, 0), point('C', 3, 0)]

function expectPoint(model: GeometryModel, id: string, x: number, y: number) {
  const value = model.value(id)
  expect(value?.kind).toBe('point')
  if (value?.kind !== 'point') return
  expect(value.x).toBeCloseTo(x)
  expect(value.y).toBeCloseTo(y)
}

function measured(model: GeometryModel, id: string): number {
  const value = model.value(id)
  if (value?.kind !== 'measure') throw new Error(`${id} không phải số đo`)
  return value.amount
}

describe('GeometryModel', () => {
  it('trung điểm giữ nguyên ràng buộc khi kéo đầu mút', () => {
    const model = new GeometryModel([...TRIANGLE, step('M', 'midpoint', ['A', 'B'])])
    expectPoint(model, 'M', -1.5, 2)

    const changed = model.drag('A', { x: 1, y: 6 })

    expectPoint(model, 'M', -1, 3)
    expect(changed).toEqual(['A', 'M'])
  })

  it('đường vuông góc cắt đáy tại chân đường cao', () => {
    const model = new GeometryModel([
      ...TRIANGLE,
      step('BC', 'segment', ['B', 'C']),
      step('h', 'perpendicular', ['BC', 'A']),
      step('H', 'intersection', ['h', 'BC']),
    ])
    model.drag('A', { x: 2, y: 5 })
    expectPoint(model, 'H', 2, 0)
  })

  it('giao điểm biến mất khi nằm ngoài đoạn, rồi hiện lại', () => {
    const model = new GeometryModel([
      ...TRIANGLE,
      step('BC', 'segment', ['B', 'C']),
      step('h', 'perpendicular', ['BC', 'A']),
      step('H', 'intersection', ['h', 'BC']),
      step('AH', 'segment', ['A', 'H']),
    ])

    model.drag('A', { x: 8, y: 5 })
    expect(model.value('H')).toBeNull()
    expect(model.value('AH')).toBeNull()

    model.drag('A', { x: 0, y: 5 })
    expectPoint(model, 'H', 0, 0)
  })

  it('hai đường thẳng song song không có giao điểm', () => {
    const model = new GeometryModel([
      ...TRIANGLE,
      step('BC', 'line', ['B', 'C']),
      step('d', 'parallel', ['BC', 'A']),
      step('X', 'intersection', ['d', 'BC']),
    ])
    expect(model.value('X')).toBeNull()
  })

  it('phân giác chia góc thành hai phần bằng nhau', () => {
    const model = new GeometryModel([
      ...TRIANGLE,
      step('BC', 'segment', ['B', 'C']),
      step('pg', 'angleBisector', ['B', 'A', 'C']),
      step('D', 'intersection', ['pg', 'BC']),
      step('g1', 'angle', ['B', 'A', 'D']),
      step('g2', 'angle', ['D', 'A', 'C']),
    ])
    model.drag('C', { x: 7, y: 0 })
    expect(measured(model, 'g1')).toBeCloseTo(measured(model, 'g2'))
  })

  it('phân giác của góc bẹt vuông góc với hai cạnh', () => {
    const model = new GeometryModel([
      point('A', -2, 0),
      point('O', 0, 0),
      point('B', 2, 0),
      step('pg', 'angleBisector', ['A', 'O', 'B']),
    ])
    const value = model.value('pg')
    if (value?.kind !== 'line') throw new Error('phải là đường thẳng')
    expect(value.d.x).toBeCloseTo(0)
    expect(Math.abs(value.d.y)).toBeCloseTo(1)
  })

  it('đường thẳng cắt đường tròn tại hai điểm phân biệt theo index', () => {
    const steps = [
      point('O', 0, 0),
      point('P', -5, 0),
      point('Q', 5, 0),
      step('c', 'circle', ['O'], { radius: 2 }),
      step('d', 'line', ['P', 'Q']),
      step('X', 'intersection', ['d', 'c'], { index: 0 }),
      step('Y', 'intersection', ['c', 'd'], { index: 1 }),
    ]
    const model = new GeometryModel(steps)
    expectPoint(model, 'X', -2, 0)
    expectPoint(model, 'Y', 2, 0)
  })

  it('hai đường tròn cắt nhau', () => {
    const model = new GeometryModel([
      point('O', 0, 0),
      point('I', 6, 0),
      step('c1', 'circle', ['O'], { radius: 5 }),
      step('c2', 'circle', ['I'], { radius: 5 }),
      step('X', 'intersection', ['c1', 'c2'], { index: 0 }),
      step('Y', 'intersection', ['c1', 'c2'], { index: 1 }),
    ])
    expectPoint(model, 'X', 3, 4)
    expectPoint(model, 'Y', 3, -4)

    model.drag('I', { x: 20, y: 0 })
    expect(model.value('X')).toBeNull()
  })

  it('điểm trên đoạn giữ nguyên tỉ lệ khi đoạn di chuyển', () => {
    const model = new GeometryModel([
      ...TRIANGLE,
      step('BC', 'segment', ['B', 'C']),
      step('D', 'pointOn', ['BC'], { x: 0, y: 0 }),
    ])
    model.drag('D', { x: 1.5, y: 9 })
    expectPoint(model, 'D', 1.5, 0)

    // D đang ở 3/4 đoạn BC; kéo C ra xa thì D vẫn ở 3/4.
    model.drag('C', { x: 5, y: 0 })
    expectPoint(model, 'D', 3, 0)
  })

  it('điểm trên đường tròn giữ chỗ khi đường tròn biến mất rồi hiện lại', () => {
    const model = new GeometryModel([
      point('A', 0, 3),
      point('B', -4, 0),
      point('C', 4, 0),
      step('BC', 'segment', ['B', 'C']),
      step('h', 'perpendicular', ['BC', 'A']),
      step('H', 'intersection', ['h', 'BC']),
      step('c', 'circle', ['H'], { radius: 1 }),
      step('P', 'pointOn', ['c'], { x: 0, y: 1 }),
    ])
    model.drag('A', { x: 9, y: 3 })
    expect(model.value('P')).toBeNull()
    model.drag('A', { x: 0, y: 3 })
    expectPoint(model, 'P', 0, 1)
  })

  it('tổng ba góc tam giác luôn bằng 180 độ', () => {
    const model = new GeometryModel([
      ...TRIANGLE,
      step('gA', 'angle', ['B', 'A', 'C']),
      step('gB', 'angle', ['A', 'B', 'C']),
      step('gC', 'angle', ['A', 'C', 'B']),
      step('tong', 'sum', ['gA', 'gB', 'gC'], { x: 0, y: 5 }),
    ])
    for (const target of [{ x: 5, y: 1 }, { x: -7, y: 0.2 }, { x: 0, y: -3 }]) {
      model.drag('A', target)
      expect(measured(model, 'tong')).toBeCloseTo(180)
    }
  })

  it('tỉ số hai cạnh không đổi khi tam giác vuông to lên', () => {
    const model = new GeometryModel([
      point('A', 0, 0),
      point('P', 5, 0),
      point('D', 4, 3),
      step('day', 'line', ['A', 'P']),
      step('tia', 'line', ['A', 'D']),
      step('B', 'pointOn', ['tia'], { x: 4, y: 3 }),
      step('cao', 'perpendicular', ['day', 'B']),
      step('C', 'intersection', ['day', 'cao']),
      step('doi', 'distance', ['B', 'C']),
      step('huyen', 'distance', ['A', 'B']),
      step('sin', 'ratio', ['doi', 'huyen'], { x: 0, y: 5 }),
    ])
    expect(measured(model, 'sin')).toBeCloseTo(0.6)
    model.drag('B', { x: 8, y: 6 })
    expect(measured(model, 'huyen')).toBeCloseTo(10)
    expect(measured(model, 'sin')).toBeCloseTo(0.6)
    expect(model.value('sin')).toMatchObject({ unit: 'ratio' })

    // B trùng A: chia cho 0 thì không có tỉ số, không được hiện Infinity.
    model.drag('B', { x: 0, y: 0 })
    expect(model.value('sin')).toBeNull()
  })

  it('đo độ dài và diện tích', () => {
    const model = new GeometryModel([
      ...TRIANGLE,
      step('ABC', 'polygon', ['A', 'B', 'C']),
      step('s', 'area', ['ABC']),
      step('bc', 'distance', ['B', 'C']),
    ])
    expect(measured(model, 's')).toBe(12)
    expect(measured(model, 'bc')).toBe(6)
  })

  it('không cho kéo điểm bị khoá hay điểm phụ thuộc', () => {
    const model = new GeometryModel([
      step('A', 'point', [], { x: 0, y: 0 }, true),
      point('B', 2, 0),
      step('M', 'midpoint', ['A', 'B']),
    ])
    expect(model.isDraggable('A')).toBe(false)
    expect(model.isDraggable('B')).toBe(true)
    expect(model.isDraggable('M')).toBe(false)
    expect(model.drag('A', { x: 5, y: 5 })).toEqual([])
    expectPoint(model, 'A', 0, 0)
  })

  it('hút điểm tự do về mắt lưới nếu đề bật snapToGrid', () => {
    const model = new GeometryModel(TRIANGLE, { snapToGrid: true })
    model.drag('A', { x: 1.2, y: 3.8 })
    expectPoint(model, 'A', 1, 4)
  })

  it('reset() đưa hình về đúng vị trí ban đầu', () => {
    const model = new GeometryModel([...TRIANGLE, step('M', 'midpoint', ['A', 'B'])])
    model.drag('A', { x: 9, y: 9 })
    model.reset()
    expectPoint(model, 'A', 0, 4)
    expectPoint(model, 'M', -1.5, 2)
  })
})

describe('bài mẫu diện tích hình bình hành', () => {
  const build = () => {
    const { scene } = PARALLELOGRAM_AREA_SPEC
    if (scene.engine !== 'geometry2d') throw new Error('sai loại mô phỏng')
    return new GeometryModel(scene.construction)
  }

  it('kéo D theo hàng ngang thì cạnh bên dài ra mà diện tích không đổi', () => {
    const model = build()
    expectPoint(model, 'C', 7, 5)
    expect(measured(model, 'dienTich')).toBeCloseTo(20)

    model.drag('D', { x: 5, y: 5 })
    expectPoint(model, 'C', 10, 5)
    expect(measured(model, 'doDaiAD')).toBeCloseTo(Math.sqrt(32))
    expect(measured(model, 'doDaiCH')).toBeCloseTo(4)
    expect(measured(model, 'dienTich')).toBeCloseTo(20)
  })

  it('hạ chiều cao xuống 3 cm thì diện tích còn 15 cm², đúng đáp án bước Quan sát', () => {
    const model = build()
    model.drag('D', { x: 3, y: 4 })
    expect(measured(model, 'doDaiCH')).toBeCloseTo(3)
    expect(measured(model, 'dienTich')).toBeCloseTo(15)
  })

  it('A và B bị khoá nên đáy luôn dài 5 cm', () => {
    const model = build()
    expect(model.isDraggable('A')).toBe(false)
    expect(model.isDraggable('B')).toBe(false)
    expect(model.isDraggable('C')).toBe(false)
    expect(model.isDraggable('D')).toBe(true)
  })
})
