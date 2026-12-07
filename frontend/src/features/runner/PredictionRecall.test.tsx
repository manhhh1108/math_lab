import { render, screen } from '@testing-library/react'
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import {
  ExperimentSpecSchema,
  LINEAR_FUNCTION_SPEC,
  type ExperimentSpec,
} from '../../contracts/index.ts'
import { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { PredictionRecall } from './PredictionRecall.tsx'

function runnerAt(spec: ExperimentSpec = LINEAR_FUNCTION_SPEC) {
  const runner = new ExperimentRunner(ExperimentSpecSchema.parse(spec))
  runner.answer('predict', { type: 'choice', optionId: 'down' })
  runner.explainPrediction('Vì a âm thì dốc xuống')
  runner.advance()
  return runner
}

describe('PredictionRecall', () => {
  it('nhắc lại phương án em đã chọn và lý do, không nói đúng hay sai', () => {
    const runner = runnerAt()
    render(<PredictionRecall runner={runner} />)

    const recall = screen.getByRole('note', { name: 'Lúc đầu em đoán' })
    expect(recall).toHaveTextContent('Đổi thành đi xuống từ trái sang phải')
    expect(recall).toHaveTextContent('Vì a âm thì dốc xuống')
    expect(recall).not.toHaveTextContent(/đúng|sai/i)
  })

  it('ghi kèm đơn vị khi dự đoán là một số', () => {
    const spec = structuredClone(LINEAR_FUNCTION_SPEC)
    spec.steps.predict.question = {
      id: 'doanSo',
      type: 'numeric',
      prompt: 'Em đoán diện tích',
      unit: 'cm²',
    }
    const runner = new ExperimentRunner(ExperimentSpecSchema.parse(spec))
    runner.answer('predict', { type: 'numeric', raw: '12' })
    render(<PredictionRecall runner={runner} />)

    expect(screen.getByRole('note', { name: 'Lúc đầu em đoán' })).toHaveTextContent('12 cm²')
  })

  it('chưa chốt dự đoán thì không hiện gì', () => {
    const runner = new ExperimentRunner(ExperimentSpecSchema.parse(LINEAR_FUNCTION_SPEC))
    render(<PredictionRecall runner={runner} />)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    act(() => runner.answer('predict', { type: 'choice', optionId: 'down' }))
    expect(screen.getByRole('note')).toBeInTheDocument()
  })
})
