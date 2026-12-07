import type {
  AnswerPayload,
  AnswerValue,
  ExperimentSpec,
  Parameter,
  ParameterValue,
  ParameterValues,
  Question,
  StepId,
  Trial,
} from '../../contracts/index.ts'
import { MAX_TRIALS, STEP_IDS, UNFOLD_PARAMETER } from '../../contracts/index.ts'
import { formatNumber } from '../format.ts'
import { parseNumericAnswer } from '../grading/numeric.ts'
import { RunnerSnapshotSchema, type RunnerSnapshot } from './snapshot.ts'
import {
  NullEngineAdapter,
  type EngineAdapter,
} from '../engine/EngineAdapter.ts'
import { batch } from '../state/batch.ts'
import { DerivedProperty } from '../state/DerivedProperty.ts'
import { Property, type ReadOnlyProperty, type Unsubscribe } from '../state/Property.ts'
import {
  evaluateInteractionGate,
  type GateResult,
  type GateTrace,
  type ObservedRange,
} from './gate.ts'

/** Bốn bước của đề, cộng trạng thái đã hoàn thành. */
export type RunnerStep = StepId | 'done'

/** Các bước có thể nhận câu trả lời của học sinh. */
type AnswerableStep = Extract<StepId, 'predict' | 'observe' | 'conclude'>

const ANSWERABLE_STEPS: readonly AnswerableStep[] = [
  'predict',
  'observe',
  'conclude',
]

/**
 * Máy trạng thái 4 bước có "cổng" – khung sư phạm trung tâm của MathLab VN
 * (ADR-0002 §2.4).
 *
 * ```text
 * [DỰ ĐOÁN] ──(cổng)──▶ [THỬ NGHIỆM] ──(cổng)──▶ [QUAN SÁT] ──(cổng)──▶ [KẾT LUẬN]
 * ```
 *
 * Hai nguyên tắc không được phá vỡ:
 * 1. **Chưa dự đoán thì chưa được chạm vào mô phỏng** – nếu không, học sinh sẽ
 *    nhìn đáp án rồi mới "dự đoán", mất sạch giá trị sư phạm của quy trình.
 * 2. **Dự đoán gốc bị khoá cứng sau khi rời bước 1** – đó là dữ liệu để module
 *    `analytics` thống kê sai lầm phổ biến của cả lớp.
 *
 * Toàn bộ trạng thái nằm trong `Property`, nên giao diện React chỉ cần
 * `useProperty(runner.gate)` là tự cập nhật, còn lớp vẽ đăng ký thẳng vào
 * `runner.parameter(key)` để chạy ở 60fps.
 */
export class ExperimentRunner {
  readonly spec: ExperimentSpec
  readonly step: Property<RunnerStep>
  readonly interactionCount: Property<number>
  /** Các lần thử học sinh đã ghi lại để so sánh. */
  readonly trials = new Property<readonly Trial[]>([], { name: 'trials' })
  /** "Vì sao em nghĩ vậy?" ở bước Dự đoán; không bắt buộc. */
  readonly predictionReason = new Property('', { name: 'predictionReason' })

  /** Kết quả chấm cổng của **bước hiện tại**. */
  readonly gate: ReadOnlyProperty<GateResult>
  readonly isComplete: ReadOnlyProperty<boolean>

  private readonly parameters = new Map<string, Property<ParameterValue>>()
  private readonly parameterSpecs = new Map<string, Parameter>()
  private readonly answers = new Map<
    AnswerableStep,
    Property<AnswerValue | null>
  >()

  /** Tăng mỗi khi dấu vết thao tác đổi, để `gate` biết đường tính lại. */
  private readonly traceRevision = new Property(0, { name: 'traceRevision' })

  private readonly parametersTouched = new Set<string>()
  private readonly parameterRanges = new Map<string, ObservedRange>()
  private startedAt = Date.now()

  private adapter: EngineAdapter = new NullEngineAdapter()
  private readonly derived: DerivedProperty<never[], unknown>[] = []

  constructor(spec: ExperimentSpec) {
    this.spec = spec
    this.step = new Property<RunnerStep>('predict', { name: 'step' })
    this.interactionCount = new Property(0, { name: 'interactionCount' })

    for (const parameter of spec.parameters) {
      this.parameterSpecs.set(parameter.key, parameter)
      this.parameters.set(
        parameter.key,
        new Property<ParameterValue>(parameter.defaultValue, {
          name: `param:${parameter.key}`,
        }),
      )
      if (parameter.kind === 'number') {
        // Giá trị mặc định cũng là một giá trị học sinh đã nhìn thấy, nên tính
        // luôn vào dải quan sát được của tham số.
        this.parameterRanges.set(parameter.key, {
          min: parameter.defaultValue,
          max: parameter.defaultValue,
        })
      }
    }

    for (const stepId of ANSWERABLE_STEPS) {
      this.answers.set(
        stepId,
        new Property<AnswerValue | null>(null, { name: `answer:${stepId}` }),
      )
    }

    const gate = new DerivedProperty(
      [
        this.step,
        this.answerOf('predict'),
        this.answerOf('observe'),
        this.answerOf('conclude'),
        this.traceRevision,
      ],
      (step, predict, observe, conclude) =>
        this.evaluateGate(step, {
          predict: blankToNull(predict),
          observe: blankToNull(observe),
          conclude: blankToNull(conclude),
        }),
      { name: 'gate' },
    )
    const isComplete = new DerivedProperty(
      [this.step],
      (step) => step === 'done',
      { name: 'isComplete' },
    )

    this.step.subscribe(() => this.syncAccess())

    this.gate = gate
    this.isComplete = isComplete
    this.derived.push(
      gate as unknown as DerivedProperty<never[], unknown>,
      isComplete as unknown as DerivedProperty<never[], unknown>,
    )
  }

  /* --------------------------------------------------------------- Truy cập */

  /** `Property` của một tham số – lớp vẽ đăng ký thẳng vào đây. */
  parameter(key: string): Property<ParameterValue> {
    const property = this.parameters.get(key)
    if (!property) {
      throw new Error(
        `[ExperimentRunner] Đề bài không khai báo tham số "${key}".`,
      )
    }
    return property
  }

  /** Câu trả lời đã ghi nhận ở một bước (null nếu chưa trả lời). */
  answerOf(stepId: AnswerableStep): Property<AnswerValue | null> {
    const property = this.answers.get(stepId)
    if (!property) {
      throw new Error(`[ExperimentRunner] Bước "${stepId}" không nhận câu trả lời.`)
    }
    return property
  }

  /** Giá trị hiện tại của mọi tham số – dùng để nộp bài và dựng lại màn hình. */
  parameterValues(): ParameterValues {
    const values: ParameterValues = {}
    for (const [key, property] of this.parameters) {
      values[key] = property.value
    }
    return values
  }

  traceSnapshot(): GateTrace {
    return {
      interactionCount: this.interactionCount.value,
      parametersTouched: new Set(this.parametersTouched),
      parameterRanges: new Map(this.parameterRanges),
    }
  }

  /* ----------------------------------------------------------- Điều khiển */

  /** Gắn bộ mô phỏng thật (thay cho `NullEngineAdapter`) và đồng bộ tham số. */
  attachAdapter(adapter: EngineAdapter): void {
    this.adapter = adapter
    adapter.update(this.parameterValues())
    adapter.onInteraction?.(() => this.recordDirectInteraction())
    this.syncAccess()
  }

  /** Phát lại cách dựng hình: chỉ hiện `count` bước đầu, `null` là hiện cả hình. */
  showConstructionSteps(count: number | null): void {
    this.adapter.showSteps?.(count)
  }

  /**
   * Học sinh đổi một tham số. Ghi nhận dấu vết thao tác và đẩy xuống engine.
   *
   * Mọi thay đổi được gói trong `batch()` để cổng chỉ tính lại một lần, kể cả
   * khi lớp vẽ gọi liên tiếp ở tần suất 60fps.
   */
  setParameter(key: string, value: ParameterValue): void {
    if (this.step.value === 'predict') {
      throw new Error(
        '[ExperimentRunner] Hãy chốt dự đoán trước khi thử nghiệm với mô phỏng.',
      )
    }
    if (this.step.value === 'done') {
      throw new Error('[ExperimentRunner] Bài đã nộp, không đổi tham số được nữa.')
    }

    const property = this.parameter(key)
    if (Object.is(property.value, value)) return

    batch(() => {
      property.value = value
      this.recordInteraction(key, value)
      this.adapter.update({ [key]: value })
    })
  }

  /**
   * Áp bộ tham số do giáo viên đẩy xuống trong chế độ trình chiếu.
   *
   * Cố ý đi vòng qua hai luật của {@link setParameter}:
   * - **Bỏ qua cổng 4 bước**: học sinh đang *xem* giáo viên giảng chứ không tự
   *   làm bài, nên luật "chưa dự đoán thì chưa được chạm" không áp dụng.
   * - **Không ghi vào dấu vết thao tác**: thao tác là của giáo viên. Tính vào
   *   đây thì cổng "đã khám phá đủ chưa" của học sinh sẽ tự mở mà em chưa làm gì.
   *
   * @param values giá trị tham số nhận từ máy chủ trình chiếu
   */
  applyRemoteParameters(values: ParameterValues): void {
    batch(() => {
      for (const [key, value] of Object.entries(values)) {
        const property = this.parameters.get(key)
        if (!property || Object.is(property.value, value)) continue
        property.value = value
        this.adapter.update({ [key]: value })
      }
    })
  }

  /** Thêm một dòng vào nhật ký: giá trị đang chọn và số đo đang hiện. */
  recordTrial(note = ''): void {
    if (!this.canInteract || this.trials.value.length >= MAX_TRIALS) return
    const trial: Trial = {
      // Trải hình chỉ đổi cách nhìn, không đổi phép đo nào.
      inputs: this.spec.parameters
        .filter(({ key }) => key !== UNFOLD_PARAMETER)
        .map((parameter) => ({
          label: parameter.label,
          value: describeValue(parameter, this.parameter(parameter.key).value),
        })),
      results: this.adapter.measure?.() ?? [],
      ...(note.trim() ? { note: note.trim() } : {}),
    }
    this.trials.value = [...this.trials.value, trial]
  }

  /** Lý do bị khoá cùng lúc với dự đoán, để không sửa lại sau khi đã biết kết quả. */
  explainPrediction(reason: string): void {
    if (this.step.value === 'predict') this.predictionReason.value = reason
  }

  /** Ghi nhận câu trả lời của **bước đang mở**. */
  answer(stepId: AnswerableStep, value: AnswerValue): void {
    if (this.step.value !== stepId) {
      throw new Error(
        `[ExperimentRunner] Không thể trả lời bước "${stepId}" khi đang ở bước "${this.step.value}".`,
      )
    }
    if (this.questionOf(stepId) === undefined) {
      throw new Error(`[ExperimentRunner] Bước "${stepId}" không có câu hỏi.`)
    }
    this.answerOf(stepId).value = value
  }

  /** Sang bước kế tiếp nếu cổng đã mở. Trả về `false` khi cổng còn đóng. */
  advance(): boolean {
    if (!this.gate.value.open) return false

    const current = this.step.value
    if (current === 'done') return false

    const nextIndex = STEP_IDS.indexOf(current) + 1
    this.step.value = STEP_IDS[nextIndex] ?? 'done'
    return true
  }

  /**
   * Nút "Đặt lại thí nghiệm": mọi tham số về giá trị chuẩn.
   *
   * @param options.keepPrediction dùng cho **bài được giao**: dự đoán đã chốt
   *   được giữ nguyên và em quay lại bước Thử nghiệm, không về bước 1. Nếu cho
   *   đoán lại, em có thể xem kết quả xong mới "dự đoán" – tỉ lệ dự đoán đúng
   *   trong số liệu thực nghiệm sư phạm sẽ không còn đáng tin. Luyện tập tự do
   *   thì vẫn được làm lại từ đầu.
   */
  reset({ keepPrediction = false }: { keepPrediction?: boolean } = {}): void {
    const keep = keepPrediction && this.step.value !== 'predict'
    batch(() => {
      if (keep) {
        this.step.value = 'experiment'
      } else {
        this.step.reset()
        this.predictionReason.reset()
      }
      this.interactionCount.reset()
      this.trials.reset()
      for (const property of this.parameters.values()) {
        property.reset()
      }
      for (const [stepId, property] of this.answers) {
        if (!(keep && stepId === 'predict')) property.reset()
      }
      this.parametersTouched.clear()
      this.parameterRanges.clear()
      for (const parameter of this.spec.parameters) {
        if (parameter.kind === 'number') {
          this.parameterRanges.set(parameter.key, {
            min: parameter.defaultValue,
            max: parameter.defaultValue,
          })
        }
      }
      this.traceRevision.value = this.traceRevision.value + 1
      this.adapter.reset()
      // `reset()` của adapter chỉ xoá trạng thái vẽ; phải đẩy lại giá trị mặc
      // định để mô phỏng khớp với các thanh trượt vừa được đưa về vị trí gốc.
      this.adapter.update(this.parameterValues())
    })
  }

  /* --------------------------------------------------------- Tự lưu bài */

  /** Chụp lại toàn bộ bài đang làm để lưu (xem `RunnerSnapshot`). */
  snapshot(): RunnerSnapshot {
    return {
      step: this.step.value,
      answers: {
        predict: this.answerOf('predict').value,
        observe: this.answerOf('observe').value,
        conclude: this.answerOf('conclude').value,
      },
      predictionReason: this.predictionReason.value,
      parameters: this.parameterValues(),
      trials: [...this.trials.value],
      interactionCount: this.interactionCount.value,
      parametersTouched: [...this.parametersTouched],
      parameterRanges: Object.fromEntries(this.parameterRanges),
      startedAt: this.startedAt,
    }
  }

  /**
   * Mở lại bài đang làm dở từ một ảnh chụp.
   *
   * Không tin dữ liệu đầu vào: ảnh chụp đọc từ bộ nhớ trình duyệt có thể hỏng
   * hoặc thuộc một phiên bản đề cũ (tham số đã đổi tên). Khi đó trả `false` và
   * giữ nguyên bài mới tinh, thay vì dựng một trạng thái nửa vời.
   *
   * Vị trí các điểm em kéo thẳng trên hình không nằm trong ảnh chụp: bộ vẽ hình
   * chưa có cách đặt lại chúng. Thanh trượt và câu trả lời thì đầy đủ.
   *
   * @returns `true` nếu đã khôi phục
   */
  restore(input: unknown): boolean {
    const parsed = RunnerSnapshotSchema.safeParse(input)
    if (!parsed.success) return false
    const saved = parsed.data
    const known = (key: string) => this.parameters.has(key)
    if (
      !Object.keys(saved.parameters).every(known) ||
      !saved.parametersTouched.every(known) ||
      !Object.keys(saved.parameterRanges).every(known)
    ) {
      return false
    }

    batch(() => {
      for (const [key, value] of Object.entries(saved.parameters)) {
        this.parameter(key).value = value
      }
      for (const stepId of ANSWERABLE_STEPS) {
        this.answerOf(stepId).value = saved.answers[stepId]
      }
      this.predictionReason.value = saved.predictionReason
      this.trials.value = saved.trials
      this.interactionCount.value = saved.interactionCount
      this.parametersTouched.clear()
      for (const key of saved.parametersTouched) this.parametersTouched.add(key)
      this.parameterRanges.clear()
      for (const [key, range] of Object.entries(saved.parameterRanges)) {
        this.parameterRanges.set(key, range)
      }
      this.startedAt = saved.startedAt
      this.step.value = saved.step
      this.traceRevision.value = this.traceRevision.value + 1
      this.adapter.update(this.parameterValues())
    })
    return true
  }

  /**
   * Gọi `listener` mỗi khi bài làm đổi (bước, câu trả lời, lý do, tham số, nhật
   * ký thử) – để tự lưu đúng lúc thay vì lưu theo đồng hồ.
   */
  onChange(listener: () => void): Unsubscribe {
    const sources: ReadOnlyProperty<unknown>[] = [
      this.step,
      this.predictionReason,
      this.trials,
      this.traceRevision,
      ...this.answers.values(),
      ...this.parameters.values(),
    ]
    const stops = sources.map((source) => source.subscribe(() => listener()))
    return () => {
      for (const stop of stops) stop()
    }
  }

  /** Giải phóng tài nguyên – gọi trong `useEffect` cleanup khi rời bài. */
  dispose(): void {
    for (const derived of this.derived) {
      derived.dispose()
    }
    for (const property of this.parameters.values()) {
      property.dispose()
    }
    for (const property of this.answers.values()) {
      property.dispose()
    }
    this.traceRevision.dispose()
    this.interactionCount.dispose()
    this.trials.dispose()
    this.predictionReason.dispose()
    this.step.dispose()
    this.adapter.destroy()
  }

  /* -------------------------------------------------------------- Nộp bài */

  /** Dựng gói dữ liệu nộp bài đúng hợp đồng `AnswerPayload` (ADR-0001). */
  buildAnswerPayload(): AnswerPayload {
    if (this.step.value !== 'done') {
      throw new Error(
        '[ExperimentRunner] Bài làm chưa hoàn tất, không thể dựng dữ liệu nộp bài.',
      )
    }

    const predictValue = this.answerOf('predict').value
    const concludeValue = this.answerOf('conclude').value
    if (!predictValue || !concludeValue) {
      throw new Error(
        '[ExperimentRunner] Bài làm chưa hoàn tất: thiếu câu trả lời bắt buộc.',
      )
    }

    const observeValue = this.answerOf('observe').value
    const observeQuestion = this.questionOf('observe')
    const reason = this.predictionReason.value.trim()

    return {
      schemaVersion: 1,
      predict: {
        questionId: this.requireQuestion('predict').id,
        value: predictValue,
        ...(reason ? { reason } : {}),
      },
      experiment: {
        interactionCount: this.interactionCount.value,
        parametersTouched: [...this.parametersTouched],
        parameterRanges: Object.fromEntries(this.parameterRanges),
        finalParameters: this.parameterValues(),
        ...this.usedSeed(),
        durationMs: Date.now() - this.startedAt,
        trials: [...this.trials.value],
      },
      ...(observeQuestion && observeValue
        ? {
            observe: { questionId: observeQuestion.id, value: observeValue },
          }
        : {}),
      conclude: {
        questionId: this.requireQuestion('conclude').id,
        value: concludeValue,
      },
    }
  }

  /* ------------------------------------------------------------- Nội bộ */

  /** Hạt giống thật sự đã dùng: đề có thể để trống cho mỗi em một kết quả riêng. */
  private usedSeed(): { seed?: number } {
    const state = this.adapter.getState()
    const seed = typeof state === 'object' && state && 'seed' in state ? state.seed : undefined
    return typeof seed === 'number' ? { seed } : {}
  }

  private get canInteract(): boolean {
    return this.step.value !== 'predict' && this.step.value !== 'done'
  }

  private syncAccess(): void {
    this.adapter.setAccess?.({
      canInteract: this.canInteract,
      showResults: this.step.value !== 'predict',
    })
  }

  /** Thao tác thẳng trên hình (kéo điểm) không gắn với tham số nào. */
  private recordDirectInteraction(): void {
    if (!this.canInteract) return
    batch(() => {
      this.interactionCount.value = this.interactionCount.value + 1
      this.traceRevision.value = this.traceRevision.value + 1
    })
  }

  private recordInteraction(key: string, value: ParameterValue): void {
    this.parametersTouched.add(key)
    this.interactionCount.value = this.interactionCount.value + 1

    if (typeof value === 'number') {
      const observed = this.parameterRanges.get(key)
      this.parameterRanges.set(
        key,
        observed
          ? { min: Math.min(observed.min, value), max: Math.max(observed.max, value) }
          : { min: value, max: value },
      )
    }

    this.traceRevision.value = this.traceRevision.value + 1
  }

  private questionOf(stepId: AnswerableStep): Question | undefined {
    return this.spec.steps[stepId].question
  }

  private requireQuestion(stepId: AnswerableStep): Question {
    const question = this.questionOf(stepId)
    if (!question) {
      throw new Error(`[ExperimentRunner] Bước "${stepId}" thiếu câu hỏi bắt buộc.`)
    }
    return question
  }

  /**
   * Đáp án số mà máy không đọc được thì chắc chắn bị chấm sai trên máy chủ, dù
   * em đã tìm ra đúng giá trị. Giữ cổng đóng để em sửa cách gõ trước khi đi tiếp.
   */
  private isUnreadableNumber(stepId: AnswerableStep, answer: AnswerValue | null): boolean {
    if (answer?.type !== 'numeric' || answer.raw.trim() === '') return false
    const question = this.questionOf(stepId)
    const unit = question?.type === 'numeric' ? question.unit : undefined
    return parseNumericAnswer(answer.raw, unit) === null
  }

  private evaluateGate(
    step: RunnerStep,
    answers: Record<AnswerableStep, AnswerValue | null>,
  ): GateResult {
    switch (step) {
      case 'predict':
        // Cổng mở ngay khi học sinh chốt phương án – **không** tiết lộ đúng/sai,
        // để bước Thử nghiệm mới là nơi tự kiểm chứng (ADR-0002 §2.4).
        if (this.isUnreadableNumber('predict', answers.predict)) return UNREADABLE_NUMBER
        return answers.predict
          ? { open: true, message: 'Em đã chốt dự đoán, hãy bắt tay thử nghiệm.' }
          : {
              open: false,
              message: 'Hãy chốt một phương án dự đoán trước khi thử nghiệm.',
            }

      case 'experiment':
        return evaluateInteractionGate(
          this.spec.steps.experiment.gate,
          this.traceSnapshot(),
          (key) => this.parameterSpecs.get(key)?.label ?? key,
        )

      case 'observe':
        if (this.isUnreadableNumber('observe', answers.observe)) return UNREADABLE_NUMBER
        return this.questionOf('observe') === undefined || answers.observe
          ? { open: true, message: 'Hãy sang bước Kết luận.' }
          : { open: false, message: 'Hãy trả lời câu hỏi quan sát.' }

      case 'conclude':
        if (this.isUnreadableNumber('conclude', answers.conclude)) return UNREADABLE_NUMBER
        return answers.conclude
          ? { open: true, message: 'Em đã trả lời xong.' }
          : { open: false, message: 'Hãy trả lời câu hỏi kết luận.' }

      case 'done':
        return { open: true, message: 'Em đã hoàn thành bài thí nghiệm.' }
    }
  }
}

/** Ô số đã xoá trắng thì coi như chưa trả lời, không phải một đáp án. */
function blankToNull(answer: AnswerValue | null): AnswerValue | null {
  return answer?.type === 'numeric' && answer.raw.trim() === '' ? null : answer
}

const UNREADABLE_NUMBER: GateResult = {
  open: false,
  // Câu hướng dẫn cách gõ đã nằm ngay dưới ô trả lời; ở đây chỉ nhắc ngắn, không lặp lại.
  message: 'Hãy sửa đáp án để máy đọc được số.',
}

function describeValue(parameter: Parameter, value: ParameterValue): string {
  switch (parameter.kind) {
    case 'number':
      return `${formatNumber(Number(value))} ${parameter.unit ?? ''}`.trim()
    case 'boolean':
      return value ? 'Có' : 'Không'
    case 'choice':
      return parameter.options.find((option) => option.value === value)?.label ?? String(value)
  }
}
