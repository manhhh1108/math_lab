import { useState } from 'react'
import { buttonClass, errorMessage } from '../ui.ts'
import { closeSession, openSession } from './presentationApi.ts'

/**
 * Nút trình chiếu của giáo viên.
 *
 * <p>Mã phiên hiển thị thật to: giáo viên đọc nó lên cho cả lớp gõ theo, nên nó
 * phải đọc được từ cuối phòng học.
 */
export function PresentationControl({
  experimentId,
  code,
  onChange,
}: {
  /** `null` khi bài chưa được lưu — chưa có gì để trình chiếu. */
  experimentId: string | null
  code: string | null
  onChange: (code: string | null) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!experimentId) return null

  async function toggle() {
    setBusy(true)
    setError('')
    try {
      if (code) {
        await closeSession(code)
        onChange(null)
      } else {
        onChange((await openSession(experimentId!)).sessionCode)
      }
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => void toggle()} disabled={busy} className={buttonClass}>
        {code ? 'Dừng trình chiếu' : 'Trình chiếu'}
      </button>

      {code && (
        <span className="flex items-center gap-2">
          <span className="text-sm text-muted">Mã vào lớp:</span>
          <output className="font-display text-2xl font-bold tracking-[0.2em] text-accent">
            {code}
          </output>
        </span>
      )}

      {error && (
        <span role="alert" className="text-sm text-[#b3261e]">
          {error}
        </span>
      )}
    </span>
  )
}
