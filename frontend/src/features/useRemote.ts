import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './ui.ts'

/**
 * Tải dữ liệu từ máy chủ khi component xuất hiện.
 *
 * @param load phải giữ nguyên giữa các lần render (hàm cố định hoặc `useCallback`)
 */
export function useRemote<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)

  useEffect(() => {
    // Câu trả lời của lần tải cũ về muộn không được đè lên lần mới.
    let stale = false
    load().then(
      (found) => {
        if (stale) return
        setData(found)
        setError('')
      },
      (reason: unknown) => {
        if (!stale) setError(errorMessage(reason))
      },
    )
    return () => {
      stale = true
    }
  }, [load, round])

  const reload = useCallback(() => setRound((current) => current + 1), [])

  /** Chạy một thao tác ghi rồi tải lại; lỗi hiện ở cùng chỗ với lỗi tải. */
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action()
        setError('')
        reload()
        return true
      } catch (reason) {
        setError(errorMessage(reason))
        return false
      }
    },
    [reload],
  )

  return { data, error, run, reload }
}
