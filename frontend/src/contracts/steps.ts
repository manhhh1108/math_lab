import * as z from 'zod'
import { IdentifierSchema, LabelSchema, ProseSchema } from './common.ts'

/**
 * Bốn bước có "cổng" của `ExperimentRunner` (ADR-0002 §2.4) và các kiểu câu hỏi.
 *
 * **Bảo mật đáp án**: trường `expectedAnswer` chỉ tồn tại trong bản `spec` lưu ở
 * Backend. Khi học sinh tải đề qua `Assignment`, tầng Service lọc bỏ trường này
 * trước khi trả DTO (ADR-0004 §2.2) – nguyên tắc học từ `blank.ts` của Mathigon.
 */

/* ------------------------------------------------------------------ Câu hỏi */

const BaseQuestion = z.object({
  id: IdentifierSchema,
  prompt: ProseSchema,
})

/** Trắc nghiệm một lựa chọn – dạng dự đoán kinh điển của quy trình POE. */
export const MultipleChoiceQuestionSchema = BaseQuestion.extend({
  type: z.literal('multipleChoice'),
  options: z
    .array(z.object({ id: IdentifierSchema, label: LabelSchema }))
    .min(2)
    .max(8),
  /** Id phương án đúng. Bỏ trống nghĩa là câu hỏi thăm dò, không chấm điểm. */
  expectedAnswer: IdentifierSchema.optional(),
})

/** Điền đáp án số, chấm bằng bộ đọc số kiểu Việt Nam (`core/grading/numeric`). */
export const NumericQuestionSchema = BaseQuestion.extend({
  type: z.literal('numeric'),
  unit: z.string().trim().max(16).optional(),
  expectedAnswer: z
    .object({
      value: z.number(),
      /** Sai số tuyệt đối cho phép; 0 nghĩa là phải đúng tuyệt đối. */
      tolerance: z.number().min(0).default(1e-9),
    })
    .optional(),
})

/** Tự luận ngắn – chấm tay, chỉ gợi ý từ khoá cho giáo viên. */
export const TextQuestionSchema = BaseQuestion.extend({
  type: z.literal('text'),
  maxLength: z.int().min(10).max(2000).default(500),
  expectedAnswer: z
    .object({ keywords: z.array(z.string().trim().min(1)).min(1).max(20) })
    .optional(),
})

export const QuestionSchema = z.discriminatedUnion('type', [
  MultipleChoiceQuestionSchema,
  NumericQuestionSchema,
  TextQuestionSchema,
])
export type Question = z.infer<typeof QuestionSchema>

/* -------------------------------------------------------------------- Cổng */

/**
 * Điều kiện mở cổng sau bước **Thử nghiệm**: `ExperimentRunner` kiểm tra trên
 * `adapter.getState()` xem học sinh đã thực sự khám phá hay chỉ bấm cho qua.
 */
export const InteractionGateSchema = z.discriminatedUnion('type', [
  /** Luôn mở – dùng cho bài trình diễn, không bắt buộc thao tác. */
  z.object({ type: z.literal('none') }),
  /** Phải thao tác tối thiểu `count` lần (kéo trượt, kéo điểm, tung xu…). */
  z.object({
    type: z.literal('minInteractions'),
    count: z.int().min(1).max(1000),
  }),
  /** Phải chạm tới mọi tham số được liệt kê (buộc khám phá đủ các biến). */
  z.object({
    type: z.literal('parametersTouched'),
    keys: z.array(IdentifierSchema).min(1).max(16),
  }),
  /** Phải kéo một tham số ra khỏi khoảng [min, max] đã cho ít nhất một lần. */
  z.object({
    type: z.literal('parameterReachedRange'),
    key: IdentifierSchema,
    min: z.number(),
    max: z.number(),
  }),
])
export type InteractionGate = z.infer<typeof InteractionGateSchema>

/* -------------------------------------------------------------------- Bước */

/** Bước 1 – DỰ ĐOÁN: chốt phương án trước khi được chạm vào mô phỏng. */
export const PredictStepSchema = z.object({
  prompt: ProseSchema,
  question: QuestionSchema,
})

/** Bước 2 – THỬ NGHIỆM: tự do thao tác cho tới khi cổng mở. */
export const ExperimentStepSchema = z.object({
  prompt: ProseSchema,
  gate: InteractionGateSchema.default({ type: 'none' }),
})

/** Bước 3 – QUAN SÁT: ghi lại điều nhìn thấy (có thể bỏ trống câu hỏi). */
export const ObserveStepSchema = z.object({
  prompt: ProseSchema,
  question: QuestionSchema.optional(),
})

/** Bước 4 – KẾT LUẬN: phát biểu quy luật và đối chiếu với dự đoán ban đầu. */
export const ConcludeStepSchema = z.object({
  prompt: ProseSchema,
  question: QuestionSchema,
  /** Lời giải thích hiện ra sau khi học sinh nộp xong bước kết luận. */
  explanation: ProseSchema.optional(),
})

export const StepsSchema = z.object({
  predict: PredictStepSchema,
  experiment: ExperimentStepSchema,
  observe: ObserveStepSchema,
  conclude: ConcludeStepSchema,
})
export type Steps = z.infer<typeof StepsSchema>
