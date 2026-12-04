/**
 * Giới hạn tần suất gửi, nhưng **không bao giờ bỏ mất giá trị cuối cùng**
 * (ADR-0004 §2.4).
 *
 * <p>Kéo thanh trượt sinh ra hàng trăm sự kiện mỗi giây. Gửi hết thì nghẽn mạng
 * phòng máy; gửi thưa kiểu cắt bớt đơn thuần thì gói cuối — đúng vị trí giáo
 * viên dừng tay — lại hay bị bỏ rơi, và cả lớp đứng ở một giá trị sai.
 *
 * <p>Vì vậy: gói đầu đi ngay (để thấy phản hồi tức thì), các gói trong cùng một
 * nhịp được gộp lại và **giá trị mới nhất** được gửi ở cuối nhịp.
 */
export interface Throttle<T> {
  /** Ghi nhận một giá trị mới. */
  push: (value: T) => void
  /** Gửi ngay giá trị đang chờ, nếu có. */
  flush: () => void
  /** Huỷ giá trị đang chờ và dọn hẹn giờ. */
  cancel: () => void
}

/**
 * @param intervalMs khoảng cách tối thiểu giữa hai lần gửi
 * @param send       hàm gửi thật
 */
export function createThrottle<T>(
  intervalMs: number,
  send: (value: T) => void,
  now: () => number = () => Date.now(),
): Throttle<T> {
  let lastSentAt = Number.NEGATIVE_INFINITY
  let pending: { value: T } | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  function emit(value: T) {
    lastSentAt = now()
    pending = null
    send(value)
  }

  function flush() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    if (pending) emit(pending.value)
  }

  return {
    push(value) {
      const waited = now() - lastSentAt
      if (waited >= intervalMs && timer === null) {
        emit(value)
        return
      }
      // Giữ lại giá trị mới nhất, ghi đè giá trị đang chờ.
      pending = { value }
      if (timer === null) {
        timer = setTimeout(() => {
          timer = null
          if (pending) emit(pending.value)
        }, Math.max(0, intervalMs - waited))
      }
    },
    flush,
    cancel() {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      pending = null
    },
  }
}
