import { describe, expect, it } from 'vitest'
import { isNumericAnswerCorrect, parseNumericAnswer } from './numeric.ts'

describe('parseNumericAnswer', () => {
  it('đọc số nguyên và số âm', () => {
    expect(parseNumericAnswer('12')).toBe(12)
    expect(parseNumericAnswer('-12')).toBe(-12)
    expect(parseNumericAnswer('+12')).toBe(12)
  })

  it('chấp nhận dấu trừ Unicode − mà bàn phím/sách in hay dùng', () => {
    expect(parseNumericAnswer('−3')).toBe(-3)
  })

  it('đọc dấu phẩy thập phân kiểu Việt Nam', () => {
    expect(parseNumericAnswer('3,5')).toBe(3.5)
    expect(parseNumericAnswer('-0,25')).toBe(-0.25)
  })

  it('đọc dấu chấm thập phân kiểu quốc tế', () => {
    expect(parseNumericAnswer('3.5')).toBe(3.5)
    expect(parseNumericAnswer('0.125')).toBe(0.125)
  })

  it('bỏ qua khoảng trắng thừa học sinh gõ lẫn', () => {
    expect(parseNumericAnswer('  3 , 5  ')).toBe(3.5)
  })

  it('hiểu dấu chấm phân nhóm hàng nghìn kiểu Việt Nam', () => {
    expect(parseNumericAnswer('1.000')).toBe(1000)
    expect(parseNumericAnswer('1.000.000')).toBe(1_000_000)
  })

  it('khi có cả chấm và phẩy thì dấu đứng sau là dấu thập phân', () => {
    expect(parseNumericAnswer('1.234,5')).toBe(1234.5)
    expect(parseNumericAnswer('1,234.5')).toBe(1234.5)
  })

  it('đọc phân số a/b', () => {
    expect(parseNumericAnswer('7/2')).toBe(3.5)
    expect(parseNumericAnswer('-7/2')).toBe(-3.5)
    expect(parseNumericAnswer('3/4')).toBe(0.75)
    expect(parseNumericAnswer('2,5/2')).toBe(1.25)
  })

  it('trả null cho phân số có mẫu bằng 0', () => {
    expect(parseNumericAnswer('1/0')).toBeNull()
  })

  it('trả null cho dữ liệu không phải số', () => {
    expect(parseNumericAnswer('')).toBeNull()
    expect(parseNumericAnswer('   ')).toBeNull()
    expect(parseNumericAnswer('ba phẩy năm')).toBeNull()
    expect(parseNumericAnswer('3,5,6')).toBeNull()
    expect(parseNumericAnswer('7/2/3')).toBeNull()
    expect(parseNumericAnswer('--3')).toBeNull()
    expect(parseNumericAnswer('3e5')).toBeNull()
  })
})

describe('isNumericAnswerCorrect', () => {
  it('chấp nhận hai cách viết thập phân cho cùng một đáp án', () => {
    expect(isNumericAnswerCorrect('3,5', 3.5)).toBe(true)
    expect(isNumericAnswerCorrect('3.5', 3.5)).toBe(true)
    expect(isNumericAnswerCorrect('7/2', 3.5)).toBe(true)
  })

  it('áp dụng sai số cho phép', () => {
    expect(isNumericAnswerCorrect('3,14', Math.PI, 0.01)).toBe(true)
    expect(isNumericAnswerCorrect('3,1', Math.PI, 0.01)).toBe(false)
  })

  it('bỏ qua sai số dấu phẩy động khi không khai báo tolerance', () => {
    expect(isNumericAnswerCorrect('0,3', 0.1 + 0.2)).toBe(true)
  })

  it('trả false khi không đọc được số', () => {
    expect(isNumericAnswerCorrect('chịu', 3.5)).toBe(false)
  })

  it('báo lỗi khi tolerance âm', () => {
    expect(() => isNumericAnswerCorrect('1', 1, -0.5)).toThrow(/tolerance/i)
  })
})
