// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Student, SubmissionResult } from './classroomApi.ts'
import { RESULT_COLUMNS, resultFileName, resultSheet } from './resultSheet.ts'

const STUDENTS: Student[] = [
  { id: 'a', fullName: 'Nguyễn Minh Khôi' },
  { id: 'b', fullName: 'Trần Thu Hà' },
]

const KHOI: SubmissionResult = {
  id: 's1',
  assignmentId: 'bai-1',
  studentId: 'a',
  score: 6.67,
  predictionCorrect: false,
  status: 'GRADED',
  submittedAt: '2026-12-07T01:15:00Z',
  predictionReason: 'Vì hình to hơn',
  experiment: { interactionCount: 14, durationMs: 330_000, trials: [{ inputs: [], results: [] }] },
  answers: [
    { step: 'predict', prompt: 'P', answer: 'Lớn hơn', correct: false },
    { step: 'observe', prompt: 'O', answer: '9 cm', correct: true },
    { step: 'conclude', prompt: 'C', answer: 'S = 2πrh' },
  ],
}

function build(anonymize = false) {
  return resultSheet({
    assignmentTitle: 'Trải lăng trụ đứng',
    classroomName: '7A1',
    exportedAt: new Date('2026-12-07T03:00:00Z'),
    students: STUDENTS,
    submissions: [KHOI],
    anonymize,
  })
}

/** Dòng của học sinh thứ `index`, đổi thành từ điển theo tên cột cho dễ đọc. */
function rowOf(index: number, anonymize = false) {
  const sheet = build(anonymize)
  const header = sheet.rows.findIndex((row) => row[0] === RESULT_COLUMNS[0])
  const row = sheet.rows[header + 1 + index]!
  return Object.fromEntries(RESULT_COLUMNS.map((column, at) => [column, row[at]]))
}

describe('resultSheet', () => {
  it('ghi tên bài, lớp và ngày xuất ở đầu bảng, dòng tiêu đề cột in đậm', () => {
    const sheet = build()
    expect(sheet.rows[0]![0]).toBe('Kết quả bài: Trải lăng trụ đứng')
    expect(sheet.rows[1]![0]).toBe('Lớp: 7A1. Xuất ngày 07/12/2026')
    const header = sheet.rows.findIndex((row) => row[0] === RESULT_COLUMNS[0])
    expect(sheet.boldRows).toContain(header)
  })

  it('mỗi em một dòng: câu trả lời, đúng/sai, điểm là số, thời gian tính bằng phút', () => {
    expect(rowOf(0)).toMatchObject({
      'Học sinh': 'Nguyễn Minh Khôi',
      'Đã nộp': 'Có',
      'Thời điểm nộp': '07/12/2026 08:15',
      'Dự đoán': 'Lớn hơn',
      'Dự đoán đúng': 'Sai',
      'Lý do dự đoán': 'Vì hình to hơn',
      'Quan sát': '9 cm',
      'Quan sát đúng': 'Đúng',
      'Kết luận': 'S = 2πrh',
      'Kết luận đúng': 'Chờ giáo viên',
      'Điểm': 6.67,
      'Trạng thái': 'Đã chấm',
      'Số thao tác': 14,
      'Thời gian làm (phút)': 5.5,
      'Số lần thử ghi lại': 1,
    })
  })

  it('em chưa nộp vẫn có dòng để giáo viên thấy đủ sĩ số', () => {
    const row = rowOf(1)
    expect(row).toMatchObject({ 'Học sinh': 'Trần Thu Hà', 'Đã nộp': 'Chưa' })
    expect(row['Điểm'] ?? null).toBeNull()
  })

  it('ẩn tên thì thay bằng mã HS01, HS02… để đưa vào báo cáo', () => {
    expect(rowOf(0, true)['Học sinh']).toBe('HS01')
    expect(rowOf(1, true)['Học sinh']).toBe('HS02')
    expect(JSON.stringify(build(true).rows)).not.toMatch(/Khôi|Thu Hà/)
  })

  it('tên file không dấu, không khoảng trắng', () => {
    expect(resultFileName('Trải lăng trụ đứng', new Date('2026-12-07T03:00:00Z'))).toBe(
      'ket-qua-trai-lang-tru-dung-2026-12-07.xlsx',
    )
  })

  it('cắt tên bài dài để tên file gọn, không cụt giữa chừng thành dấu gạch', () => {
    const name = resultFileName(
      'Trải lăng trụ đứng tam giác: ba mặt bên ghép thành hình gì?',
      new Date('2026-12-07T03:00:00Z'),
    )
    expect(name).toBe('ket-qua-trai-lang-tru-dung-tam-giac-ba-mat-ben-2026-12-07.xlsx')
  })
})
