import { describe, expect, it } from 'vitest'
import { findConstructionIssues } from './construction.ts'
import { Geometry2DSceneSchema } from './scenes.ts'

const point = (id: string) => ({ id, type: 'point', inputs: [], options: { x: 0, y: 0 } })

function issuesOf(construction: unknown[]): string[] {
  const result = Geometry2DSceneSchema.safeParse({
    engine: 'geometry2d',
    viewport: { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
    construction,
  })
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('kiểm tra kịch bản dựng hình', () => {
  it('chấp nhận bài dựng đúng thứ tự', () => {
    expect(
      issuesOf([point('A'), point('B'), { id: 'M', type: 'midpoint', inputs: ['A', 'B'] }]),
    ).toEqual([])
  })

  it('từ chối bước dùng đối tượng chưa được dựng', () => {
    expect(
      issuesOf([point('A'), { id: 'M', type: 'midpoint', inputs: ['A', 'B'] }, point('B')]),
    ).toEqual(['Bước "M" dùng đối tượng "B" chưa được dựng trước đó.'])
  })

  it('từ chối hai đối tượng trùng id', () => {
    expect(issuesOf([point('A'), point('A')])).toEqual(['Đối tượng "A" bị trùng.'])
  })

  it('từ chối loại bước dựng không tồn tại', () => {
    expect(issuesOf([{ id: 'A', type: 'hyperbola' }])).toHaveLength(1)
  })

  it('từ chối thiếu đầu vào', () => {
    expect(issuesOf([point('A'), { id: 's', type: 'segment', inputs: ['A'] }])).toEqual([
      'Bước "s" (segment) nhận sai số lượng đối tượng: 1.',
    ])
  })

  it('từ chối đầu vào sai loại', () => {
    expect(
      issuesOf([
        point('A'),
        point('B'),
        { id: 'h', type: 'perpendicular', inputs: ['A', 'B'] },
      ]),
    ).toEqual(['Bước "h" (perpendicular) không dùng được "A" ở vị trí 1.'])
  })

  it('từ chối điểm thiếu toạ độ và đường tròn thiếu bán kính', () => {
    expect(
      issuesOf([
        { id: 'A', type: 'point', options: { x: 1 } },
        point('O'),
        { id: 'c', type: 'circle', inputs: ['O'], options: { radius: 0 } },
      ]),
    ).toEqual([
      'Bước "A" (point) cần toạ độ x, y là số.',
      'Bước "c" (circle) cần bán kính dương hoặc một điểm trên đường tròn.',
    ])
  })

  it('tỉ số cần đúng hai số đo và chỗ đặt nhãn', () => {
    const measures = [
      point('A'),
      point('B'),
      { id: 'ab', type: 'distance', inputs: ['A', 'B'] },
    ] as const
    expect(
      issuesOf([...measures, { id: 't', type: 'ratio', inputs: ['ab', 'ab'], options: { x: 0, y: 0 } }]),
    ).toEqual([])
    expect(
      issuesOf([
        ...measures,
        { id: 't', type: 'ratio', inputs: ['ab', 'A'], options: { x: 0, y: 0 } },
        { id: 'u', type: 'ratio', inputs: ['ab', 'ab'] },
      ]),
    ).toEqual([
      'Bước "t" (ratio) không dùng được "A" ở vị trí 2.',
      'Bước "u" (ratio) cần toạ độ x, y là số.',
    ])
  })

  it('chỉ đúng vị trí bước lỗi để trình soạn bài tô đỏ', () => {
    const issues = findConstructionIssues([
      { id: 'A', type: 'point', inputs: [], options: { x: 0, y: 0 } },
      { id: 'A', type: 'point', inputs: [], options: { x: 0, y: 0 } },
    ])
    expect(issues.map((issue) => issue.index)).toEqual([1])
  })
})
