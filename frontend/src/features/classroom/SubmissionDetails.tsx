import { TrialTable } from '../runner/TrialTable.tsx'
import type { SubmissionResult } from './classroomApi.ts'

/** Từng câu trả lời kèm kết quả chấm; giáo viên và học sinh cùng xem. */
export function SubmissionDetails({ result }: { result: SubmissionResult }) {
  const trials = result.experiment?.trials
  return (
    <>
      <ul className="flex flex-col gap-3">
        {result.answers.map(({ step, prompt, answer, correct }) => (
          <li key={step}>
            <span className="block text-sm text-muted">
              {step === 'predict' ? `Dự đoán: ${prompt}` : prompt}
            </span>
            <span className="font-medium">{answer}</span>
            {correct !== undefined && (
              <span className={correct ? 'ml-2 text-ok' : 'ml-2 text-danger'}>
                {correct ? '✓ Đúng' : '✗ Chưa đúng'}
              </span>
            )}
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
