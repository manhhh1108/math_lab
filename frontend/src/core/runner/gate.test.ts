import { describe, expect, it } from 'vitest'
import type { InteractionGate } from '../../contracts/index.ts'
import { emptyGateTrace, evaluateInteractionGate, type GateTrace } from './gate.ts'

function traceWith(overrides: Partial<GateTrace>): GateTrace {
  return { ...emptyGateTrace(), ...overrides }
}

describe('evaluateInteractionGate', () => {
  it('cổng "none" luôn mở', () => {
    const result = evaluateInteractionGate({ type: 'none' }, emptyGateTrace())
    expect(result.open).toBe(true)
  })

  describe('minInteractions', () => {
    const gate: InteractionGate = { type: 'minInteractions', count: 5 }

    it('đóng khi chưa đủ số lần thao tác và báo tiến độ', () => {
      const result = evaluateInteractionGate(
        gate,
        traceWith({ interactionCount: 2 }),
      )

      expect(result.open).toBe(false)
      expect(result.progress).toEqual({ current: 2, required: 5 })
      expect(result.message).toMatch(/5/)
    })

    it('mở khi đã đủ hoặc vượt số lần thao tác', () => {
      expect(
        evaluateInteractionGate(gate, traceWith({ interactionCount: 5 })).open,
      ).toBe(true)
      expect(
        evaluateInteractionGate(gate, traceWith({ interactionCount: 9 })).open,
      ).toBe(true)
    })
  })

  describe('parametersTouched', () => {
    const gate: InteractionGate = {
      type: 'parametersTouched',
      keys: ['a', 'b'],
    }

    it('đóng khi còn tham số chưa được chạm và nêu đích danh tham số đó', () => {
      const result = evaluateInteractionGate(
        gate,
        traceWith({ parametersTouched: new Set(['a']) }),
      )

      expect(result.open).toBe(false)
      expect(result.progress).toEqual({ current: 1, required: 2 })
      expect(result.message).toContain('b')
    })

    it('mở khi đã chạm hết các tham số yêu cầu', () => {
      const result = evaluateInteractionGate(
        gate,
        traceWith({ parametersTouched: new Set(['a', 'b', 'c']) }),
      )
      expect(result.open).toBe(true)
    })
  })

  describe('parameterReachedRange', () => {
    const gate: InteractionGate = {
      type: 'parameterReachedRange',
      key: 'a',
      min: -5,
      max: -0.5,
    }

    it('đóng khi học sinh chưa hề đụng tới tham số', () => {
      expect(evaluateInteractionGate(gate, emptyGateTrace()).open).toBe(false)
    })

    it('đóng khi tham số chỉ chạy trong vùng nằm ngoài khoảng yêu cầu', () => {
      const result = evaluateInteractionGate(
        gate,
        traceWith({ parameterRanges: new Map([['a', { min: 1, max: 5 }]]) }),
      )
      expect(result.open).toBe(false)
      expect(result.message).toContain('a')
    })

    it('mở khi dải giá trị đã đi qua khoảng yêu cầu', () => {
      const result = evaluateInteractionGate(
        gate,
        traceWith({ parameterRanges: new Map([['a', { min: -3, max: 4 }]]) }),
      )
      expect(result.open).toBe(true)
    })

    it('mở khi dải giá trị nằm trọn trong khoảng yêu cầu', () => {
      const result = evaluateInteractionGate(
        gate,
        traceWith({ parameterRanges: new Map([['a', { min: -4, max: -1 }]]) }),
      )
      expect(result.open).toBe(true)
    })
  })

  it('gọi tham số bằng tên học sinh nhìn thấy, không dùng khoá trong mã', () => {
    const label = (key: string) => (key === 'unfold' ? 'Trải hình' : key)
    const touched = evaluateInteractionGate(
      { type: 'parametersTouched', keys: ['unfold'] },
      emptyGateTrace(),
      label,
    )
    const ranged = evaluateInteractionGate(
      { type: 'parameterReachedRange', key: 'unfold', min: 95, max: 100 },
      emptyGateTrace(),
      label,
    )
    expect(touched.message).toContain('Trải hình')
    expect(ranged.message).toContain('Trải hình')
  })
})
