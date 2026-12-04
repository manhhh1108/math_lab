import { describe, expect, it } from 'vitest'
import { AnswerPayloadSchema, CUBE_SCALING_SPEC, ExperimentSpecSchema } from '../../contracts/index.ts'
import { NullEngineAdapter } from '../engine/EngineAdapter.ts'
import { ExperimentRunner } from './ExperimentRunner.ts'

class MeasuringAdapter extends NullEngineAdapter {
  measure() {
    return [{ label: 'Thể tích', value: String(Number(this.getState().edge) ** 3) }]
  }
}

function start() {
  const runner = new ExperimentRunner(ExperimentSpecSchema.parse(CUBE_SCALING_SPEC))
  runner.attachAdapter(new MeasuringAdapter())
  return runner
}

function reachExperiment(runner: ExperimentRunner) {
  runner.answer('predict', { type: 'choice', optionId: 'x2' })
  runner.advance()
}

describe('nhật ký thử nghiệm', () => {
  it('ghi giá trị đã chọn, số đo và nhận xét của từng lần thử', () => {
    const runner = start()
    reachExperiment(runner)
    runner.recordTrial()
    runner.setParameter('edge', 4)
    runner.recordTrial('Lớn hơn nhiều')

    expect(runner.trials.value).toEqual([
      {
        inputs: [{ label: 'Cạnh hình lập phương', value: '2 cm' }],
        results: [{ label: 'Thể tích', value: '8' }],
      },
      {
        inputs: [{ label: 'Cạnh hình lập phương', value: '4 cm' }],
        results: [{ label: 'Thể tích', value: '64' }],
        note: 'Lớn hơn nhiều',
      },
    ])
  })

  it('không ghi được khi chưa dự đoán, và "Đặt lại" xoá nhật ký', () => {
    const runner = start()
    runner.recordTrial()
    expect(runner.trials.value).toEqual([])

    reachExperiment(runner)
    runner.recordTrial()
    runner.reset()
    expect(runner.trials.value).toEqual([])
  })

  it('nộp kèm nhật ký và lý do dự đoán', () => {
    const runner = start()
    runner.explainPrediction('  Vì cạnh gấp đôi  ')
    reachExperiment(runner)
    runner.explainPrediction('Sửa sau khi đã thử')
    runner.setParameter('edge', 4)
    runner.setParameter('unfold', 100)
    runner.recordTrial()
    runner.advance()
    runner.answer('observe', { type: 'numeric', raw: '4' })
    runner.advance()
    runner.answer('conclude', { type: 'numeric', raw: '27' })
    runner.advance()

    const payload = AnswerPayloadSchema.parse(runner.buildAnswerPayload())
    expect(payload.predict.reason).toBe('Vì cạnh gấp đôi')
    expect(payload.experiment.trials).toHaveLength(1)
  })
})
