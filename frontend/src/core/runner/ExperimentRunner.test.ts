import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AnswerPayloadSchema,
  ExperimentSpecSchema,
  LINEAR_FUNCTION_SPEC,
  type ExperimentSpec,
} from '../../contracts/index.ts'
import { NullEngineAdapter } from '../engine/EngineAdapter.ts'
import { ExperimentRunner } from './ExperimentRunner.ts'

function makeRunner(spec: ExperimentSpec = LINEAR_FUNCTION_SPEC) {
  return new ExperimentRunner(ExperimentSpecSchema.parse(spec))
}

/** Đưa runner tới bước Thử nghiệm bằng cách trả lời dự đoán rồi mở cổng. */
function advanceToExperiment(runner: ExperimentRunner): void {
  runner.answer('predict', { type: 'choice', optionId: 'down' })
  runner.advance()
}

/** Kéo hệ số a sang vùng âm để mở cổng `parameterReachedRange` của bài mẫu. */
function openExperimentGate(runner: ExperimentRunner): void {
  runner.setParameter('a', 1)
  runner.setParameter('a', -2)
}

describe('ExperimentRunner', () => {
  let runner: ExperimentRunner

  beforeEach(() => {
    runner = makeRunner()
  })

  it('bắt đầu ở bước Dự đoán với cổng đóng', () => {
    expect(runner.step.value).toBe('predict')
    expect(runner.gate.value.open).toBe(false)
  })

  it('khởi tạo mỗi tham số thành một Property mang giá trị mặc định', () => {
    expect(runner.parameter('a').value).toBe(1)
    expect(runner.parameter('b').value).toBe(0)
  })

  it('báo lỗi khi hỏi một tham số không có trong đề', () => {
    expect(() => runner.parameter('khongCo')).toThrow(/khongCo/)
  })

  describe('bước Dự đoán', () => {
    it('không cho chạm vào mô phỏng trước khi chốt dự đoán', () => {
      expect(() => runner.setParameter('a', 3)).toThrow(/dự đoán/i)
    })

    it('mở cổng ngay khi học sinh chốt phương án, không tiết lộ đúng/sai', () => {
      runner.answer('predict', { type: 'choice', optionId: 'up' })

      expect(runner.gate.value.open).toBe(true)
      // Phương án 'up' là sai, nhưng cổng vẫn mở để học sinh tự kiểm chứng.
      expect(JSON.stringify(runner.gate.value)).not.toMatch(/sai|đúng/i)
    })

    it('cho phép đổi ý khi vẫn đang ở bước Dự đoán', () => {
      runner.answer('predict', { type: 'choice', optionId: 'up' })
      runner.answer('predict', { type: 'choice', optionId: 'down' })

      expect(runner.answerOf('predict').value).toEqual({
        type: 'choice',
        optionId: 'down',
      })
    })

    it('khoá cứng dự đoán gốc sau khi đã sang bước sau', () => {
      advanceToExperiment(runner)

      expect(() =>
        runner.answer('predict', { type: 'choice', optionId: 'up' }),
      ).toThrow(/predict/)
      expect(runner.answerOf('predict').value).toEqual({
        type: 'choice',
        optionId: 'down',
      })
    })
  })

  describe('bước Thử nghiệm', () => {
    beforeEach(() => {
      advanceToExperiment(runner)
    })

    it('chuyển đúng sang bước experiment và đóng cổng lại', () => {
      expect(runner.step.value).toBe('experiment')
      expect(runner.gate.value.open).toBe(false)
    })

    it('đẩy giá trị mới xuống adapter của engine', () => {
      const adapter = new NullEngineAdapter()
      const update = vi.spyOn(adapter, 'update')
      const withAdapter = makeRunner()
      withAdapter.attachAdapter(adapter)
      advanceToExperiment(withAdapter)

      withAdapter.setParameter('a', -3)

      expect(update).toHaveBeenCalledWith({ a: -3 })
      expect(adapter.getState()).toMatchObject({ a: -3 })
    })

    it('không đếm thao tác khi giá trị không đổi', () => {
      runner.setParameter('a', 1)

      expect(runner.interactionCount.value).toBe(0)
    })

    it('mở cổng khi học sinh kéo hệ số a sang vùng âm theo yêu cầu đề bài', () => {
      expect(runner.gate.value.message).toContain('a')

      openExperimentGate(runner)

      expect(runner.interactionCount.value).toBe(1)
      expect(runner.gate.value.open).toBe(true)
    })

    it('từ chối sang bước tiếp theo khi cổng còn đóng', () => {
      expect(runner.advance()).toBe(false)
      expect(runner.step.value).toBe('experiment')
    })
  })

  describe('bước Quan sát và Kết luận', () => {
    beforeEach(() => {
      advanceToExperiment(runner)
      openExperimentGate(runner)
      runner.advance()
    })

    it('chấm đáp án số theo cách viết của học sinh Việt Nam', () => {
      expect(runner.step.value).toBe('observe')

      runner.answer('observe', { type: 'numeric', raw: '2,5' })

      expect(runner.gate.value.open).toBe(true)
    })

    it('đi hết bốn bước thì chuyển sang trạng thái hoàn thành', () => {
      runner.answer('observe', { type: 'numeric', raw: '2,5' })
      runner.advance()
      expect(runner.step.value).toBe('conclude')

      runner.answer('conclude', {
        type: 'text',
        text: 'a là hệ số góc, quyết định chiều nghiêng của đường thẳng.',
      })
      runner.advance()

      expect(runner.step.value).toBe('done')
      expect(runner.isComplete.value).toBe(true)
    })

    it('bỏ qua được câu hỏi quan sát nếu đề không đặt câu hỏi', () => {
      const specKhongHoi = structuredClone(LINEAR_FUNCTION_SPEC)
      delete (specKhongHoi.steps.observe as { question?: unknown }).question
      const r = makeRunner(specKhongHoi)
      advanceToExperiment(r)
      openExperimentGate(r)
      r.advance()

      expect(r.step.value).toBe('observe')
      expect(r.gate.value.open).toBe(true)
    })
  })

  describe('buildAnswerPayload', () => {
    it('báo lỗi khi bài làm chưa hoàn tất', () => {
      expect(() => runner.buildAnswerPayload()).toThrow(/chưa hoàn tất/i)
    })

    it('dựng payload hợp lệ theo đúng hợp đồng AnswerPayload', () => {
      advanceToExperiment(runner)
      openExperimentGate(runner)
      runner.setParameter('b', 2.5)
      runner.advance()
      runner.answer('observe', { type: 'numeric', raw: '2,5' })
      runner.advance()
      runner.answer('conclude', { type: 'text', text: 'a là hệ số góc.' })
      runner.advance()

      const payload = runner.buildAnswerPayload()

      expect(AnswerPayloadSchema.safeParse(payload).success).toBe(true)
      expect(payload.predict.value).toEqual({ type: 'choice', optionId: 'down' })
      expect(payload.experiment.interactionCount).toBe(2)
      expect(payload.experiment.parametersTouched).toEqual(['a', 'b'])
      expect(payload.experiment.parameterRanges.a).toEqual({ min: -2, max: 1 })
      expect(payload.experiment.finalParameters).toEqual({ a: -2, b: 2.5 })
    })
  })

  describe('reset', () => {
    it('đưa toàn bộ thí nghiệm về trạng thái ban đầu', () => {
      const adapter = new NullEngineAdapter()
      const adapterReset = vi.spyOn(adapter, 'reset')
      runner.attachAdapter(adapter)
      advanceToExperiment(runner)
      openExperimentGate(runner)

      runner.reset()

      expect(runner.step.value).toBe('predict')
      expect(runner.answerOf('predict').value).toBeNull()
      expect(runner.parameter('a').value).toBe(1)
      expect(runner.interactionCount.value).toBe(0)
      expect(adapterReset).toHaveBeenCalledOnce()
    })
  })

  it('dispose() huỷ adapter và gỡ hết listener để không rò rỉ bộ nhớ', () => {
    const adapter = new NullEngineAdapter()
    const destroy = vi.spyOn(adapter, 'destroy')
    runner.attachAdapter(adapter)

    runner.dispose()

    expect(destroy).toHaveBeenCalledOnce()
    expect(runner.step.listenerCount).toBe(0)
  })
})

describe('applyRemoteParameters (chế độ trình chiếu)', () => {
  it('áp được giá trị của giáo viên ngay ở bước Dự đoán', () => {
    const runner = makeRunner()
    expect(runner.step.value).toBe('predict')

    // setParameter bị cấm ở bước này, nhưng học sinh đang *xem* chứ không tự làm.
    expect(() => runner.setParameter('a', 3)).toThrow()
    runner.applyRemoteParameters({ a: 3, b: -1 })

    expect(runner.parameter('a').value).toBe(3)
    expect(runner.parameter('b').value).toBe(-1)
  })

  it('không tính thành thao tác khám phá của học sinh', () => {
    const runner = makeRunner()

    runner.applyRemoteParameters({ a: 3 })
    runner.applyRemoteParameters({ a: -4 })

    // Nếu tính vào đây, cổng "đã khám phá đủ chưa" sẽ tự mở trong lúc em
    // mới chỉ ngồi xem.
    expect(runner.interactionCount.value).toBe(0)
    expect(runner.traceSnapshot().parametersTouched.size).toBe(0)
  })

  it('bỏ qua tham số đề không khai báo thay vì ném lỗi', () => {
    const runner = makeRunner()

    // Giáo viên có thể đang chiếu một phiên bản đề khác; gói lạ không được
    // làm sập màn hình của cả lớp.
    expect(() => runner.applyRemoteParameters({ khongCo: 9, a: 2 })).not.toThrow()
    expect(runner.parameter('a').value).toBe(2)
  })
})
