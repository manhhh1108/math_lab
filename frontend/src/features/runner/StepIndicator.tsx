import { STEP_IDS, type StepId } from '../../contracts/index.ts'
import type { RunnerStep } from '../../core/runner/ExperimentRunner.ts'

const STEP_LABELS: Record<StepId, string> = {
  predict: 'Dự đoán',
  experiment: 'Thử nghiệm',
  observe: 'Quan sát',
  conclude: 'Kết luận',
}

const STEP_COLORS: Record<StepId, string> = {
  predict: 'bg-step-predict',
  experiment: 'bg-step-experiment',
  observe: 'bg-step-observe',
  conclude: 'bg-step-conclude',
}

/** Dải 4 bước có cổng, hiển thị bước đang mở và các bước đã qua. */
export function StepIndicator({ current }: { current: RunnerStep }) {
  const currentIndex =
    current === 'done' ? STEP_IDS.length : STEP_IDS.indexOf(current)

  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Tiến trình 4 bước">
      {STEP_IDS.map((stepId, index) => {
        const done = index < currentIndex
        const active = index === currentIndex
        return (
          <li
            key={stepId}
            aria-current={active ? 'step' : undefined}
            className={[
              'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
              active
                ? `${STEP_COLORS[stepId]} text-white`
                : done
                  ? 'border border-ok bg-sheet text-ok'
                  : 'border border-rule bg-sheet text-muted',
            ].join(' ')}
          >
            <span aria-hidden="true">{done ? '✓' : index + 1}</span>
            {STEP_LABELS[stepId]}
          </li>
        )
      })}
    </ol>
  )
}
