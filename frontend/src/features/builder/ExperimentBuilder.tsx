import { useMemo, useState } from 'react'
import {
  ENGINES,
  type Engine,
  type ExperimentSpec,
  type Grade,
} from '../../contracts/index.ts'
import { experimentApi, type SavedExperiment } from '../library/experimentApi.ts'
import { ExperimentRunnerView } from '../runner/ExperimentRunnerView.tsx'
import { buttonClass, errorMessage, inputClass } from '../ui.ts'
import { blankSpec, findProblems, withEngine } from './draft.ts'
import { SceneEditor } from './SceneEditor.tsx'
import { StepsEditor } from './StepsEditor.tsx'

const ENGINE_NAMES: Record<Engine, string> = {
  graph2d: 'Đồ thị hàm số',
  geometry2d: 'Hình học phẳng',
  solid3d: 'Hình không gian',
  statistics: 'Thống kê',
  probability: 'Xác suất',
  algebra: 'Đại số bằng hình',
}

/**
 * Trình soạn bài cho giáo viên (README mục 5).
 *
 * <p>Bên trái là biểu mẫu, bên phải là **bài thật đang chạy**: mọi thay đổi
 * hiện ra ngay ở đúng thứ học sinh sẽ thấy. Giáo viên không phải lưu rồi mở
 * lại để kiểm tra.
 *
 * <p>Nút Lưu chỉ bật khi bản nháp qua được hợp đồng `ExperimentSpec`. Lỗi hiện
 * kèm tên trường, lấy thẳng từ Zod — cùng bộ luật mà Backend dùng để chặn, nên
 * không bao giờ có chuyện màn hình báo hợp lệ mà máy chủ lại từ chối.
 */
export function ExperimentBuilder({
  initial,
  onSaved,
  onCancel,
}: {
  /** Bài đang sửa; bỏ trống là soạn bài mới. */
  initial?: SavedExperiment
  onSaved: (saved: SavedExperiment) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<ExperimentSpec>(
    () => initial?.spec ?? blankSpec('graph2d'),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const problems = useMemo(() => findProblems(draft), [draft])
  const parameterKeys = draft.parameters.map((parameter) => parameter.key)

  async function save() {
    setBusy(true)
    setError('')
    try {
      onSaved(initial ? await experimentApi.save(initial, draft) : await experimentApi.create(draft))
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <form
        aria-label="Soạn bài thí nghiệm"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={busy || problems.length > 0} className={buttonClass}>
            {busy ? 'Đang lưu…' : initial ? 'Lưu thay đổi' : 'Lưu bài mới'}
          </button>
          <button type="button" onClick={onCancel} className={buttonClass}>
            Huỷ
          </button>
        </div>

        {error && (
          <p role="alert" className="text-sm text-[#b3261e]">
            {error}
          </p>
        )}

        {problems.length > 0 && (
          <div role="status" className="rounded-lg border border-[#9a4a00] p-3 text-sm">
            <p className="mb-1 font-semibold text-[#9a4a00]">Còn phải sửa trước khi lưu:</p>
            <ul className="list-disc pl-5">
              {problems.slice(0, 6).map((problem) => (
                <li key={`${problem.field}-${problem.message}`}>
                  <code>{problem.field}</code> — {problem.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        <fieldset className="flex flex-col gap-3 rounded-lg border border-rule p-3">
          <legend className="font-semibold">Thông tin chung</legend>

          <label className="flex flex-col gap-1 text-sm">
            <span>Tiêu đề</span>
            <input
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span>Mô tả ngắn</span>
            <input
              value={draft.description ?? ''}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value || undefined })
              }
              className={inputClass}
            />
          </label>

          <div className="flex flex-wrap gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span>Khối lớp</span>
              <select
                value={draft.grade}
                onChange={(event) =>
                  setDraft({ ...draft, grade: Number(event.target.value) as Grade })
                }
                className={inputClass}
              >
                {[6, 7, 8, 9].map((grade) => (
                  <option key={grade} value={grade}>
                    Lớp {grade}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-1 flex-col gap-1 text-sm">
              <span>Tham chiếu chương trình</span>
              <input
                value={draft.curriculumRef ?? ''}
                placeholder="VD: Toán 7 - Đại lượng tỉ lệ thuận"
                onChange={(event) =>
                  setDraft({ ...draft, curriculumRef: event.target.value || undefined })
                }
                className={inputClass}
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3 rounded-lg border border-rule p-3">
          <legend className="font-semibold">Mô phỏng</legend>
          {/* Gợi ý để NGOÀI <label>: nằm trong thì nó bị gộp vào tên trường,
              trình đọc màn hình sẽ đọc cả đoạn dài mỗi lần người dùng chạm ô. */}
          <label htmlFor="builder-engine" className="text-sm">
            Bộ mô phỏng
          </label>
          <select
            id="builder-engine"
            aria-describedby="builder-engine-hint"
            value={draft.scene.engine}
            onChange={(event) => setDraft(withEngine(draft, event.target.value as Engine))}
            className={inputClass}
          >
            {ENGINES.map((engine) => (
              <option key={engine} value={engine}>
                {ENGINE_NAMES[engine]}
              </option>
            ))}
          </select>
          <span id="builder-engine-hint" className="text-xs text-muted">
            Đổi bộ mô phỏng sẽ thay cảnh và tham số, nhưng giữ lại phần chữ em đã soạn.
          </span>
          <SceneEditor scene={draft.scene} onChange={(scene) => setDraft({ ...draft, scene })} />
        </fieldset>

        <fieldset className="flex flex-col gap-3 rounded-lg border border-rule p-3">
          <legend className="font-semibold">Bốn bước</legend>
          <StepsEditor
            steps={draft.steps}
            parameterKeys={parameterKeys}
            onChange={(steps) => setDraft({ ...draft, steps })}
          />
        </fieldset>
      </form>

      <section aria-label="Xem trước" className="lg:sticky lg:top-4 lg:self-start">
        <h2 className="mb-2 font-display text-xl font-bold">Học sinh sẽ thấy thế này</h2>
        {problems.length === 0 ? (
          // `key` ép dựng lại Runner mỗi khi bản nháp đổi: mỗi lần xem trước là
          // một phiên sạch, không mang trạng thái của lần sửa trước sang.
          <ExperimentRunnerView key={JSON.stringify(draft)} spec={draft} />
        ) : (
          <p role="status" className="rounded-lg border border-rule p-6 text-muted">
            Xem trước sẽ hiện lại khi bài hết lỗi.
          </p>
        )}
      </section>
    </main>
  )
}
