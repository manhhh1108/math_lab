import { describe, expect, it } from 'vitest'
import {
  compileExpression,
  ExpressionError,
  findIntersections,
  sampleFunction,
} from './expression.ts'

describe('compileExpression', () => {
  it('tính đúng hàm bậc nhất theo tham số', () => {
    const f = compileExpression('a*x + b')

    expect(f(2, { a: 3, b: 1 })).toBe(7)
    expect(f(0, { a: 3, b: 1 })).toBe(1)
  })

  it('tính đúng hàm bậc hai', () => {
    const f = compileExpression('a*x^2')
    expect(f(3, { a: 2 })).toBe(18)
    expect(f(-3, { a: 2 })).toBe(18)
  })

  it('hiểu các hàm toán quen thuộc của THCS', () => {
    expect(compileExpression('abs(x)')(-4)).toBe(4)
    expect(compileExpression('sqrt(x)')(9)).toBe(3)
  })

  it('trả NaN ngoài miền xác định thay vì ném lỗi', () => {
    expect(compileExpression('sqrt(x)')(-1)).toBeNaN()
    expect(compileExpression('1/x')(0)).toBeNaN()
  })

  it('trả NaN khi thiếu tham số thay vì làm sập lớp vẽ', () => {
    expect(compileExpression('a*x')(2)).toBeNaN()
  })

  it('báo lỗi rõ ràng với biểu thức sai cú pháp', () => {
    expect(() => compileExpression('a*x +')).toThrow(ExpressionError)
    expect(() => compileExpression('a*x +')).toThrow(/Không hiểu biểu thức/)
  })

  it('chặn các định danh nguy hiểm của math.js', () => {
    expect(() => compileExpression('import("x")')).toThrow(/import/)
    expect(() => compileExpression('createUnit("m")')).toThrow(/createUnit/)
  })

  it('không chặn nhầm từ chỉ chứa định danh cấm như một phần', () => {
    expect(() => compileExpression('importance')).not.toThrow()
  })

  it('biên dịch một lần rồi dùng lại được với nhiều bộ tham số', () => {
    const f = compileExpression('a*x + b')

    expect(f(1, { a: 1, b: 0 })).toBe(1)
    expect(f(1, { a: -2, b: 5 })).toBe(3)
  })
})

describe('sampleFunction', () => {
  it('lấy đúng số điểm và trùng hai đầu mút', () => {
    const points = sampleFunction(compileExpression('x'), -2, 2, 4)

    expect(points).toHaveLength(5)
    expect(points[0]).toEqual({ x: -2, y: -2 })
    expect(points.at(-1)).toEqual({ x: 2, y: 2 })
  })

  it('báo lỗi khi số khoảng chia không hợp lệ', () => {
    expect(() => sampleFunction(compileExpression('x'), 0, 1, 0)).toThrow(/steps/)
  })
})

describe('findIntersections', () => {
  it('tìm giao điểm của hai đường thẳng', () => {
    // y = 2x - 1 và y = -x + 5 cắt nhau tại (2; 3).
    const roots = findIntersections(
      compileExpression('2*x - 1'),
      compileExpression('-x + 5'),
      -10,
      10,
    )

    expect(roots).toHaveLength(1)
    expect(roots[0]!.x).toBeCloseTo(2, 6)
    expect(roots[0]!.y).toBeCloseTo(3, 6)
  })

  it('tìm được cả hai giao điểm của parabol với đường thẳng', () => {
    // y = x² và y = 4 cắt nhau tại x = -2 và x = 2.
    const roots = findIntersections(
      compileExpression('x^2'),
      compileExpression('4'),
      -10,
      10,
    )

    expect(roots).toHaveLength(2)
    expect(roots[0]!.x).toBeCloseTo(-2, 6)
    expect(roots[1]!.x).toBeCloseTo(2, 6)
  })

  it('trả mảng rỗng khi hai đồ thị không cắt nhau', () => {
    const roots = findIntersections(
      compileExpression('x^2 + 1'),
      compileExpression('-1'),
      -10,
      10,
    )
    expect(roots).toEqual([])
  })

  it('dùng được tham số đang kéo trên thanh trượt', () => {
    const roots = findIntersections(
      compileExpression('a*x + b'),
      compileExpression('0'),
      -10,
      10,
      { a: 2, b: -6 },
    )

    // 2x - 6 = 0 tại x = 3.
    expect(roots).toHaveLength(1)
    expect(roots[0]!.x).toBeCloseTo(3, 6)
  })

  it('hai đồ thị trùng khít thì không coi là có giao điểm rời rạc', () => {
    // Vô số điểm chung không phải là một tập giao điểm; trả hàng trăm điểm lên
    // màn hình chỉ làm học sinh rối.
    expect(findIntersections(compileExpression('x'), compileExpression('x'), -5, 5))
      .toEqual([])
    expect(
      findIntersections(
        compileExpression('a*x'),
        compileExpression('2*x'),
        -5,
        5,
        { a: 2 },
      ),
    ).toEqual([])
  })
})
