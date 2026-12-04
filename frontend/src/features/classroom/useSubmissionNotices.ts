import { useEffect, useRef } from 'react'
import { connectStomp } from '../presentation/stompClient.ts'

/** Cuối giờ cả lớp nộp dồn dập: gom các tin trong một giây thành một lần tải lại. */
const QUIET_MS = 1_000

/**
 * Gọi `onSubmitted` mỗi khi có học sinh vừa nộp một trong các bài đã giao.
 *
 * Máy chủ chỉ báo "có bài mới", không gửi số liệu: số liệu luôn được tải lại
 * từ database nên không bao giờ lệch. Mất kết nối thì trang vẫn dùng được,
 * chỉ là giáo viên phải tự tải lại.
 */
export function useSubmissionNotices(assignmentIds: readonly string[], onSubmitted: () => void) {
  const latest = useRef(onSubmitted)
  useEffect(() => {
    latest.current = onSubmitted
  }, [onSubmitted])

  // Mảng mới ở mỗi lần render; so theo nội dung để không nối lại vô cớ.
  const key = assignmentIds.join(',')
  useEffect(() => {
    if (!key) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const connection = connectStomp(
      key.split(',').map((id) => `/topic/assignments/${id}/submissions`),
      () => {
        clearTimeout(timer)
        timer = setTimeout(() => latest.current(), QUIET_MS)
      },
    )
    return () => {
      clearTimeout(timer)
      void connection.disconnect()
    }
  }, [key])
}
