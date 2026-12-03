import { useEffect, useRef, useState } from 'react'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { loadEngineAdapter, UnsupportedEngineError } from '../engines.ts'

type LoadState =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; message: string }

/**
 * Vùng hiển thị bộ mô phỏng.
 *
 * <p>Ba điều bắt buộc phải đúng ở đây:
 * <ol>
 *   <li>Adapter được <strong>tải lười</strong> theo engine của đề bài.</li>
 *   <li>`destroy()` chạy trong cleanup của `useEffect` — nếu quên, mỗi lần đổi
 *       bài sẽ bỏ lại một `JXG.Board` kèm listener (ADR-0002 §3).</li>
 *   <li>Có cờ huỷ cho tác vụ tải bất đồng bộ: học sinh bấm chuyển bài khi
 *       `import()` chưa xong thì không được gắn adapter vào DOM đã gỡ.</li>
 * </ol>
 */
export function SimulationStage({ runner }: { runner: ExperimentRunner }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let cancelled = false
    let cleanup: (() => void) | undefined

    void (async () => {
      try {
        const adapter = await loadEngineAdapter(runner.spec.scene.engine)
        if (cancelled) {
          adapter.destroy()
          return
        }

        adapter.mount(container, runner.spec.scene)
        runner.attachAdapter(adapter)
        cleanup = () => adapter.destroy()
        setState({ status: 'ready' })
      } catch (error) {
        if (cancelled) return
        setState({
          status: 'error',
          message:
            error instanceof UnsupportedEngineError
              ? error.message
              : 'Không dựng được mô phỏng cho bài này.',
        })
        console.error('[SimulationStage] lỗi khi dựng mô phỏng', error)
      }
    })()

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [runner])

  return (
    <section
      aria-label="Khu vực mô phỏng"
      className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
    >
      {/* Giữ sẵn tỉ lệ khung để nội dung bên dưới không nhảy khi mô phỏng tải xong. */}
      <div
        ref={containerRef}
        data-testid="simulation-container"
        className="aspect-[3/2] w-full touch-none"
      />

      {state.status !== 'ready' && (
        <p
          role="status"
          className={`absolute inset-0 flex items-center justify-center px-4 text-center text-sm ${
            state.status === 'error' ? 'text-amber-600' : 'text-slate-500'
          }`}
        >
          {state.status === 'loading' ? 'Đang tải mô phỏng…' : state.message}
        </p>
      )}
    </section>
  )
}
