import type { AnswerValue, Question } from '../../contracts/index.ts'
import { formatNumber } from '../../core/format.ts'
import { parseNumericAnswer } from '../../core/grading/numeric.ts'
import { inputClass } from '../ui.ts'

/**
 * Hiển thị một câu hỏi của bước hiện tại.
 *
 * Lưu ý bảo mật: component **không bao giờ** đọc `question.expectedAnswer`.
 * Trên môi trường thật, trường đó đã bị tầng Service của Backend lọc bỏ trước
 * khi trả về cho học sinh (ADR-0004 §2.2).
 */
export function QuestionView({
  question,
  value,
  disabled,
  onAnswer,
}: {
  question: Question
  value: AnswerValue | null
  disabled: boolean
  onAnswer: (value: AnswerValue) => void
}) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-3">
      <legend className="mb-3 text-base font-semibold">{question.prompt}</legend>

      {question.type === 'multipleChoice' &&
        question.options.map((option) => (
          <label
            key={option.id}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-rule px-3 py-2.5 hover:border-accent has-checked:border-accent has-checked:bg-accent/10"
          >
            <input
              type="radio"
              name={question.id}
              value={option.id}
              checked={value?.type === 'choice' && value.optionId === option.id}
              onChange={() => onAnswer({ type: 'choice', optionId: option.id })}
            />
            {option.label}
          </label>
        ))}

      {question.type === 'numeric' && (
        <div className="flex flex-col gap-1.5">
          <label className="flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              aria-label={question.prompt}
              aria-describedby={`${question.id}-doc-so`}
              value={value?.type === 'numeric' ? value.raw : ''}
              onChange={(event) =>
                onAnswer({ type: 'numeric', raw: event.target.value })
              }
              placeholder="Ví dụ: 3,5 hoặc 7/2"
              className={`${inputClass} w-48 text-base`}
            />
            {question.unit && <span className="text-sm">{question.unit}</span>}
          </label>
          <ReadBack
            id={`${question.id}-doc-so`}
            raw={value?.type === 'numeric' ? value.raw : ''}
            unit={question.unit}
          />
        </div>
      )}

      {question.type === 'text' && (
        <textarea
          aria-label={question.prompt}
          maxLength={question.maxLength}
          rows={4}
          value={value?.type === 'text' ? value.text : ''}
          onChange={(event) => onAnswer({ type: 'text', text: event.target.value })}
          className={`${inputClass} text-base`}
        />
      )}
    </fieldset>
  )
}

/**
 * Đọc lại cho em nghe máy đã hiểu đáp án thành số nào.
 *
 * Em gõ "1.000" mà máy hiểu là một nghìn, hay gõ "9 m" ở câu đơn vị cm, thì em
 * thấy ngay để sửa – thay vì nộp xong mới biết bị chấm sai vì cách gõ. Dòng này
 * cố ý không nói đúng hay sai: đó là việc của em ở bước Quan sát.
 */
function ReadBack({ id, raw, unit }: { id: string; raw: string; unit?: string }) {
  if (raw.trim() === '') return <span id={id} hidden />
  const parsed = parseNumericAnswer(raw, unit)
  return parsed === null ? (
    <span id={id} className="text-sm text-warn">
      Máy chưa đọc được số này. Em chỉ cần gõ số, ví dụ 9 hoặc 3,5.
    </span>
  ) : (
    <span id={id} className="text-sm text-muted">
      Máy đọc được: {`${formatNumber(parsed)} ${unit ?? ''}`.trim()}
    </span>
  )
}
