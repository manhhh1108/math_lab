import type { SubmissionResult } from './classroomApi.ts'

const NUMBER_FORMAT = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

export function scoreLabel({ score, status }: SubmissionResult): string {
  if (score === undefined) return 'Chờ chấm'
  const points = `${NUMBER_FORMAT.format(score)} điểm`
  return status === 'GRADED' ? points : `${points}, chờ chấm tự luận`
}

export function dueLabel(dueAt?: string): string {
  if (!dueAt) return 'Không có hạn nộp'
  const date = new Date(dueAt)
  return `Hạn nộp ${date.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}`
}
