import { useEffect, useState } from 'react'
import { ExperimentSpecSchema, type ExperimentSpec } from '../../contracts/index.ts'
import { ExperimentRunnerView } from '../runner/ExperimentRunnerView.tsx'

/** Trang mở từ link chia sẻ, dùng được khi chưa đăng nhập. */
export function SharedExperiment({ token }: { token: string }) {
  const [spec, setSpec] = useState<ExperimentSpec | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let stale = false
    void (async () => {
      try {
        // Cố ý không dùng `apiFetch`: access token hết hạn gửi kèm sẽ làm Backend
        // trả 401 ngay cả với đường dẫn công khai này.
        const response = await fetch(`/api/share/${encodeURIComponent(token)}`)
        if (response.status === 404) {
          if (!stale) setError('Link chia sẻ không tồn tại hoặc đã hết hạn.')
          return
        }
        const body = (await response.json()) as { spec: unknown }
        const parsed = ExperimentSpecSchema.parse(body.spec)
        if (!stale) setSpec(parsed)
      } catch {
        if (!stale) setError('Không mở được bài. Hãy thử lại.')
      }
    })()
    return () => {
      stale = true
    }
  }, [token])

  if (spec) return <ExperimentRunnerView spec={spec} />
  return (
    <p role={error ? 'alert' : 'status'} className="px-4 py-10 text-center">
      {error || 'Đang mở bài…'}
    </p>
  )
}
