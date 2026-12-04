import type { Parameter } from '../../contracts/index.ts'
import { useProperty } from '../../core/react/useProperty.ts'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { inputClass } from '../ui.ts'

/**
 * Bảng điều khiển tham số – các thanh trượt / công tắc học sinh kéo ở bước
 * Thử nghiệm.
 *
 * Mỗi điều khiển chỉ đăng ký đúng một `Property` của riêng nó, nên kéo thanh
 * trượt `a` không làm vẽ lại thanh trượt `b` hay phần câu hỏi KaTeX bên cạnh.
 */
export function ParameterPanel({
  runner,
  disabled,
}: {
  runner: ExperimentRunner
  disabled: boolean
}) {
  if (runner.spec.parameters.length === 0) return null

  return (
    <fieldset
      disabled={disabled}
      className="flex flex-col gap-4 rounded-xl border border-rule bg-sheet p-5 disabled:opacity-50"
    >
      <legend className="float-left mb-1 w-full font-display text-lg font-semibold">
        Thay đổi thử xem
      </legend>
      {runner.spec.parameters.map((parameter) => (
        <ParameterControl
          key={parameter.key}
          runner={runner}
          parameter={parameter}
        />
      ))}
    </fieldset>
  )
}

function ParameterControl({
  runner,
  parameter,
}: {
  runner: ExperimentRunner
  parameter: Parameter
}) {
  const value = useProperty(runner.parameter(parameter.key))
  const controlId = `param-${parameter.key}`

  switch (parameter.kind) {
    case 'number':
      return (
        <div className="flex flex-col gap-1">
          <label htmlFor={controlId} className="flex justify-between text-sm">
            <span>{parameter.label}</span>
            <span className="text-base font-semibold text-accent tabular-nums">
              {formatNumber(Number(value))}
              {parameter.unit ? ` ${parameter.unit}` : ''}
            </span>
          </label>
          <input
            id={controlId}
            type="range"
            min={parameter.min}
            max={parameter.max}
            step={parameter.step}
            value={Number(value)}
            onChange={(event) =>
              runner.setParameter(parameter.key, event.target.valueAsNumber)
            }
          />
        </div>
      )

    case 'boolean':
      return (
        <label htmlFor={controlId} className="flex items-center gap-3 text-sm">
          <input
            id={controlId}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) =>
              runner.setParameter(parameter.key, event.target.checked)
            }
          />
          {parameter.label}
        </label>
      )

    case 'choice':
      return (
        <div className="flex flex-col gap-1">
          <label htmlFor={controlId} className="text-sm">
            {parameter.label}
          </label>
          <select
            id={controlId}
            value={String(value)}
            onChange={(event) =>
              runner.setParameter(parameter.key, event.target.value)
            }
            className={inputClass}
          >
            {parameter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )
  }
}

/** Hiển thị số theo kiểu Việt Nam (dấu phẩy thập phân). */
function formatNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(
    value,
  )
}
