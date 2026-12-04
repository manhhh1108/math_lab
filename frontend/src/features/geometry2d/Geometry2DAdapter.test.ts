import JXG from 'jsxgraph'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Geometry2DSceneSchema } from '../../contracts/index.ts'
import { Geometry2DAdapter, type Geometry2DScene } from './Geometry2DAdapter.ts'

/** Phần API nội bộ của JSXGraph mà file khai báo kiểu của thư viện còn thiếu. */
interface DrawnPoint {
  X(): number
  Y(): number
  setPositionDirectly(method: number, coords: number[]): void
  triggerEventHandlers(events: string[], args: unknown[]): void
  evalVisProp(name: string): unknown
}

function scene(extra: unknown[] = []): Geometry2DScene {
  return Geometry2DSceneSchema.parse({
    engine: 'geometry2d',
    viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
    construction: [
      { id: 'A', type: 'point', options: { x: 0, y: 2 } },
      { id: 'B', type: 'point', options: { x: -2, y: 0 } },
      { id: 'C', type: 'point', options: { x: 2, y: 0 }, locked: true },
      { id: 'ABC', type: 'polygon', inputs: ['A', 'B', 'C'] },
      { id: 'M', type: 'midpoint', inputs: ['A', 'B'] },
      { id: 'bc', type: 'distance', inputs: ['B', 'C'], label: 'BC' },
      ...extra,
    ],
  })
}

describe('Geometry2DAdapter', () => {
  let container: HTMLDivElement
  let adapter: Geometry2DAdapter

  beforeEach(() => {
    container = document.createElement('div')
    container.id = 'hinh-phang'
    Object.defineProperty(container, 'clientWidth', { value: 600 })
    Object.defineProperty(container, 'clientHeight', { value: 400 })
    document.body.appendChild(container)
    adapter = new Geometry2DAdapter()
  })

  afterEach(() => {
    adapter.destroy()
    container.remove()
  })

  function drawn(name: string): DrawnPoint {
    const boards = (JXG as unknown as { boards: Record<string, JXG.Board> }).boards
    return Object.values(boards)[0]!.select(name, false) as unknown as DrawnPoint
  }

  function visibleText(): string {
    return [...container.querySelectorAll<SVGTextElement>('text')]
      .filter((text) => text.style.display !== 'none' && text.getAttribute('display') !== 'none')
      .map((text) => text.textContent)
      .join(' | ')
  }

  /** Mô phỏng JSXGraph: dời điểm trên màn hình, báo `drag`, rồi nhấc tay. */
  function drag(name: string, x: number, y: number) {
    const point = drawn(name)
    point.setPositionDirectly(JXG.COORDS_BY_USER, [x, y])
    point.triggerEventHandlers(['drag'], [])
    point.triggerEventHandlers(['up'], [])
  }

  it('kéo A thì trung điểm M đi theo, cả trong mô hình lẫn trên hình vẽ', () => {
    adapter.mount(container, scene())

    drag('A', 4, 2)

    expect(adapter.getState().points.M).toEqual({ x: 1, y: 1 })
    expect(drawn('M').X()).toBeCloseTo(1)
  })

  it('điểm bị ràng buộc bật về đúng vị trí hợp lệ trên hình vẽ', () => {
    adapter.mount(
      container,
      scene([
        { id: 'BC', type: 'segment', inputs: ['B', 'C'] },
        { id: 'D', type: 'pointOn', inputs: ['BC'], options: { x: 0, y: 0 } },
      ]),
    )

    drag('D', 1, 3)

    expect(drawn('D').X()).toBeCloseTo(1)
    expect(drawn('D').Y()).toBeCloseTo(0)
  })

  it('báo đúng một thao tác cho mỗi lần kéo, không tính cú chạm', () => {
    const listener = vi.fn()
    adapter.mount(container, scene())
    adapter.onInteraction(listener)

    drawn('A').triggerEventHandlers(['up'], [])
    expect(listener).not.toHaveBeenCalled()

    drawn('A').triggerEventHandlers(['drag'], [])
    drag('A', 1, 1)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('di chuyển bằng phím mũi tên cũng được tính là thao tác', () => {
    const listener = vi.fn()
    adapter.mount(container, scene())
    adapter.onInteraction(listener)

    drawn('A').triggerEventHandlers(['keydrag', 'drag'], [])

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('khoá mọi điểm và giấu số đo khi chưa được thử nghiệm', () => {
    adapter.mount(container, scene())

    adapter.setAccess({ canInteract: false, showResults: false })
    expect(drawn('A').evalVisProp('fixed')).toBe(true)
    expect(visibleText()).not.toContain('BC = 4')

    adapter.setAccess({ canInteract: true, showResults: true })
    expect(drawn('A').evalVisProp('fixed')).toBe(false)
    expect(drawn('C').evalVisProp('fixed')).toBe(true) // giáo viên khoá sẵn
    expect(visibleText()).toContain('BC = 4')
  })

  it('phát lại từng bước dựng, và không làm lộ số đo đang bị giấu', () => {
    adapter.mount(container, scene())

    adapter.showSteps(3)
    expect(visibleText()).toBe('A | B | C')
    adapter.showSteps(5)
    expect(visibleText()).toBe('A | B | C | M')
    adapter.showSteps(null)
    expect(visibleText()).toContain('BC = 4')

    // Đang ở bước Dự đoán: xem lại cách dựng không được biến thành cách xem trộm số đo.
    adapter.setAccess({ canInteract: false, showResults: false })
    adapter.showSteps(6)
    expect(visibleText()).toBe('A | B | C | M')
    adapter.showSteps(null)
    expect(visibleText()).toBe('A | B | C | M')
  })

  it('viết số đo với dấu phẩy thập phân kiểu Việt Nam', () => {
    adapter.mount(container, scene())
    adapter.setAccess({ canInteract: true, showResults: true })

    drag('B', -2.5, 0)

    expect(visibleText()).toContain('BC = 4,5')
  })

  it('reset() đưa hình về vị trí ban đầu', () => {
    adapter.mount(container, scene())
    drag('A', 4, 2)

    adapter.reset()

    expect(adapter.getState().points.A).toEqual({ x: 0, y: 2 })
    expect(drawn('A').X()).toBeCloseTo(0)
  })

  it('không dựng nhãn do người khác soạn thành HTML', () => {
    adapter.mount(
      container,
      scene([
        {
          id: 'X',
          type: 'point',
          options: { x: 1, y: 1 },
          label: '<img src=x onerror=alert(1)>',
        },
      ]),
    )
    expect(container.querySelector('img')).toBeNull()
  })

  it('destroy() gỡ bảng vẽ khỏi DOM', () => {
    adapter.mount(container, scene())
    adapter.destroy()
    expect(container.querySelector('svg')).toBeNull()
  })
})
