import type { AnswerValue, ExperimentSpec, StepId } from '../../contracts/index.ts'
import { useProperty } from '../../core/react/useProperty.ts'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { ParameterPanel } from './ParameterPanel.tsx'
import { QuestionView } from './QuestionView.tsx'
import { SimulationStage } from './SimulationStage.tsx'
import { StepIndicator } from './StepIndicator.tsx'
import { useExperimentRunner } from './useExperimentRunner.ts'

type AnswerableStep = Extract<StepId, 'predict' | 'observe' | 'conclude'>

const ANSWERABLE: readonly AnswerableStep[] = ['predict', 'observe', 'conclude']

function isAnswerable(step: string): step is AnswerableStep {
  return (ANSWERABLE as readonly string[]).includes(step)
}

/**
 * Khung chạy một bài thí nghiệm theo quy trình 4 bước có cổng.
 *
 * Ở GĐ1 vùng mô phỏng còn để trống: các `EngineAdapter` thật (`graph2d`,
 * `geometry2d`, …) được gắn vào từ GĐ2 qua `runner.attachAdapter()`.
 */
export function ExperimentRunnerView({ spec }: { spec: ExperimentSpec }) {
  const runner = useExperimentRunner(spec)

  // Runner được dựng trong effect nên lần render đầu chưa có (xem
  // useExperimentRunner). Tách thành component con để các hook bên dưới luôn
  // được gọi với một runner hợp lệ, không vi phạm quy tắc hook.
  if (!runner) {
    return (
      <p role="status" className="px-4 py-10 text-center text-slate-500">
        Đang chuẩn bị bài thí nghiệm…
      </p>
    )
  }
  return <RunnerBody runner={runner} spec={spec} />
}

function RunnerBody({
  runner,
  spec,
}: {
  runner: ExperimentRunner
  spec: ExperimentSpec
}) {
  const step = useProperty(runner.step)
  const gate = useProperty(runner.gate)

  const canTouchSimulation = step !== 'predict' && step !== 'done'

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-3">
        <p className="text-sm text-slate-500">
          Lớp {spec.grade}
          {spec.curriculumRef ? ` · ${spec.curriculumRef}` : ''}
        </p>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {spec.title}
        </h1>
        <StepIndicator current={step} />
      </header>

      <SimulationStage runner={runner} />

      <ParameterPanel runner={runner} disabled={!canTouchSimulation} />

      <section
        aria-live="polite"
        className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
      >
        <StepPanel runner={runner} step={step} />
      </section>

      <footer className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => runner.advance()}
          disabled={!gate.open || step === 'done'}
          className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
        >
          {step === 'conclude' ? 'Nộp bài' : 'Tiếp theo'}
        </button>
        <button
          type="button"
          onClick={() => runner.reset()}
          className="rounded-lg border border-slate-300 px-4 py-2 dark:border-slate-600"
        >
          Đặt lại thí nghiệm
        </button>
        <p
          role="status"
          data-testid="gate-message"
          className={`text-sm ${gate.open ? 'text-emerald-600' : 'text-amber-600'}`}
        >
          {gate.message}
          {gate.progress &&
            ` (${gate.progress.current}/${gate.progress.required})`}
        </p>
      </footer>
    </article>
  )
}

function StepPanel({
  runner,
  step,
}: {
  runner: ExperimentRunner
  step: string
}) {
  if (step === 'done') {
    return (
      <div className="flex flex-col gap-2">
        <h2 className="font-semibold">Hoàn thành!</h2>
        {runner.spec.steps.conclude.explanation && (
          <p className="text-slate-600 dark:text-slate-300">
            {runner.spec.steps.conclude.explanation}
          </p>
        )}
      </div>
    )
  }

  if (step === 'experiment') {
    return (
      <p className="text-slate-700 dark:text-slate-200">
        {runner.spec.steps.experiment.prompt}
      </p>
    )
  }

  if (step === 'predict') {
    // Ở bước Dự đoán, mô phỏng vẫn hiện nhưng mọi điều khiển đều bị khoá: học
    // sinh nhìn thấy đề bài chứ chưa được thử để "đoán" sau khi đã biết đáp án.
    return <AnswerableStepPanel runner={runner} step="predict" />
  }

  if (!isAnswerable(step)) return null

  return <AnswerableStepPanel runner={runner} step={step} />
}

function AnswerableStepPanel({
  runner,
  step,
}: {
  runner: ExperimentRunner
  step: AnswerableStep
}) {
  const answer = useProperty(runner.answerOf(step))
  const { prompt, question } = runner.spec.steps[step]

  return (
    <div className="flex flex-col gap-4">
      <p className="text-slate-700 dark:text-slate-200">{prompt}</p>
      {question && (
        <QuestionView
          question={question}
          value={answer}
          disabled={false}
          onAnswer={(value: AnswerValue) => runner.answer(step, value)}
        />
      )}
    </div>
  )
}
