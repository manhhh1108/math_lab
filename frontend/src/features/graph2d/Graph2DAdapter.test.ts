import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Graph2DAdapter, type Graph2DScene } from './Graph2DAdapter.ts'

/** Cảnh tối thiểu: y = ax + b có để lại vết và bật tìm giao điểm với y = 0. */
function scene(overrides: Partial<Graph2DScene> = {}): Graph2DScene {
  return {
    engine: 'graph2d',
    viewport: { xMin: -10, xMax: 10, yMin: -10, yMax: 10 },
    showGrid: true,
    showAxes: true,
    functions: [
      {
        id: 'f',
        expression: 'a*x + b',
        label: 'y = ax + b',
        visible: true,
        trace: true,
      },
      { id: 'truc', expression: '0', visible: true, trace: false },
    ],
    markedPoints: [],
    showIntersections: true,
    ...overrides,
  }
}

describe('Graph2DAdapter', () => {
  let container: HTMLDivElement
  let adapter: Graph2DAdapter

  beforeEach(() => {
    container = document.createElement('div')
    container.id = 'bang-ve'
    // JSXGraph đọc kích thước thật của phần tử; jsdom luôn trả 0 nên phải giả lập.
    Object.defineProperty(container, 'clientWidth', { value: 600 })
    Object.defineProperty(container, 'clientHeight', { value: 400 })
    document.body.appendChild(container)
    adapter = new Graph2DAdapter()
  })

  afterEach(() => {
    adapter.destroy()
    container.remove()
  })

  it('dựng được bảng vẽ và khởi đầu không có vết nào', () => {
    adapter.mount(container, scene())

    expect(adapter.getState().traceCount).toBe(0)
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('ghi nhận tham số số và bỏ qua công tắc', () => {
    adapter.mount(container, scene())

    adapter.update({ a: 2, b: -1, hienLuoi: true, kieu: 'net-lien' })

    expect(adapter.getState().parameters).toEqual({ a: 2, b: -1 })
  })

  it('tính giao điểm của y = ax + b với trục hoành', () => {
    adapter.mount(container, scene())

    adapter.update({ a: 2, b: -6 })

    const { intersections } = adapter.getState()
    expect(intersections).toHaveLength(1)
    // 2x - 6 = 0 tại x = 3.
    expect(intersections[0]!.x).toBeCloseTo(3, 6)
    expect(intersections[0]!.y).toBeCloseTo(0, 6)
  })

  it('ẩn giao điểm khi học sinh chưa dự đoán xong', () => {
    adapter.mount(container, scene())
    const shown = () =>
      [...container.querySelectorAll('ellipse[fill="#16a34a"]')].filter(
        (node) => node.getAttribute('display') !== 'none',
      ).length

    adapter.setAccess({ canInteract: false, showResults: false })
    adapter.update({ a: 2, b: -4 })
    expect(shown()).toBe(0)

    adapter.setAccess({ canInteract: true, showResults: true })
    expect(shown()).toBe(1)
  })

  it('không tính giao điểm nếu đề không bật tính năng đó', () => {
    adapter.mount(container, scene({ showIntersections: false }))

    adapter.update({ a: 2, b: -6 })

    expect(adapter.getState().intersections).toEqual([])
  })

  it('để lại vết mỗi lần học sinh đổi tham số', () => {
    adapter.mount(container, scene())

    adapter.update({ a: 1, b: 0 })
    expect(adapter.getState().traceCount).toBe(0) // lần đầu chưa có hình dạng cũ

    adapter.update({ a: 2 })
    adapter.update({ a: 3 })

    expect(adapter.getState().traceCount).toBe(2)
  })

  it('giới hạn số vết để không làm rối hình và nặng máy', () => {
    adapter.mount(container, scene())
    adapter.update({ a: 1, b: 0 })

    for (let i = 2; i < 40; i++) {
      adapter.update({ a: i })
    }

    expect(adapter.getState().traceCount).toBe(12)
  })

  it('không để lại vết cho hàm số đề không bật trace', () => {
    adapter.mount(
      container,
      scene({
        functions: [
          { id: 'f', expression: 'a*x', visible: true, trace: false },
        ],
        showIntersections: false,
      }),
    )
    adapter.update({ a: 1 })
    adapter.update({ a: 2 })

    expect(adapter.getState().traceCount).toBe(0)
  })

  it('reset() xoá sạch vết và tham số', () => {
    adapter.mount(container, scene())
    adapter.update({ a: 1, b: 0 })
    adapter.update({ a: 5 })

    adapter.reset()

    expect(adapter.getState()).toMatchObject({
      parameters: {},
      traceCount: 0,
      intersections: [],
    })
  })

  it('destroy() gỡ bảng vẽ khỏi DOM', () => {
    adapter.mount(container, scene())
    expect(container.querySelector('svg')).not.toBeNull()

    adapter.destroy()

    expect(container.querySelector('svg')).toBeNull()
  })

  it('mount() hai lần không chồng hai bảng vẽ lên nhau', () => {
    adapter.mount(container, scene())
    adapter.mount(container, scene())

    expect(container.querySelectorAll('svg')).toHaveLength(1)
  })

  it('báo lỗi rõ ràng khi biểu thức trong đề sai cú pháp', () => {
    expect(() =>
      adapter.mount(
        container,
        scene({
          functions: [{ id: 'f', expression: 'a*x +', visible: true, trace: false }],
        }),
      ),
    ).toThrow(/Không hiểu biểu thức/)
  })

  it('không dựng nhãn do người khác soạn thành HTML', () => {
    const label = '<img src=x onerror=alert(1)>'
    adapter.mount(
      container,
      scene({
        functions: [{ id: 'f', expression: 'x', label, visible: true, trace: false }],
        markedPoints: [{ id: 'P', x: 1, y: 1, label }],
      }),
    )
    expect(container.querySelector('img')).toBeNull()
  })
})
