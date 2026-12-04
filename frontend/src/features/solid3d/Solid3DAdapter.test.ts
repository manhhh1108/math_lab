import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Solid3DAdapter, type Solid3DScene } from './Solid3DAdapter.ts'

// jsdom không có WebGL nên chỉ thay đúng lớp vẽ; mọi phần tính toán vẫn là thật.
vi.mock('./SolidView.ts', () => ({
  VIEWPOINT: { yaw: 0, pitch: 0 },
  SolidView: class {
    draw = draw
    dispose = dispose
  },
}))
const draw = vi.fn()
const dispose = vi.fn()

const scene = (changes: Partial<Solid3DScene> = {}): Solid3DScene => ({
  engine: 'solid3d',
  solid: 'cube',
  dimensions: { edge: 2 },
  allowNetAnimation: true,
  showMeasurements: true,
  ...changes,
})

describe('Solid3DAdapter', () => {
  let container: HTMLDivElement
  let adapter: Solid3DAdapter

  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement('div')
    adapter = new Solid3DAdapter()
  })
  afterEach(() => {
    adapter.destroy()
    container.remove()
  })

  it('tham số cùng tên thay thế kích thước của khối', () => {
    adapter.mount(container, scene())
    expect(adapter.getState().volume).toBe(8)
    adapter.update({ edge: 4 })
    expect(adapter.getState().volume).toBe(64)
    expect(container).toHaveTextContent('Thể tích64')
  })

  it('bỏ qua tham số lạ và kích thước không dương', () => {
    adapter.mount(container, scene())
    adapter.update({ edge: 0, radius: 9 })
    expect(adapter.getState()).toMatchObject({ dimensions: { edge: 2 }, volume: 8 })
  })

  it('ẩn số đo khi học sinh chưa dự đoán', () => {
    adapter.mount(container, scene())
    document.body.append(container)
    const panel = container.querySelector('dl')!
    adapter.setAccess({ canInteract: false, showResults: false })
    expect(panel).not.toBeVisible()
    adapter.setAccess({ canInteract: true, showResults: true })
    expect(panel).toBeVisible()
  })

  it('tham số unfold nhận cả phần trăm lẫn công tắc', () => {
    adapter.mount(container, scene())
    adapter.update({ unfold: 50 })
    expect(adapter.getState().unfolded).toBe(0.5)
    adapter.update({ unfold: true })
    expect(adapter.getState().unfolded).toBe(1)
  })

  it('không trải khi đề tắt tính năng này', () => {
    adapter.mount(container, scene({ allowNetAnimation: false }))
    adapter.update({ unfold: 100 })
    expect(adapter.getState().unfolded).toBe(0)
  })

  it('đặt lại đưa khối về như ban đầu', () => {
    adapter.mount(container, scene())
    adapter.update({ edge: 5, unfold: 100 })
    adapter.reset()
    expect(adapter.getState()).toMatchObject({ dimensions: { edge: 2 }, unfolded: 0 })
  })

  it('destroy trả lại WebGL và dọn sạch DOM', () => {
    adapter.mount(container, scene())
    adapter.destroy()
    expect(dispose).toHaveBeenCalledOnce()
    expect(container).toBeEmptyDOMElement()
  })
})
