import { describe, expect, it, vi } from 'vitest'
import { batch } from './batch.ts'
import { Property } from './Property.ts'

describe('Property', () => {
  it('giữ giá trị khởi tạo và cho đọc/ghi qua .value', () => {
    const p = new Property(3)
    expect(p.value).toBe(3)
    p.value = 7
    expect(p.value).toBe(7)
  })

  it('reset() đưa về đúng giá trị khởi tạo ban đầu', () => {
    const p = new Property(3)
    p.value = 99
    p.reset()
    expect(p.value).toBe(3)
  })

  it('báo cho listener kèm giá trị mới và giá trị cũ', () => {
    const p = new Property('a')
    const listener = vi.fn()
    p.subscribe(listener)

    p.value = 'b'

    expect(listener).toHaveBeenCalledExactlyOnceWith('b', 'a')
  })

  it('không báo khi gán lại cùng một giá trị', () => {
    const p = new Property(5)
    const listener = vi.fn()
    p.subscribe(listener)

    p.value = 5

    expect(listener).not.toHaveBeenCalled()
  })

  it('dùng hàm equals tuỳ biến để so sánh giá trị tham chiếu', () => {
    const equals = (a: { x: number }, b: { x: number }) => a.x === b.x
    const p = new Property({ x: 1 }, { equals })
    const listener = vi.fn()
    p.subscribe(listener)

    p.value = { x: 1 }
    expect(listener).not.toHaveBeenCalled()

    p.value = { x: 2 }
    expect(listener).toHaveBeenCalledOnce()
  })

  it('subscribe({ immediate: true }) gọi listener ngay lập tức', () => {
    const p = new Property(10)
    const listener = vi.fn()

    p.subscribe(listener, { immediate: true })

    expect(listener).toHaveBeenCalledExactlyOnceWith(10, 10)
  })

  it('huỷ đăng ký thì không nhận thông báo nữa', () => {
    const p = new Property(0)
    const listener = vi.fn()
    const unsubscribe = p.subscribe(listener)

    unsubscribe()
    p.value = 1

    expect(listener).not.toHaveBeenCalled()
  })

  it('một listener bị lỗi không chặn các listener còn lại', () => {
    const p = new Property(0)
    const bad = vi.fn(() => {
      throw new Error('lỗi vẽ')
    })
    const good = vi.fn()
    const onError = vi.fn()
    p.subscribe(bad)
    p.subscribe(good)

    Property.onListenerError = onError
    try {
      p.value = 1
    } finally {
      Property.onListenerError = undefined
    }

    expect(good).toHaveBeenCalledOnce()
    expect(onError).toHaveBeenCalledOnce()
  })
})

describe('batch()', () => {
  it('gộp nhiều lần ghi liên tiếp thành đúng 1 thông báo', () => {
    const p = new Property(0)
    const listener = vi.fn()
    p.subscribe(listener)

    batch(() => {
      p.value = 1
      p.value = 2
      p.value = 3
    })

    expect(listener).toHaveBeenCalledExactlyOnceWith(3, 0)
  })

  it('không báo gì nếu giá trị cuối batch bằng giá trị đầu batch', () => {
    const p = new Property(0)
    const listener = vi.fn()
    p.subscribe(listener)

    batch(() => {
      p.value = 5
      p.value = 0
    })

    expect(listener).not.toHaveBeenCalled()
  })

  it('chỉ xả thông báo ở batch ngoài cùng khi lồng nhau', () => {
    const p = new Property(0)
    const listener = vi.fn()
    p.subscribe(listener)

    batch(() => {
      batch(() => {
        p.value = 1
      })
      expect(listener).not.toHaveBeenCalled()
      p.value = 2
    })

    expect(listener).toHaveBeenCalledExactlyOnceWith(2, 0)
  })

  it('vẫn xả thông báo khi thân batch ném lỗi', () => {
    const p = new Property(0)
    const listener = vi.fn()
    p.subscribe(listener)

    expect(() =>
      batch(() => {
        p.value = 4
        throw new Error('hỏng giữa chừng')
      }),
    ).toThrow('hỏng giữa chừng')

    expect(listener).toHaveBeenCalledExactlyOnceWith(4, 0)
  })

  it('trả về giá trị của hàm thân batch', () => {
    expect(batch(() => 42)).toBe(42)
  })
})
