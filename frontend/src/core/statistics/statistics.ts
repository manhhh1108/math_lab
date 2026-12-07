import { parseNumericAnswer } from '../grading/numeric.ts'

const MAX_VALUES = 1000

const sum = (values: readonly number[]) => values.reduce((total, each) => total + each, 0)

/** Các hàm bên dưới trả `NaN` khi dãy rỗng. */
export const mean = (values: readonly number[]): number => sum(values) / values.length

export function median(values: readonly number[]): number {
  if (values.length === 0) return NaN
  const sorted = values.toSorted((a, b) => a - b)
  const half = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2
}

/** Mọi giá trị có tần số lớn nhất. Các giá trị xuất hiện như nhau thì không có mốt. */
export function modes(values: readonly number[]): number[] {
  const table = frequencies(values)
  const highest = Math.max(...table.map(({ count }) => count))
  const found = table.filter(({ count }) => count === highest)
  return found.length === table.length && table.length > 1 ? [] : found.map(({ value }) => value)
}

export function range(values: readonly number[]): number {
  return values.length === 0 ? NaN : Math.max(...values) - Math.min(...values)
}

/** Phương sai của mẫu số liệu theo SGK: chia cho n, không phải n − 1. */
export function variance(values: readonly number[]): number {
  const average = mean(values)
  return mean(values.map((value) => (value - average) ** 2))
}

export const stdDev = (values: readonly number[]): number => Math.sqrt(variance(values))

export function frequencies(values: readonly number[]): { value: number; count: number }[] {
  const counts = new Map<number, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .toSorted((a, b) => a.value - b.value)
}

/** Chia thành các nhóm `[from; to)` bằng nhau; nhóm cuối lấy cả đầu phải. */
export function groupIntoBins(
  values: readonly number[],
  binCount: number,
): { from: number; to: number; count: number }[] {
  if (values.length === 0) return []
  const low = Math.min(...values)
  const width = range(values) / binCount
  if (width === 0) return [{ from: low, to: low, count: values.length }]
  const bins = Array.from({ length: binCount }, (_, i) => ({
    from: low + i * width,
    to: low + (i + 1) * width,
    count: 0,
  }))
  for (const value of values) {
    bins[Math.min(binCount - 1, Math.floor((value - low) / width))]!.count++
  }
  return bins
}

/** Đọc `7,5; 8; 9`. Dấu phẩy là dấu thập phân nên không dùng để ngăn cách. */
export function parseData(text: string): number[] | null {
  const parts = text.split(/[;\s]+/).filter(Boolean)
  if (parts.length === 0 || parts.length > MAX_VALUES) return null
  const values = parts.map((text) => parseNumericAnswer(text))
  return values.every((value) => value !== null) ? values : null
}
