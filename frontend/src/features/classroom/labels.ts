import type { AssignmentSummary, SubmissionResult } from './classroomApi.ts'

const NUMBER_FORMAT = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

export function scoreLabel({ score, status }: SubmissionResult): string {
  if (score === undefined) return 'Chờ chấm'
  const points = `${NUMBER_FORMAT.format(score)} điểm`
  return status === 'GRADED' ? points : `${points}, chờ chấm tự luận`
}

/** Tóm tắt cả lớp trên một dòng. */
export function summaryLabel(summary: AssignmentSummary, classSize: number): string {
  const { submitted, predicted, predictedRight, changedMind } = summary
  const parts = [`Đã nộp ${submitted}/${classSize}`]
  if (predicted > 0) parts.push(`dự đoán đúng ${predictedRight}/${predicted}`)
  if (changedMind > 0) parts.push(`${changedMind} em dự đoán sai nhưng kết luận đúng`)
  return parts.join(', ')
}

export function dueLabel(dueAt?: string): string {
  if (!dueAt) return 'Không có hạn nộp'
  const date = new Date(dueAt)
  return `Hạn nộp ${date.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}`
}
