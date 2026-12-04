import { useEffect, useState } from 'react'
import type { ExperimentSpec } from '../../contracts/index.ts'
import { ExperimentRunnerView } from '../runner/ExperimentRunnerView.tsx'
import { buttonClass, errorMessage, inputClass } from '../ui.ts'
import { joinSession } from './presentationApi.ts'

/**
 * Màn hình học sinh theo dõi giáo viên trình chiếu.
 *
 * @param initialCode mã lấy từ đường dẫn `/trinh-chieu/{mã}`, nếu có
 */
export function FollowPresentation({ initialCode }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode ?? '')
  const [joined, setJoined] = useState<{ code: string; spec: ExperimentSpec } | null>(null)
  const [error, setError] = useState('')
  // Vào bằng đường dẫn sẵn có mã thì coi như đang bận ngay từ đầu, nhờ vậy
  // effect bên dưới không phải đặt state một cách đồng bộ.
  const [busy, setBusy] = useState(Boolean(initialCode))

  /** Chỉ đổi state **sau** khi có câu trả lời của máy chủ. */
  async function join(wanted: string) {
    try {
      const session = await joinSession(wanted)
      setJoined({ code: session.sessionCode, spec: session.spec })
      setError('')
    } catch (reason) {
      setError(errorMessage(reason))
      setJoined(null)
    } finally {
      setBusy(false)
    }
  }

  // Vào thẳng bằng đường dẫn `/trinh-chieu/{mã}` thì không bắt gõ lại mã.
  // `join` cố ý không nằm trong danh sách phụ thuộc: nó được tạo lại mỗi lần
  // render, đưa vào sẽ thành vòng lặp gọi mạng vô tận.
  useEffect(() => {
    // Quy tắc lint không lần được qua `async`: mọi setState bên trong `join`
    // đều nằm SAU `await`, nên không có lượt render dây chuyền nào cả.
    // oxlint-disable-next-line react/set-state-in-effect
    if (initialCode) void join(initialCode)
  }, [initialCode])

  if (joined) {
    return (
      <>
        <p className="mx-auto max-w-6xl px-4 pt-6 text-sm text-muted">
          Đang xem giáo viên trình chiếu — mã <strong>{joined.code}</strong>. Màn hình
          của em tự đổi theo máy giáo viên.
        </p>
        <ExperimentRunnerView
          spec={joined.spec}
          presentation={{ code: joined.code, role: 'viewer' }}
        />
      </>
    )
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <form
        aria-label="Vào phiên trình chiếu"
        onSubmit={(event) => {
          event.preventDefault()
          setBusy(true)
          void join(code)
        }}
        className="flex flex-col gap-4 rounded-xl border-2 border-margin bg-sheet p-6"
      >
        <h1 className="font-display text-2xl font-bold">Vào xem giáo viên trình chiếu</h1>
        <label htmlFor="presentation-code" className="text-sm">
          Mã giáo viên đọc cho cả lớp
        </label>
        <input
          id="presentation-code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          autoComplete="off"
          maxLength={6}
          placeholder="VD: K7M2PQ"
          className={`${inputClass} text-center font-display text-2xl tracking-[0.3em]`}
        />
        {error && (
          <p role="alert" className="text-sm text-[#b3261e]">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || code.trim().length === 0} className={buttonClass}>
          {busy ? 'Đang vào…' : 'Vào xem'}
        </button>
      </form>
    </main>
  )
}
