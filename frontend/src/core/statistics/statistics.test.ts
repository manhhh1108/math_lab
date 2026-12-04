import { describe, expect, it } from 'vitest'
import { frequencies, groupIntoBins, mean, median, modes, parseData, range, stdDev, variance } from './statistics.ts'

describe('số đặc trưng', () => {
  it('trung bình, khoảng biến thiên, phương sai, độ lệch chuẩn', () => {
    const values = [2, 4, 4, 4, 5, 5, 7, 9]
    expect(mean(values)).toBe(5)
    expect(range(values)).toBe(7)
    expect(variance(values)).toBe(4)
    expect(stdDev(values)).toBe(2)
  })

  it('trung vị khi số phần tử lẻ và chẵn, không cần xếp trước', () => {
    expect(median([9, 1, 5])).toBe(5)
    expect(median([10, 1, 2, 3])).toBe(2.5)
  })

  it('có thể có nhiều mốt, hoặc không có mốt nào', () => {
    expect(modes([1, 2, 2, 3, 3])).toEqual([2, 3])
    expect(modes([1, 2, 3])).toEqual([])
    expect(modes([7])).toEqual([7])
  })

  it('dãy rỗng không có số đặc trưng', () => {
    expect([mean([]), median([]), range([])]).toEqual([NaN, NaN, NaN])
    expect(modes([])).toEqual([])
  })
})

describe('bảng tần số', () => {
  it('đếm và xếp theo giá trị', () => {
    expect(frequencies([10, 9, 10])).toEqual([
      { value: 9, count: 1 },
      { value: 10, count: 2 },
    ])
  })

  it('ghép nhóm không bỏ sót giá trị lớn nhất', () => {
    const bins = groupIntoBins([0, 1, 2, 3, 4, 5, 6, 7, 8, 10], 5)
    expect(bins.map(({ count }) => count)).toEqual([2, 2, 2, 2, 2])
    expect(bins.at(-1)).toMatchObject({ from: 8, to: 10 })
    expect(groupIntoBins([3, 3], 5)).toEqual([{ from: 3, to: 3, count: 2 }])
  })
})

describe('đọc dữ liệu học sinh nhập', () => {
  it('nhận dấu chấm phẩy, khoảng trắng và số thập phân kiểu Việt Nam', () => {
    expect(parseData('7,5; 8  9;')).toEqual([7.5, 8, 9])
  })

  it('báo sai khi có chữ, hoặc quá dài', () => {
    expect(parseData('7; tám')).toBeNull()
    expect(parseData('')).toBeNull()
    expect(parseData('1 '.repeat(1001))).toBeNull()
  })
})
