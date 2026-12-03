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
    <ol className="flex flex-wrap items-center gap-2" aria-label="Tiến trình 4 bước">
      {STEP_IDS.map((stepId, index) => {
        const done = index < currentIndex
        const active = index === currentIndex
        return (
          <li
            key={stepId}
            aria-current={active ? 'step' : undefined}
            className={[
              'flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium transition-colors',
              active
                ? `${STEP_COLORS[stepId]} text-white`
                : done
                  ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500',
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
