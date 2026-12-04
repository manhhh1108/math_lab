import { describe, expect, it } from 'vitest'
import { DependencyGraph } from './DependencyGraph.ts'

describe('DependencyGraph', () => {
  it('đồ thị hình thoi: đối tượng con chỉ xuất hiện một lần, sau mọi cha', () => {
    // A kéo theo M và N; đoạn MN phụ thuộc cả hai.
    const graph = new DependencyGraph([
      { id: 'A', parents: [] },
      { id: 'M', parents: ['A'] },
      { id: 'N', parents: ['A'] },
      { id: 'MN', parents: ['M', 'N'] },
    ])

    expect(graph.affectedBy('A')).toEqual(['A', 'M', 'N', 'MN'])
  })

  it('không đụng tới đối tượng ngoài nhánh bị ảnh hưởng', () => {
    const graph = new DependencyGraph([
      { id: 'A', parents: [] },
      { id: 'B', parents: [] },
      { id: 'C', parents: [] },
      { id: 'AB', parents: ['A', 'B'] },
      { id: 'BC', parents: ['B', 'C'] },
    ])

    expect(graph.affectedBy('A')).toEqual(['A', 'AB'])
  })

  it('chờ nhánh dài hơn tính xong rồi mới tính đối tượng chung', () => {
    // Z nối thẳng với A nhưng cũng phụ thuộc vào chuỗi A → X → Y.
    const graph = new DependencyGraph([
      { id: 'A', parents: [] },
      { id: 'Z', parents: ['A', 'Y'] },
      { id: 'X', parents: ['A'] },
      { id: 'Y', parents: ['X'] },
    ])

    expect(graph.affectedBy('A')).toEqual(['A', 'X', 'Y', 'Z'])
  })

  it('chấp nhận một đối tượng dùng cùng một cha hai lần', () => {
    const graph = new DependencyGraph([
      { id: 'A', parents: [] },
      { id: 'AA', parents: ['A', 'A'] },
    ])

    expect(graph.affectedBy('A')).toEqual(['A', 'AA'])
  })

  it('từ chối phụ thuộc vòng', () => {
    expect(
      () =>
        new DependencyGraph([
          { id: 'A', parents: ['B'] },
          { id: 'B', parents: ['A'] },
        ]),
    ).toThrow(/phụ thuộc vòng.*A.*B/i)
  })

  it('từ chối cha không tồn tại', () => {
    expect(() => new DependencyGraph([{ id: 'M', parents: ['A'] }])).toThrow(
      /"M".*"A"/,
    )
  })
})
