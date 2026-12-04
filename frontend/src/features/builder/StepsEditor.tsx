import { STEP_IDS, type ExperimentSpec, type Question, type StepId } from '../../contracts/index.ts'
import { buttonClass, inputClass } from '../ui.ts'

const STEP_NAMES: Record<StepId, string> = {
  predict: '1. Dự đoán',
  experiment: '2. Thử nghiệm',
  observe: '3. Quan sát',
  conclude: '4. Kết luận',
}

/** Soạn nội dung bốn bước: lời dẫn, câu hỏi, đáp án và cổng. */
export function StepsEditor({
  steps,
  parameterKeys,
  onChange,
}: {
  steps: ExperimentSpec['steps']
  /** Khoá các tham số hiện có, để chọn cổng không gõ sai tên. */
  parameterKeys: string[]
  onChange: (steps: ExperimentSpec['steps']) => void
}) {
  return (
    <div className="flex flex-col gap-5">
      {STEP_IDS.map((id) => (
        <section key={id} className="flex flex-col gap-2 rounded-lg border border-rule p-3">
          <h3 className="font-semibold">{STEP_NAMES[id]}</h3>

          <label className="flex flex-col gap-1 text-sm">
            <span>Lời dẫn</span>
            <textarea
              rows={2}
              value={steps[id].prompt}
              onChange={(event) =>
                onChange({ ...steps, [id]: { ...steps[id], prompt: event.target.value } })
              }
              className={inputClass}
            />
          </label>

          {id === 'experiment' ? (
            <GateEditor
              gate={steps.experiment.gate}
              parameterKeys={parameterKeys}
              onChange={(gate) =>
                onChange({ ...steps, experiment: { ...steps.experiment, gate } })
              }
            />
          ) : (
            <QuestionEditor
              question={steps[id].question}
              optional={id === 'observe'}
              onChange={(question) =>
                onChange({ ...steps, [id]: { ...steps[id], question } })
              }
            />
          )}

          {id === 'conclude' && (
            <label className="flex flex-col gap-1 text-sm">
              <span>Giải thích hiện sau khi nộp</span>
              <textarea
                rows={2}
                value={steps.conclude.explanation ?? ''}
                onChange={(event) =>
                  onChange({
                    ...steps,
                    conclude: { ...steps.conclude, explanation: event.target.value || undefined },
                  })
                }
                className={inputClass}
              />
            </label>
          )}
        </section>
      ))}
    </div>
  )
}

function GateEditor({
  gate,
  parameterKeys,
  onChange,
}: {
  gate: ExperimentSpec['steps']['experiment']['gate']
  parameterKeys: string[]
  onChange: (gate: ExperimentSpec['steps']['experiment']['gate']) => void
}) {
  const firstKey = parameterKeys[0] ?? ''
  return (
    <div className="flex flex-col gap-2 text-sm">
      <label className="flex flex-col gap-1">
        <span>Điều kiện mở cổng</span>
        <select
          value={gate.type}
          onChange={(event) => {
            const type = event.target.value
            if (type === 'none') onChange({ type: 'none' })
            else if (type === 'minInteractions') onChange({ type: 'minInteractions', count: 3 })
            else if (type === 'parametersTouched')
              onChange({ type: 'parametersTouched', keys: firstKey ? [firstKey] : [] })
            else onChange({ type: 'parameterReachedRange', key: firstKey, min: 0, max: 1 })
          }}
          className={inputClass}
        >
          <option value="none">Không yêu cầu gì</option>
          <option value="minInteractions">Phải thao tác đủ số lần</option>
          <option value="parametersTouched" disabled={parameterKeys.length === 0}>
            Phải chạm tới các tham số
          </option>
          <option value="parameterReachedRange" disabled={parameterKeys.length === 0}>
            Phải kéo một tham số tới khoảng
          </option>
        </select>
      </label>

      {gate.type === 'minInteractions' && (
        <label className="flex flex-col gap-1">
          <span>Số lần tối thiểu</span>
          <input
            type="number"
            min={1}
            value={gate.count}
            onChange={(event) =>
              onChange({ type: 'minInteractions', count: event.target.valueAsNumber || 1 })
            }
            className={inputClass}
          />
        </label>
      )}

      {gate.type === 'parametersTouched' && (
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-1">Các tham số bắt buộc phải thử</legend>
          {parameterKeys.map((key) => (
            <label key={key} className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={gate.keys.includes(key)}
                onChange={(event) =>
                  onChange({
                    type: 'parametersTouched',
                    keys: event.target.checked
                      ? [...gate.keys, key]
                      : gate.keys.filter((each) => each !== key),
                  })
                }
              />
              {key}
            </label>
          ))}
        </fieldset>
      )}

      {gate.type === 'parameterReachedRange' && (
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1">
            <span>Tham số</span>
            <select
              value={gate.key}
              onChange={(event) => onChange({ ...gate, key: event.target.value })}
              className={inputClass}
            >
              {parameterKeys.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span>Từ</span>
            <input
              type="number"
              value={gate.min}
              onChange={(event) => onChange({ ...gate, min: event.target.valueAsNumber })}
              className={`${inputClass} w-24`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Đến</span>
            <input
              type="number"
              value={gate.max}
              onChange={(event) => onChange({ ...gate, max: event.target.valueAsNumber })}
              className={`${inputClass} w-24`}
            />
          </label>
        </div>
      )}
    </div>
  )
}

function QuestionEditor({
  question,
  optional,
  onChange,
}: {
  question?: Question
  optional: boolean
  onChange: (question: Question | undefined) => void
}) {
  if (!question) {
    return (
      <button
        type="button"
        onClick={() =>
          onChange({
            id: 'cauHoi',
            type: 'text',
            prompt: 'Em thấy gì?',
            maxLength: 500,
          })
        }
        className={buttonClass}
      >
        Thêm câu hỏi
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      <label className="flex flex-col gap-1">
        <span>Câu hỏi</span>
        <input
          value={question.prompt}
          onChange={(event) => onChange({ ...question, prompt: event.target.value })}
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span>Dạng trả lời</span>
        <select
          value={question.type}
          onChange={(event) => onChange(switchType(question, event.target.value))}
          className={inputClass}
        >
          <option value="multipleChoice">Trắc nghiệm</option>
          <option value="numeric">Điền số</option>
          <option value="text">Tự luận ngắn</option>
        </select>
      </label>

      {question.type === 'multipleChoice' && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1">Các phương án (chọn ô tròn để đánh dấu đáp án đúng)</legend>
          {question.options.map((option, index) => (
            <span key={option.id} className="flex items-center gap-2">
              <input
                type="radio"
                name={`dapAn-${question.id}`}
                checked={question.expectedAnswer === option.id}
                onChange={() => onChange({ ...question, expectedAnswer: option.id })}
                aria-label={`Đáp án đúng là phương án ${index + 1}`}
              />
              <input
                value={option.label}
                onChange={(event) =>
                  onChange({
                    ...question,
                    options: question.options.map((each, position) =>
                      position === index ? { ...each, label: event.target.value } : each,
                    ),
                  })
                }
                className={`${inputClass} flex-1`}
              />
            </span>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...question,
                options: [
                  ...question.options,
                  { id: `pa${question.options.length + 1}`, label: 'Phương án mới' },
                ],
              })
            }
            className={buttonClass}
          >
            Thêm phương án
          </button>
        </fieldset>
      )}

      {question.type === 'numeric' && (
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1">
            <span>Đáp án</span>
            <input
              type="number"
              value={question.expectedAnswer?.value ?? 0}
              onChange={(event) =>
                onChange({
                  ...question,
                  expectedAnswer: {
                    value: event.target.valueAsNumber || 0,
                    tolerance: question.expectedAnswer?.tolerance ?? 0.001,
                  },
                })
              }
              className={`${inputClass} w-32`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Sai số cho phép</span>
            <input
              type="number"
              min={0}
              step="any"
              value={question.expectedAnswer?.tolerance ?? 0.001}
              onChange={(event) =>
                onChange({
                  ...question,
                  expectedAnswer: {
                    value: question.expectedAnswer?.value ?? 0,
                    tolerance: Math.max(0, event.target.valueAsNumber || 0),
                  },
                })
              }
              className={`${inputClass} w-32`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Đơn vị</span>
            <input
              value={question.unit ?? ''}
              onChange={(event) => onChange({ ...question, unit: event.target.value || undefined })}
              className={`${inputClass} w-24`}
            />
          </label>
        </div>
      )}

      {optional && (
        <button type="button" onClick={() => onChange(undefined)} className={buttonClass}>
          Bỏ câu hỏi này
        </button>
      )}
    </div>
  )
}

/** Đổi dạng câu hỏi nhưng giữ lại id và lời hỏi đã gõ. */
function switchType(question: Question, type: string): Question {
  const base = { id: question.id, prompt: question.prompt }
  if (type === 'multipleChoice') {
    return {
      ...base,
      type: 'multipleChoice',
      options: [
        { id: 'a', label: 'Phương án A' },
        { id: 'b', label: 'Phương án B' },
      ],
      expectedAnswer: 'a',
    }
  }
  if (type === 'numeric') {
    return { ...base, type: 'numeric', expectedAnswer: { value: 0, tolerance: 0.001 } }
  }
  return { ...base, type: 'text', maxLength: 500 }
}
