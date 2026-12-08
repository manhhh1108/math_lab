import { TrialTable } from '../runner/TrialTable.tsx'
import type { SubmissionResult } from './classroomApi.ts'

/** Từng câu trả lời kèm kết quả chấm; giáo viên và học sinh cùng xem. */
export function SubmissionDetails({ result }: { result: SubmissionResult }) {
  const trials = result.experiment?.trials
  return (
    <>
      <ul className="flex flex-col gap-3">
        {result.answers.map(({ step, prompt, answer, correct, expected }) => (
          <li key={step}>
            <span className="block text-sm text-muted">
              {step === 'predict' ? `Dự đoán ban đầu (không tính điểm): ${prompt}` : prompt}
            </span>
            <span className="font-medium">{answer}</span>
            {correct !== undefined &&
              (step === 'predict' ? (
                <PredictionOutcome correct={correct} expected={expected} />
              ) : (
                <span className={correct ? 'ml-2 text-ok' : 'ml-2 text-danger'}>
                  {correct ? '✓ Đúng' : `✗ Chưa đúng${expected ? `. Đáp án: ${expected}` : ''}`}
                </span>
              ))}
            {step === 'predict' && result.predictionReason && (
              <span className="block">Vì: {result.predictionReason}</span>
            )}
          </li>
        ))}
      </ul>
      {trials && trials.length > 0 && <TrialTable trials={trials} />}
    </>
  )
}

/**
 * Dự đoán không tính điểm, nên không đánh dấu ✗ đỏ như một câu làm sai.
 *
 * Nếu thấy dự đoán bị gạch đỏ, học sinh sẽ hiểu là đoán sai bị trừ điểm, và lần sau
 * ngại nói thật suy nghĩ của mình – mà đó chính là dữ liệu giáo viên cần. Đoán khác
 * kết quả là chuyện bình thường của người làm thí nghiệm, nên viết bằng giọng trung tính.
 */
function PredictionOutcome({ correct, expected }: { correct: boolean; expected?: string }) {
  return (
    <span className="block text-sm text-muted">
      {correct
        ? 'Đúng như kết quả thí nghiệm'
        : `Khác với kết quả thí nghiệm${expected ? `: ${expected}` : ''}`}
    </span>
  )
}
