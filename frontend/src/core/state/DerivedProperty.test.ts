import { describe, expect, it, vi } from 'vitest'
import { batch } from './batch.ts'
import { DerivedProperty } from './DerivedProperty.ts'
import { Property } from './Property.ts'

describe('DerivedProperty', () => {
  it('tính giá trị ban đầu từ các phụ thuộc', () => {
    const a = new Property(2)
    const b = new Property(3)
    const sum = new DerivedProperty([a, b], (x, y) => x + y)

    expect(sum.value).toBe(5)
  })

  it('tự cập nhật khi một phụ thuộc thay đổi', () => {
    const a = new Property(2)
    const b = new Property(3)
    const sum = new DerivedProperty([a, b], (x, y) => x + y)
    const listener = vi.fn()
    sum.subscribe(listener)

    a.value = 10

    expect(sum.value).toBe(13)
    expect(listener).toHaveBeenCalledExactlyOnceWith(13, 5)
  })

  it('giữ nguyên kiểu dữ liệu của từng phụ thuộc', () => {
    const label = new Property('x')
    const count = new Property(2)
    const text = new DerivedProperty(
      [label, count],
      (l, c) => `${l}=${c.toFixed(1)}`,
    )

    expect(text.value).toBe('x=2.0')
  })

  it('chỉ tính lại đúng 1 lần cho đồ thị hình thoi trong cùng batch', () => {
    const a = new Property(1)
    const m = new DerivedProperty([a], (x) => x * 2)
    const n = new DerivedProperty([a], (x) => x * 3)
    const derive = vi.fn((x: number, y: number) => x + y)
    const mn = new DerivedProperty([m, n], derive)

    derive.mockClear()
    batch(() => {
      a.value = 2
    })

    expect(mn.value).toBe(10)
    expect(derive).toHaveBeenCalledOnce()
  })

  it('không cho ghi đè trực tiếp', () => {
    const a = new Property(1)
    const double = new DerivedProperty([a], (x) => x * 2)

    expect(() => {
      ;(double as unknown as Property<number>).value = 9
    }).toThrow(/chỉ đọc/i)
  })

  it('reset() theo phụ thuộc: trả về giá trị suy ra từ giá trị gốc', () => {
    const a = new Property(2)
    const double = new DerivedProperty([a], (x) => x * 2)

    a.value = 50
    expect(double.value).toBe(100)

    a.reset()
    expect(double.value).toBe(4)
  })

  it('dispose() ngắt theo dõi phụ thuộc', () => {
    const a = new Property(1)
    const double = new DerivedProperty([a], (x) => x * 2)

    double.dispose()
    a.value = 5

    expect(double.value).toBe(2)
  })
})
