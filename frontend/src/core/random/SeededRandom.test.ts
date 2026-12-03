import { describe, expect, it } from 'vitest'
import { SeededRandom } from './SeededRandom.ts'

describe('SeededRandom (Mulberry32)', () => {
  it('cùng hạt giống cho cùng một dãy số', () => {
    const a = new SeededRandom(2026)
    const b = new SeededRandom(2026)

    const seqA = Array.from({ length: 50 }, () => a.nextFloat())
    const seqB = Array.from({ length: 50 }, () => b.nextFloat())

    expect(seqA).toEqual(seqB)
  })

  it('hạt giống khác nhau cho dãy số khác nhau', () => {
    const a = new SeededRandom(1)
    const b = new SeededRandom(2)

    expect(a.nextFloat()).not.toBe(b.nextFloat())
  })

  it('nextFloat() luôn nằm trong nửa khoảng [0, 1)', () => {
    const rng = new SeededRandom(7)

    for (let i = 0; i < 10_000; i++) {
      const v = rng.nextFloat()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('reset() phát lại chính xác dãy số từ đầu', () => {
    const rng = new SeededRandom(99)
    const first = Array.from({ length: 20 }, () => rng.nextFloat())

    rng.reset()
    const again = Array.from({ length: 20 }, () => rng.nextFloat())

    expect(again).toEqual(first)
  })

  it('nextInt() nằm trong đoạn đóng [min, max] và phủ hết hai đầu mút', () => {
    const rng = new SeededRandom(123)
    const seen = new Set<number>()

    for (let i = 0; i < 5_000; i++) {
      const v = rng.nextInt(1, 6)
      expect(Number.isInteger(v)).toBe(true)
      expect(v).toBeGreaterThanOrEqual(1)
      expect(v).toBeLessThanOrEqual(6)
      seen.add(v)
    }

    expect(seen).toEqual(new Set([1, 2, 3, 4, 5, 6]))
  })

  it('nextInt() với min === max luôn trả về chính giá trị đó', () => {
    const rng = new SeededRandom(5)
    expect(rng.nextInt(4, 4)).toBe(4)
  })

  it('nextInt() báo lỗi khi min > max', () => {
    const rng = new SeededRandom(5)
    expect(() => rng.nextInt(6, 1)).toThrow(/min/i)
  })

  it('đếm đúng số lần gọi để phục vụ phát lại thí nghiệm', () => {
    const rng = new SeededRandom(5)
    rng.nextFloat()
    rng.nextInt(1, 6)
    expect(rng.callCount).toBe(2)

    rng.reset()
    expect(rng.callCount).toBe(0)
  })

  it('tung xu 10.000 lần cho tỉ lệ sấp/ngửa sát 50% (kiểm định chất lượng PRNG)', () => {
    const rng = new SeededRandom(20261203)
    let heads = 0
    for (let i = 0; i < 10_000; i++) {
      if (rng.nextInt(0, 1) === 1) heads++
    }

    expect(heads / 10_000).toBeCloseTo(0.5, 1)
  })

  it('pick() chọn phần tử thuộc mảng và tái lập được', () => {
    const items = ['đỏ', 'xanh', 'vàng'] as const
    const a = new SeededRandom(42)
    const b = new SeededRandom(42)

    const picked = a.pick(items)
    expect(items).toContain(picked)
    expect(b.pick(items)).toBe(picked)
  })

  it('pick() báo lỗi với mảng rỗng', () => {
    const rng = new SeededRandom(1)
    expect(() => rng.pick([])).toThrow(/rỗng/i)
  })

  it('shuffle() trả mảng mới, giữ nguyên đa tập phần tử và tái lập được', () => {
    const source = [1, 2, 3, 4, 5, 6, 7, 8]
    const a = new SeededRandom(2024)
    const b = new SeededRandom(2024)

    const shuffled = a.shuffle(source)

    expect(shuffled).not.toBe(source)
    expect(source).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect([...shuffled].sort((x, y) => x - y)).toEqual(source)
    expect(b.shuffle(source)).toEqual(shuffled)
  })
})
