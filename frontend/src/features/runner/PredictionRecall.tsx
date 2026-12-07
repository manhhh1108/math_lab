import type { AnswerValue, Question } from '../../contracts/index.ts'
import { parseNumericAnswer } from '../../core/grading/numeric.ts'
import { useProperty } from '../../core/react/useProperty.ts'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'

/**
 * Nhắc lại dự đoán ban đầu ở bước Quan sát và Kết luận.
 *
 * Đây là khoảnh khắc quan trọng nhất của quy trình Dự đoán → Quan sát → Giải
 * thích: em đặt điều mình từng nghĩ cạnh điều mình vừa thấy. Nếu hai điều vênh
 * nhau, em buộc phải tự giải thích vì sao – đó mới là lúc hiểu bài. Khi không
 * nhắc lại, nhiều em đã quên mất mình đoán gì và bỏ lỡ sự "vỡ lẽ" đó.
 *
 * Cố ý không nói dự đoán đúng hay sai: để em tự so sánh với kết quả thí nghiệm.
 */
export function PredictionRecall({ runner }: { runner: ExperimentRunner }) {
  const answer = useProperty(runner.answerOf('predict'))
  const reason = useProperty(runner.predictionReason).trim()
  const question = runner.spec.steps.predict.question
  if (!answer || !question) return null

  return (
    <aside
      role="note"
      aria-label="Lúc đầu em đoán"
      className="rounded-lg border border-dashed border-rule bg-page px-3 py-2 text-sm"
    >
      <span className="block text-muted">Lúc đầu em đoán</span>
      <span className="font-medium">{describeAnswer(question, answer)}</span>
      {reason && <span className="block">Vì: {reason}</span>}
    </aside>
  )
}

function describeAnswer(question: Question, answer: AnswerValue): string {
  if (question.type === 'multipleChoice' && answer.type === 'choice') {
    return question.options.find(({ id }) => id === answer.optionId)?.label ?? ''
  }
  if (question.type === 'numeric' && answer.type === 'numeric') {
    const raw = answer.raw.trim()
    // Em đã gõ "12 cm²" thì không ghép thêm đơn vị lần nữa.
    const typedUnit = parseNumericAnswer(raw) === null
    return typedUnit ? raw : `${raw} ${question.unit ?? ''}`.trim()
  }
  return answer.type === 'text' ? answer.text : ''
}
