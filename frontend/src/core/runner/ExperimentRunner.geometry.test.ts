import { beforeEach, describe, expect, it } from 'vitest'
import { ExperimentSpecSchema, LINEAR_FUNCTION_SPEC } from '../../contracts/index.ts'
import { NullEngineAdapter, type AdapterAccess } from '../engine/EngineAdapter.ts'
import { ExperimentRunner } from './ExperimentRunner.ts'

/** Adapter tối thiểu có thao tác trực tiếp trên hình, như kéo điểm. */
class DraggableAdapter extends NullEngineAdapter {
  access: AdapterAccess | undefined
  drag: () => void = () => {}

  setAccess(access: AdapterAccess): void {
    this.access = access
  }

  onInteraction(listener: () => void): void {
    this.drag = listener
  }
}

describe('ExperimentRunner với thao tác trực tiếp trên hình', () => {
  let runner: ExperimentRunner
  let adapter: DraggableAdapter

  beforeEach(() => {
    const spec = structuredClone(LINEAR_FUNCTION_SPEC)
    spec.steps.experiment.gate = { type: 'minInteractions', count: 2 }
    delete spec.steps.observe.question
    runner = new ExperimentRunner(ExperimentSpecSchema.parse(spec))
    adapter = new DraggableAdapter()
    runner.attachAdapter(adapter)
  })

  function finishPrediction() {
    runner.answer('predict', { type: 'choice', optionId: 'down' })
    runner.advance()
  }

  it('khoá hình và giấu số đo khi học sinh chưa dự đoán', () => {
    expect(adapter.access).toEqual({ canInteract: false, showResults: false })
  })

  it('mở hình và số đo ngay khi sang bước Thử nghiệm', () => {
    finishPrediction()
    expect(adapter.access).toEqual({ canInteract: true, showResults: true })
  })

  it('kéo điểm đủ số lần thì cổng Thử nghiệm mở', () => {
    finishPrediction()
    adapter.drag()
    expect(runner.gate.value.open).toBe(false)
    adapter.drag()
    expect(runner.gate.value.open).toBe(true)
  })

  it('không tính thao tác lọt qua khi đang ở bước Dự đoán', () => {
    adapter.drag()
    expect(runner.interactionCount.value).toBe(0)
  })

  it('khoá hình nhưng vẫn hiện số đo sau khi nộp bài', () => {
    finishPrediction()
    adapter.drag()
    adapter.drag()
    runner.advance()
    runner.advance()
    runner.answer('conclude', { type: 'text', text: 'xong' })
    runner.advance()
    expect(adapter.access).toEqual({ canInteract: false, showResults: true })
  })

  it('"Đặt lại thí nghiệm" khoá hình trở lại', () => {
    finishPrediction()
    runner.reset()
    expect(adapter.access).toEqual({ canInteract: false, showResults: false })
  })
})
