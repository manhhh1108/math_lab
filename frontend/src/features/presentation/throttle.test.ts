import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createThrottle } from './throttle.ts'

describe('createThrottle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  /** Đồng hồ giả đi cùng nhịp với timer giả của Vitest. */
  const now = () => Date.now()

  it('gửi ngay giá trị đầu tiên', () => {
    const send = vi.fn()
    createThrottle(50, send, now).push('a')

    expect(send).toHaveBeenCalledExactlyOnceWith('a')
  })

  it('gộp các giá trị trong cùng một nhịp thành một lần gửi', () => {
    const send = vi.fn()
    const throttle = createThrottle(50, send, now)

    throttle.push('a')
    throttle.push('b')
    throttle.push('c')
    throttle.push('d')

    expect(send).toHaveBeenCalledExactlyOnceWith('a')
    vi.advanceTimersByTime(50)
    // Chỉ thêm đúng một lần gửi nữa, mang giá trị MỚI NHẤT.
    expect(send).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenLastCalledWith('d')
  })

  it('không bao giờ đánh rơi giá trị cuối cùng', () => {
    const send = vi.fn()
    const throttle = createThrottle(50, send, now)

    // Mô phỏng kéo thanh trượt rồi dừng tay ở 42.
    for (const value of [1, 7, 19, 33, 42]) throttle.push(value)
    vi.advanceTimersByTime(50)

    // Nếu gói cuối bị bỏ, cả lớp sẽ đứng ở một giá trị khác với màn hình
    // của giáo viên — đúng thứ người xem phát hiện ra ngay.
    expect(send).toHaveBeenLastCalledWith(42)
  })

  it('giữ đúng nhịp khi kéo liên tục rất lâu', () => {
    const send = vi.fn()
    const throttle = createThrottle(50, send, now)

    for (let i = 0; i < 100; i++) {
      throttle.push(i)
      vi.advanceTimersByTime(5)
    }
    vi.advanceTimersByTime(50)

    // 500ms kéo liên tục ở nhịp 50ms: khoảng 10-12 gói, không phải 100.
    expect(send.mock.calls.length).toBeLessThanOrEqual(12)
    expect(send).toHaveBeenLastCalledWith(99)
  })

  it('gửi lại được sau khi đã im lặng đủ lâu', () => {
    const send = vi.fn()
    const throttle = createThrottle(50, send, now)

    throttle.push('a')
    vi.advanceTimersByTime(200)
    throttle.push('b')

    expect(send).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenLastCalledWith('b')
  })

  it('flush() đẩy ngay giá trị đang chờ', () => {
    const send = vi.fn()
    const throttle = createThrottle(50, send, now)

    throttle.push('a')
    throttle.push('b')
    throttle.flush()

    expect(send).toHaveBeenLastCalledWith('b')
  })

  it('cancel() bỏ giá trị đang chờ và dọn hẹn giờ', () => {
    const send = vi.fn()
    const throttle = createThrottle(50, send, now)

    throttle.push('a')
    throttle.push('b')
    throttle.cancel()
    vi.advanceTimersByTime(500)

    expect(send).toHaveBeenCalledExactlyOnceWith('a')
  })
})
