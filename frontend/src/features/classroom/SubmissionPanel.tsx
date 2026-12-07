import { useEffect, useRef, useState } from 'react'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { errorMessage, primaryButtonClass } from '../ui.ts'
import { classroomApi, type SubmissionResult } from './classroomApi.ts'
import { scoreLabel } from './labels.ts'
import { SubmissionDetails } from './SubmissionDetails.tsx'

/** Nộp bài ngay khi xuất hiện; lỗi mạng thì giữ bài làm để gửi lại. */
export function SubmissionPanel({
  runner,
  assignmentId,
  onSubmitted,
}: {
  runner: ExperimentRunner
  assignmentId: string
  /** Máy chủ đã nhận bài: lúc này mới được xoá bản lưu trên máy. */
  onSubmitted?: () => void
}) {
  const [result, setResult] = useState<SubmissionResult | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const sent = useRef(-1)

  useEffect(() => {
    // StrictMode chạy effect hai lần; không được nộp hai bài.
    if (sent.current === attempt) return
    sent.current = attempt
    classroomApi.submit(assignmentId, runner.buildAnswerPayload()).then(
      (found) => {
        setResult(found)
        setError('')
        onSubmitted?.()
      },
      (reason: unknown) => setError(errorMessage(reason)),
    )
    // onSubmitted cố ý không nằm trong danh sách phụ thuộc: đổi hàm gọi lại không
    // được làm nộp bài thêm lần nữa.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [runner, assignmentId, attempt])

  if (result) {
    return (
      <div className="mt-4 flex flex-col gap-4">
        <p className="font-display text-3xl font-bold text-accent">{scoreLabel(result)}</p>
        <SubmissionDetails result={result} />
      </div>
    )
  }
  if (!error) {
    return (
      <p role="status" className="mt-4">
        Đang nộp bài…
      </p>
    )
  }
  return (
    <div className="mt-4 flex flex-col items-start gap-3">
      <p role="alert" className="text-danger">
        {error}
      </p>
      <button
        type="button"
        onClick={() => {
          setError('')
          setAttempt(attempt + 1)
        }}
        className={primaryButtonClass}
      >
        Gửi lại
      </button>
    </div>
  )
}
