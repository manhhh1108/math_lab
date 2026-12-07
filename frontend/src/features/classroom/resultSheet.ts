import type { XlsxCell, XlsxSheet } from '../../core/export/xlsx.ts'
import type { Student, SubmissionResult } from './classroomApi.ts'

/**
 * Bảng kết quả một bài được giao, để giáo viên tải về Excel.
 *
 * Phục vụ trực tiếp thực nghiệm sư phạm: mỗi em một dòng, có cả dự đoán ban đầu
 * và đúng/sai từng bước, nên nhóm nghiên cứu tính được tỉ lệ "dự đoán sai nhưng
 * kết luận đúng" mà không phải chép tay từ màn hình.
 */
export const RESULT_COLUMNS = [
  'STT',
  'Học sinh',
  'Đã nộp',
  'Thời điểm nộp',
  'Dự đoán',
  'Dự đoán đúng',
  'Lý do dự đoán',
  'Quan sát',
  'Quan sát đúng',
  'Kết luận',
  'Kết luận đúng',
  'Điểm',
  'Trạng thái',
  'Số thao tác',
  'Thời gian làm (phút)',
  'Số lần thử ghi lại',
] as const

const WIDTHS = [5, 24, 8, 17, 28, 12, 28, 18, 12, 32, 13, 7, 18, 11, 11, 11]

/** Trường học ở Việt Nam đều theo giờ Hà Nội; cố định để file giống nhau ở mọi máy. */
const VIETNAM_TIME = 'Asia/Ho_Chi_Minh'

export function resultSheet({
  assignmentTitle,
  classroomName,
  exportedAt,
  students,
  submissions,
  anonymize,
}: {
  assignmentTitle: string
  classroomName: string
  exportedAt: Date
  students: Student[]
  submissions: SubmissionResult[]
  /** Thay tên bằng HS01, HS02… – học sinh chưa đủ tuổi, không đưa tên thật vào báo cáo. */
  anonymize: boolean
}): XlsxSheet {
  const header = 3
  const rows: XlsxCell[][] = [
    [`Kết quả bài: ${assignmentTitle}`],
    [`Lớp: ${classroomName}. Xuất ngày ${formatDate(exportedAt)}`],
    [],
    [...RESULT_COLUMNS],
  ]

  students.forEach(({ id, fullName }, index) => {
    const name = anonymize ? `HS${String(index + 1).padStart(2, '0')}` : fullName
    const result = submissions.find(({ studentId }) => studentId === id)
    if (!result) {
      rows.push([index + 1, name, 'Chưa'])
      return
    }
    const step = (id: string) => result.answers.find(({ step }) => step === id)
    const duration = result.experiment?.durationMs
    rows.push([
      index + 1,
      name,
      'Có',
      result.submittedAt ? formatDateTime(new Date(result.submittedAt)) : null,
      step('predict')?.answer ?? null,
      correctness(step('predict')),
      result.predictionReason ?? null,
      step('observe')?.answer ?? null,
      correctness(step('observe')),
      step('conclude')?.answer ?? null,
      correctness(step('conclude')),
      result.score ?? null,
      result.status === 'GRADED' ? 'Đã chấm' : 'Chờ chấm tự luận',
      result.experiment?.interactionCount ?? null,
      duration === undefined ? null : Math.round(duration / 6_000) / 10,
      result.experiment?.trials?.length ?? null,
    ])
  })

  return { sheetName: 'Kết quả', rows, boldRows: [0, header], columnWidths: WIDTHS }
}

function correctness(answer?: { correct?: boolean }): string | null {
  if (!answer) return null
  if (answer.correct === undefined) return 'Chờ giáo viên'
  return answer.correct ? 'Đúng' : 'Sai'
}

/** "ket-qua-trai-lang-tru-dung-2026-12-07.xlsx": không dấu để gửi qua Zalo, email không lỗi tên. */
export function resultFileName(assignmentTitle: string, exportedAt: Date): string {
  const slug = assignmentTitle
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const short = slug.length <= SLUG_MAX ? slug : cutAtWord(slug)
  const [day, month, year] = formatDate(exportedAt).split('/')
  return `ket-qua-${short || 'bai'}-${year}-${month}-${day}.xlsx`
}

/** Tên bài có thể dài cả câu; cắt bớt để tên file vẫn đọc được trên điện thoại. */
const SLUG_MAX = 40

/** Cắt ở ranh giới từ gần nhất để không còn nửa chữ như "...-ben-gh". */
function cutAtWord(slug: string): string {
  const head = slug.slice(0, SLUG_MAX + 1)
  const end = head.lastIndexOf('-')
  return end > 0 ? head.slice(0, end) : slug.slice(0, SLUG_MAX)
}

function parts(date: Date): Record<string, string> {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: VIETNAM_TIME,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  return Object.fromEntries(format.formatToParts(date).map(({ type, value }) => [type, value]))
}

function formatDate(date: Date): string {
  const { day, month, year } = parts(date)
  return `${day}/${month}/${year}`
}

function formatDateTime(date: Date): string {
  const { hour, minute } = parts(date)
  return `${formatDate(date)} ${hour}:${minute}`
}
