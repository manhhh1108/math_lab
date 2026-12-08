import { useState } from 'react'
import type { AnswerValue, ExperimentSpec, StepId } from '../../contracts/index.ts'
import { useProperty } from '../../core/react/useProperty.ts'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { buttonClass, inputClass, panelClass, primaryButtonClass } from '../ui.ts'
import { SubmissionPanel } from '../classroom/SubmissionPanel.tsx'
import { ParameterPanel } from './ParameterPanel.tsx'
import { PredictionRecall } from './PredictionRecall.tsx'
import { QuestionView } from './QuestionView.tsx'
import { ConstructionPlayback } from './ConstructionPlayback.tsx'
import { SimulationStage } from './SimulationStage.tsx'
import { StepIndicator } from './StepIndicator.tsx'
import { TrialLog } from './TrialLog.tsx'
import {
  usePresentationHost,
  usePresentationViewer,
} from '../presentation/usePresentation.ts'
import { useDraft } from './useDraft.ts'
import { useExperimentRunner } from './useExperimentRunner.ts'

type AnswerableStep = Extract<StepId, 'predict' | 'observe' | 'conclude'>

const ANSWERABLE: readonly AnswerableStep[] = ['predict', 'observe', 'conclude']

function isAnswerable(step: string): step is AnswerableStep {
  return (ANSWERABLE as readonly string[]).includes(step)
}

/**
 * Khung chạy một bài thí nghiệm theo quy trình 4 bước có cổng.
 */
/** Vai trò trong một phiên trình chiếu. */
export interface PresentationLink {
  code: string
  /** `host`: máy giáo viên phát; `viewer`: máy học sinh nhận. */
  role: 'host' | 'viewer'
}

export function ExperimentRunnerView({
  spec,
  assignmentId,
  draftKey,
  presentation,
}: {
  spec: ExperimentSpec
  /** Bài được giao: làm xong thì nộp lên máy chủ để chấm. */
  assignmentId?: string
  /** Ô lưu bài đang làm dở (xem `draftStore`); trống thì không tự lưu. */
  draftKey?: string
  /** Đang tham gia một phiên trình chiếu đồng bộ (ADR-0004 §2.4). */
  presentation?: PresentationLink
}) {
  const runner = useExperimentRunner(spec)

  // Runner được dựng trong effect nên lần render đầu chưa có (xem
  // useExperimentRunner). Tách thành component con để các hook bên dưới luôn
  // được gọi với một runner hợp lệ, không vi phạm quy tắc hook.
  if (!runner) {
    return (
      <p role="status" className="px-4 py-10 text-center text-muted">
        Đang chuẩn bị bài thí nghiệm…
      </p>
    )
  }
  return (
    <RunnerBody
      runner={runner}
      spec={spec}
      assignmentId={assignmentId}
      draftKey={draftKey}
      presentation={presentation}
    />
  )
}

function RunnerBody({
  runner,
  spec,
  assignmentId,
  draftKey,
  presentation,
}: {
  runner: ExperimentRunner
  spec: ExperimentSpec
  assignmentId?: string
  draftKey?: string
  presentation?: PresentationLink
}) {
  const step = useProperty(runner.step)
  const gate = useProperty(runner.gate)

  // Luôn gọi cả hai hook để số lượng hook không đổi giữa các lần render; mỗi
  // hook tự ngủ khi mã phiên là null.
  const hostState = usePresentationHost(
    runner,
    presentation?.role === 'host' ? presentation.code : null,
  )
  const viewerState = usePresentationViewer(
    runner,
    presentation?.role === 'viewer' ? presentation.code : null,
  )
  const linkState = hostState ?? viewerState

  const canTouchSimulation = step !== 'predict' && step !== 'done'
  const [resetNotice, setResetNotice] = useState(false)
  const draft = useDraft(runner, assignmentId ? draftKey : undefined)

  return (
    <article className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6">
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold">{spec.title}</h1>
          <p className="mt-1 text-muted">{spec.curriculumRef ?? `Toán lớp ${spec.grade}`}</p>
        </div>
        <StepIndicator current={step} />
        {draft.restored && step !== 'done' && (
          <p role="status" className="text-sm text-muted">
            Đã mở lại bài em đang làm dở.
          </p>
        )}
      </header>

      {/* Màn hình rộng: hình bên trái, câu hỏi bên phải, không phải cuộn qua lại. */}
      <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr] lg:grid-rows-[auto_1fr]">
        {linkState && (
        <p
          role="status"
          className={`text-sm ${linkState === 'live' ? 'text-[#0a7a3d]' : 'text-[#9a4a00]'}`}
        >
          {presentation?.role === 'host'
            ? linkState === 'live'
              ? 'Đang phát cho cả lớp.'
              : linkState === 'error'
                ? 'Mất kết nối tới máy chủ trình chiếu.'
                : 'Đang kết nối để phát…'
            : linkState === 'live'
              ? 'Đang theo màn hình của giáo viên.'
              : linkState === 'error'
                ? 'Mất kết nối tới phiên trình chiếu.'
                : 'Đang kết nối…'}
        </p>
      )}

        <div className="flex min-w-0 flex-col gap-3">
          <SimulationStage runner={runner} />
          <ConstructionPlayback runner={runner} />
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:row-span-2">
          <section
            aria-live="polite"
            className={`${panelClass} relative pl-10 before:absolute before:inset-y-0 before:left-5 before:w-0.5 before:bg-margin/70`}
          >
            <StepPanel runner={runner} step={step} submitted={Boolean(assignmentId)} />
            {step === 'done' && assignmentId && (
              <SubmissionPanel
                runner={runner}
                assignmentId={assignmentId}
                onSubmitted={draft.discard}
              />
            )}
          </section>

          <ParameterPanel runner={runner} disabled={!canTouchSimulation} />

          <footer className="flex flex-wrap items-center gap-3">
            {step !== 'done' && (
              <button
                type="button"
                onClick={() => runner.advance()}
                disabled={!gate.open}
                className={primaryButtonClass}
              >
                {step !== 'conclude' ? 'Tiếp theo' : assignmentId ? 'Nộp bài' : 'Hoàn thành'}
              </button>
            )}
            {!(step === 'done' && assignmentId) && (
              <button
                type="button"
                onClick={() => {
                  runner.reset({ keepPrediction: Boolean(assignmentId) })
                  if (assignmentId && step !== 'predict') setResetNotice(true)
                }}
                className={buttonClass}
              >
                Đặt lại thí nghiệm
              </button>
            )}
            {resetNotice && step === 'experiment' && (
              <p className="w-full text-sm text-muted">
                Thí nghiệm đã về ban đầu. Dự đoán đã chốt được giữ nguyên.
              </p>
            )}
            <p
              role="status"
              data-testid="gate-message"
              className={`w-full text-sm ${gate.open ? 'text-ok' : 'text-warn'}`}
            >
              {gate.message}
              {gate.progress && ` (${gate.progress.current}/${gate.progress.required})`}
            </p>
          </footer>
        </div>

        <div className="min-w-0">
          <TrialLog runner={runner} />
        </div>
      </div>
    </article>
  )
}

function StepPanel({
  runner,
  step,
  submitted,
}: {
  runner: ExperimentRunner
  step: string
  /** Bài được giao: điểm hiện ngay bên dưới, nên tiêu đề không được "chúc mừng" trước. */
  submitted: boolean
}) {
  if (step === 'done') {
    return (
      <div className="flex flex-col gap-2">
        {submitted ? (
          <h2 className="text-2xl font-bold">Em đã nộp bài</h2>
        ) : (
          <h2 className="text-2xl font-bold text-ok">Hoàn thành!</h2>
        )}
        {runner.spec.steps.conclude.explanation && (
          <p className="leading-relaxed">
            {runner.spec.steps.conclude.explanation}
          </p>
        )}
      </div>
    )
  }

  if (step === 'experiment') {
    return (
      <p className="leading-relaxed">
        {runner.spec.steps.experiment.prompt}
      </p>
    )
  }

  if (step === 'predict') {
    // Ở bước Dự đoán, mô phỏng vẫn hiện nhưng mọi điều khiển đều bị khoá: học
    // sinh nhìn thấy đề bài chứ chưa được thử để "đoán" sau khi đã biết đáp án.
    return (
      <>
        <AnswerableStepPanel runner={runner} step="predict" />
        <PredictionReason runner={runner} />
      </>
    )
  }

  if (!isAnswerable(step)) return null

  return <AnswerableStepPanel runner={runner} step={step} />
}

function PredictionReason({ runner }: { runner: ExperimentRunner }) {
  const reason = useProperty(runner.predictionReason)
  return (
    <label className="mt-4 flex flex-col gap-1 text-sm">
      Vì sao em nghĩ vậy? (không bắt buộc)
      <textarea
        rows={2}
        maxLength={500}
        value={reason}
        onChange={(event) => runner.explainPrediction(event.target.value)}
        className={inputClass}
      />
    </label>
  )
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
      {step !== 'predict' && <PredictionRecall runner={runner} />}
      <p className="leading-relaxed">{prompt}</p>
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
