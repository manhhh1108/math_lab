import { describe, expect, it } from 'vitest'
import { RepeatedTrial } from './RepeatedTrial.ts'

describe('RepeatedTrial', () => {
  it('cùng hạt giống thì ra đúng kết quả cũ', () => {
    const first = new RepeatedTrial(6, 2026)
    const second = new RepeatedTrial(6, 2026)
    first.run(500)
    for (let i = 0; i < 5; i++) second.run(100)
    expect(second.counts).toEqual(first.counts)
    expect(second.last).toBe(first.last)
  })

  it('tung nhiều lần thì tần số tiến gần xác suất', () => {
    const trial = new RepeatedTrial(6, 1)
    trial.run(10_000)
    expect(trial.total).toBe(10_000)
    expect(trial.counts.reduce((a, b) => a + b)).toBe(10_000)
    for (const count of trial.counts) expect(Math.abs(count / 10_000 - 1 / 6)).toBeLessThan(0.02)
  })

  it('lịch sử đủ thưa để vẽ nhanh nhưng luôn có lần cuối', () => {
    const trial = new RepeatedTrial(2, 1)
    trial.run(10_000)
    expect(trial.history.length).toBeLessThan(400)
    expect(trial.history[0]!.total).toBe(1)
    expect(trial.history.at(-1)).toEqual({ total: 10_000, counts: trial.counts })
  })

  it('lượt mới bắt đầu từ 0 nhưng ra kết quả khác', () => {
    const trial = new RepeatedTrial(6, 7)
    trial.run(100)
    const before = trial.counts
    trial.clear()
    expect([trial.total, trial.last, trial.history]).toEqual([0, null, []])
    trial.run(100)
    expect(trial.counts).not.toEqual(before)
  })
})
