import type { ReactNode } from 'react'
import { SOLIDS, TRIAL_KINDS, type Scene } from '../../contracts/index.ts'
import { inputClass } from '../ui.ts'

/**
 * Sửa phần `scene` — nội dung toán học của bài.
 *
 * <p>Chỉ mở ra những trường giáo viên thật sự cần đổi. Những thứ phải dựng bằng
 * chuột (kịch bản dựng hình của `geometry2d`) chưa có ở đây; bài trắng đã cho
 * sẵn một tam giác chạy được, còn công cụ dựng hình nằm ở giai đoạn sau.
 */
export function SceneEditor({
  scene,
  onChange,
}: {
  scene: Scene
  onChange: (scene: Scene) => void
}) {
  switch (scene.engine) {
    case 'graph2d':
      return (
        <Fields>
          <Text
            label="Biểu thức hàm số"
            hint="Dùng x và tên các tham số, ví dụ a*x + b"
            value={scene.functions[0]?.expression ?? ''}
            onChange={(expression) =>
              onChange({
                ...scene,
                functions: scene.functions.map((fn, index) =>
                  index === 0 ? { ...fn, expression } : fn,
                ),
              })
            }
          />
          <Toggle
            label="Để lại vết khi đổi tham số"
            checked={scene.functions[0]?.trace ?? false}
            onChange={(trace) =>
              onChange({
                ...scene,
                functions: scene.functions.map((fn, index) =>
                  index === 0 ? { ...fn, trace } : fn,
                ),
              })
            }
          />
          <Toggle
            label="Hiện giao điểm"
            checked={scene.showIntersections}
            onChange={(showIntersections) => onChange({ ...scene, showIntersections })}
          />
        </Fields>
      )

    case 'solid3d':
      return (
        <Fields>
          <Select
            label="Khối hình"
            value={scene.solid}
            options={SOLIDS.map((solid) => ({ value: solid, label: SOLID_NAMES[solid] ?? solid }))}
            onChange={(chosen) => {
              // Mỗi khối đòi một bộ kích thước riêng, nên phải thay cả cụm;
              // giữ lại kích thước cũ sẽ tạo ra cảnh thiếu trường bắt buộc.
              const solid = chosen as typeof scene.solid
              onChange({ ...scene, solid, dimensions: DEFAULT_DIMENSIONS[solid] ?? {} })
            }}
          />
          <Toggle
            label="Cho trải hình phẳng"
            checked={scene.allowNetAnimation}
            onChange={(allowNetAnimation) => onChange({ ...scene, allowNetAnimation })}
          />
          <Toggle
            label="Hiện số đo"
            checked={scene.showMeasurements}
            onChange={(showMeasurements) => onChange({ ...scene, showMeasurements })}
          />
        </Fields>
      )

    case 'probability':
      return (
        <Fields>
          <Select
            label="Dụng cụ"
            value={scene.trial}
            options={TRIAL_KINDS.map((trial) => ({ value: trial, label: TRIAL_NAMES[trial] ?? trial }))}
            onChange={(trial) => onChange({ ...scene, trial: trial as typeof scene.trial })}
          />
          <NumberField
            label="Số lần thử tối đa"
            value={scene.maxTrials}
            min={1}
            max={10_000}
            onChange={(maxTrials) => onChange({ ...scene, maxTrials })}
          />
          <Toggle
            label="Hiện xác suất lý thuyết"
            checked={scene.showTheoreticalProbability}
            onChange={(showTheoreticalProbability) =>
              onChange({ ...scene, showTheoreticalProbability })
            }
          />
        </Fields>
      )

    case 'statistics':
      return (
        <Fields>
          <Text
            label="Tên bộ số liệu"
            value={scene.dataset.label}
            onChange={(label) => onChange({ ...scene, dataset: { ...scene.dataset, label } })}
          />
          <Text
            label="Tên các nhóm"
            hint="Cách nhau bằng dấu phẩy"
            value={scene.dataset.categories.join(', ')}
            onChange={(text) =>
              onChange({
                ...scene,
                dataset: {
                  ...scene.dataset,
                  categories: text.split(',').map((part) => part.trim()).filter(Boolean),
                },
              })
            }
          />
          <Text
            label="Số liệu"
            hint="Cách nhau bằng dấu phẩy, đúng thứ tự các nhóm"
            value={scene.dataset.values.join(', ')}
            onChange={(text) =>
              onChange({
                ...scene,
                dataset: {
                  ...scene.dataset,
                  values: text
                    .split(',')
                    .map((part) => Number(part.trim()))
                    .filter((value) => Number.isFinite(value)),
                },
              })
            }
          />
        </Fields>
      )

    case 'algebra':
      return (
        <Fields>
          <Select
            label="Mô hình"
            value={scene.model}
            options={[
              { value: 'squareOfSum', label: 'Bình phương của một tổng' },
              { value: 'pythagoras', label: 'Ghép hình Pythagore' },
            ]}
            onChange={(model) =>
              onChange(
                model === 'pythagoras'
                  ? { engine: 'algebra', model: 'pythagoras' }
                  : { engine: 'algebra', model: 'squareOfSum' },
              )
            }
          />
          {scene.model === 'balance' && (
            <p className="text-sm text-muted">
              Mô hình cân phương trình chỉ sửa được bằng cách soạn trực tiếp tệp bài.
            </p>
          )}
        </Fields>
      )

    case 'geometry2d':
      return (
        <Fields>
          <Toggle
            label="Hút điểm về mắt lưới"
            checked={scene.snapToGrid}
            onChange={(snapToGrid) => onChange({ ...scene, snapToGrid })}
          />
          <p className="text-sm text-muted">
            Hình mẫu là một tam giác kéo được. Công cụ dựng hình bằng chuột sẽ có ở
            bản sau; hiện tại muốn đổi hình thì sửa trực tiếp tệp bài.
          </p>
        </Fields>
      )
  }
}

const SOLID_NAMES: Record<string, string> = {
  cuboid: 'Hình hộp chữ nhật',
  cube: 'Hình lập phương',
  prism: 'Lăng trụ đứng',
  pyramid: 'Hình chóp đều',
  cylinder: 'Hình trụ',
  cone: 'Hình nón',
  sphere: 'Hình cầu',
}

const DEFAULT_DIMENSIONS: Record<string, Record<string, number>> = {
  cuboid: { length: 4, width: 3, height: 2 },
  cube: { edge: 3 },
  prism: { sides: 3, edge: 3, height: 4 },
  pyramid: { sides: 4, edge: 3, height: 4 },
  cylinder: { radius: 2, height: 4 },
  cone: { radius: 2, height: 4 },
  sphere: { radius: 2 },
}

const TRIAL_NAMES: Record<string, string> = {
  coin: 'Đồng xu',
  die: 'Xúc xắc',
  spinner: 'Vòng quay',
  drawBall: 'Bốc bóng',
}

function Fields({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3">{children}</div>
}

function Text({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
}) {
  // Gợi ý nối qua aria-describedby chứ không nằm trong <label>: nằm trong thì
  // nó bị gộp vào tên trường và trình đọc màn hình đọc cả đoạn dài.
  const id = `scene-${label.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <div className="flex flex-col gap-1 text-sm">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
      {hint && (
        <span id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </span>
      )}
    </div>
  )
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  onChange: (value: number) => void
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className={inputClass}
      />
    </label>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  )
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
