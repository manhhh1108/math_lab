import { describe, expect, it } from 'vitest'
import type { SubmissionResult } from './classroomApi.ts'
import { thinkingSigns } from './thinking.ts'

const trial = (...values: string[]) => ({
  inputs: values.map((value, index) => ({ label: `x${index}`, value })),
  results: [],
})

const result = (changes: Partial<SubmissionResult>): SubmissionResult => ({
  id: 's',
  assignmentId: 'a',
  studentId: 'h',
  status: 'GRADED',
  answers: [],
  ...changes,
})

const concluded = (predictionCorrect: boolean, correct?: boolean) =>
  thinkingSigns(
    result({ predictionCorrect, answers: [{ step: 'conclude', prompt: '', answer: '', correct }] }),
  )

const experiment = (...trials: ReturnType<typeof trial>[]) =>
  thinkingSigns(result({ experiment: { interactionCount: 5, durationMs: 125_000, trials } }))

describe('dấu hiệu tư duy', () => {
  it('so dự đoán với kết luận', () => {
    expect(concluded(false, true)[0]).toMatch(/Đổi được suy nghĩ/)
    expect(concluded(false, false)[0]).toMatch(/Vẫn chưa đúng/)
    expect(concluded(true, true)[0]).toMatch(/Đúng từ dự đoán/)
    expect(concluded(true, false)[0]).toMatch(/nên hỏi lại/)
  })

  it('không kết luận gì khi câu kết luận chờ giáo viên chấm', () => {
    expect(concluded(false)).toEqual([])
  })

  it('đếm những lần chỉ đổi một yếu tố', () => {
    const signs = experiment(trial('1', '1'), trial('2', '1'), trial('3', '2'), trial('3', '2'))
    expect(signs).toContain('Ghi 4 lần thử; 1 trong 2 lần thay đổi chỉ đổi một yếu tố.')
  })

  it('bài có một yếu tố thì chỉ đếm số lần thử', () => {
    expect(experiment(trial('1'), trial('2'))).toContain('Ghi 2 lần thử để so sánh.')
  })

  it('không ghi lần thử nào', () => {
    const signs = experiment()
    expect(signs).toContain('Không ghi lại lần thử nào.')
    expect(signs).toContain('Thao tác 5 lần, làm bài trong 2 phút.')
  })
})
