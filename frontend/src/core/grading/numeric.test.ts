// Bộ đọc số không đụng tới DOM: chạy trên Node cho nhanh, khỏi dựng jsdom.
// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { NUMERIC_ANSWER_CASES } from '../../contracts/fixtures-numeric.ts'
import { isNumericAnswerCorrect, parseNumericAnswer } from './numeric.ts'

describe('parseNumericAnswer', () => {
  it.each(NUMERIC_ANSWER_CASES)('"$raw" ($unit) → $value', ({ raw, unit, value }) => {
    expect(parseNumericAnswer(raw, unit)).toBe(value)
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
    expect(isNumericAnswerCorrect('3,6', 3.5, 0.1)).toBe(true)
  })

  it('bỏ qua sai số dấu phẩy động khi không khai báo tolerance', () => {
    expect(isNumericAnswerCorrect('0,3', 0.1 + 0.2)).toBe(true)
  })

  it('trả false khi không đọc được số', () => {
    expect(isNumericAnswerCorrect('chịu', 3.5)).toBe(false)
  })

  it('nhận đáp án gõ kèm đơn vị của câu hỏi', () => {
    expect(isNumericAnswerCorrect('9 cm', 9, 0, 'cm')).toBe(true)
    expect(isNumericAnswerCorrect('9 m', 9, 0, 'cm')).toBe(false)
  })

  it('báo lỗi khi tolerance âm', () => {
    expect(() => isNumericAnswerCorrect('1', 1, -0.5)).toThrow(/tolerance/i)
  })
})
