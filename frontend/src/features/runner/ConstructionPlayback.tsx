import { useMemo, useState } from 'react'
import { describeConstruction } from '../../core/geometry/playback.ts'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { buttonClass } from '../ui.ts'

/**
 * Xem lại hình được dựng lên từng bước, kèm lời kể. Chỉ có ở bài hình học phẳng.
 *
 * Học sinh thấy được hình "từ đâu mà ra": điểm nào tự do, điểm nào phụ thuộc
 * vào điểm khác.
 */
export function ConstructionPlayback({ runner }: { runner: ExperimentRunner }) {
  const { scene } = runner.spec
  const lines = useMemo(
    () => (scene.engine === 'geometry2d' ? describeConstruction(scene.construction) : []),
    [scene],
  )
  /** Số bước đang hiện; `null` là không phát lại. */
  const [at, setAt] = useState<number | null>(null)
  if (lines.length === 0) return null

  function go(next: number | null) {
    setAt(next)
    runner.showConstructionSteps(next)
  }

  if (at === null) {
    return (
      <button type="button" onClick={() => go(1)} className={`${buttonClass} self-start`}>
        Xem lại cách dựng
      </button>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={at <= 1} onClick={() => go(at - 1)} className={buttonClass}>
        Bước trước
      </button>
      <button
        type="button"
        disabled={at >= lines.length}
        onClick={() => go(at + 1)}
        className={buttonClass}
      >
        Bước sau
      </button>
      <button type="button" onClick={() => go(null)} className={buttonClass}>
        Hiện cả hình
      </button>
      <p role="status" className="w-full text-sm">
        Bước {at}/{lines.length}: {lines[at - 1]}
      </p>
    </div>
  )
}
