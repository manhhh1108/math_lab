import { useCallback, useEffect } from 'react'
import { buttonClass, inputClass } from '../ui.ts'
import { useRemote } from '../useRemote.ts'
import {
  classroomApi,
  type AnswerCount,
  type Student,
  type SubmissionResult,
} from './classroomApi.ts'
import { scoreLabel } from './labels.ts'
import { SubmissionDetails } from './SubmissionDetails.tsx'
import { thinkingSigns } from './thinking.ts'

/** Kết quả một bài đã giao: cả lớp trước, từng em sau. */
export function AssignmentReport({
  assignmentId,
  students,
  revision,
}: {
  assignmentId: string
  /** Tăng lên mỗi khi có bài mới nộp, để tải lại. */
  revision: number
  students: Student[]
}) {
  const load = useCallback(async () => {
    const [report, submissions] = await Promise.all([
      classroomApi.report(assignmentId),
      classroomApi.submissions(assignmentId),
    ])
    return { report, submissions }
  }, [assignmentId])
  const { data, error, run, reload } = useRemote(load)
  useEffect(() => {
    if (revision > 0) reload()
  }, [revision, reload])

  const missing = students.filter(({ id }) => data?.report.missingStudentIds.includes(id))
  return (
    <div className="mt-4 flex flex-col gap-5">
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {!data && !error && <p role="status">Đang tải…</p>}
      {data && (
        <>
          <p>
            {missing.length === 0
              ? 'Cả lớp đã nộp.'
              : `Chưa nộp (${missing.length}): ${missing.map(({ fullName }) => fullName).join(', ')}`}
          </p>
          {['predict', 'observe', 'conclude'].map((step) => (
            <AnswerChart
              key={step}
              answers={data.report.answers.filter((answer) => answer.step === step)}
            />
          ))}
          <ul aria-label="Từng học sinh" className="flex flex-col gap-2">
            {students.map(({ id, fullName }) => {
              const result = data.submissions.find(({ studentId }) => studentId === id)
              return (
                result && (
                  <li key={id} className="rounded-lg border border-rule p-3">
                    <details>
                      <summary className="cursor-pointer">
                        {fullName}: <strong>{scoreLabel(result)}</strong>
                      </summary>
                      <div className="mt-3 flex flex-col gap-4">
                        <SubmissionDetails result={result} />
                        <ul aria-label="Cách làm của em" className="list-disc pl-5 text-sm">
                          {thinkingSigns(result).map((sign) => (
                            <li key={sign}>{sign}</li>
                          ))}
                        </ul>
                        <ScoreForm
                          result={result}
                          onScore={(score) => void run(() => classroomApi.score(result.id, score))}
                        />
                      </div>
                    </details>
                  </li>
                )
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

/** Mỗi đáp án một thanh ngang. Đúng hay sai ghi bằng chữ, không chỉ bằng màu. */
function AnswerChart({ answers }: { answers: AnswerCount[] }) {
  if (answers.length === 0) return null
  const total = answers.reduce((sum, { students }) => sum + students, 0)
  const isPrediction = answers[0]!.step === 'predict'
  return (
    <section>
      <h3 className="font-medium">
        {isPrediction && 'Dự đoán: '}
        {answers[0]!.prompt}
      </h3>
      <ul className="mt-2 flex flex-col gap-2 text-sm">
        {answers.map(({ answer, correct, students }) => (
          <li key={answer}>
            <span className="flex justify-between gap-3">
              <span>
                {answer}
                {correct && <span className="ml-2 text-ok">✓ Đúng</span>}
              </span>
              <span className="shrink-0 tabular-nums">{students} em</span>
            </span>
            <span className="mt-1 block h-2 rounded bg-rule/40">
              <span
                className="block h-2 rounded bg-accent"
                style={{ width: `${(students / total) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ScoreForm({
  result,
  onScore,
}: {
  result: SubmissionResult
  onScore: (score: number) => void
}) {
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onScore(Number(new FormData(event.currentTarget).get('score')))
      }}
    >
      <input
        name="score"
        type="number"
        required
        min={0}
        max={10}
        step={0.25}
        defaultValue={result.score}
        aria-label="Điểm"
        className={`${inputClass} w-24`}
      />
      <button type="submit" className={buttonClass}>
        Lưu điểm
      </button>
    </form>
  )
}
