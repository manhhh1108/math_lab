import * as z from 'zod'
import { IdentifierSchema, SCHEMA_VERSION, SeedSchema } from './common.ts'
import { ParameterValuesSchema } from './parameters.ts'

/**
 * `AnswerPayload` – hợp đồng dữ liệu học sinh gửi lên khi nộp bài (ADR-0001).
 *
 * Payload cố tình giữ lại **dự đoán gốc** và **dấu vết thao tác** chứ không chỉ
 * đáp án cuối: đó là dữ liệu để module `analytics` phân tích sai lầm dự đoán
 * phổ biến của cả lớp (README mục 6) – giá trị sư phạm cốt lõi của đề tài.
 */

/** Một câu trả lời, đa hình theo kiểu câu hỏi tương ứng trong `ExperimentSpec`. */
export const AnswerValueSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('choice'), optionId: IdentifierSchema }),
  /** Giữ **nguyên văn** chuỗi học sinh gõ (`3,5`, `7/2`) để server tự đọc số. */
  z.object({ type: z.literal('numeric'), raw: z.string().max(100) }),
  z.object({ type: z.literal('text'), text: z.string().max(2000) }),
])
export type AnswerValue = z.infer<typeof AnswerValueSchema>

const AnswerEntrySchema = z.object({
  questionId: IdentifierSchema,
  value: AnswerValueSchema,
  /** Mốc thời gian phía client, chỉ dùng tham khảo – server tự ghi thời gian thật. */
  answeredAt: z.iso.datetime().optional(),
})

/**
 * Bằng chứng học sinh đã thực sự khám phá ở bước Thử nghiệm, do
 * `ExperimentRunner` thu thập. Máy chủ lưu lại để giáo viên xem, không kiểm tra lại cổng.
 */
export const InteractionTraceSchema = z.object({
  interactionCount: z.int().min(0).default(0),
  /** Các tham số đã được chạm tới ít nhất một lần. */
  parametersTouched: z.array(IdentifierSchema).max(32).default([]),
  /** Giá trị nhỏ nhất / lớn nhất mà mỗi tham số số đã đạt tới. */
  parameterRanges: z
    .record(IdentifierSchema, z.object({ min: z.number(), max: z.number() }))
    .default({}),
  /** Giá trị các tham số tại thời điểm nộp – để giáo viên dựng lại màn hình. */
  finalParameters: ParameterValuesSchema.default({}),
  /** Hạt giống đã dùng, giúp phát lại chính xác thí nghiệm xác suất. */
  seed: SeedSchema.optional(),
  durationMs: z.int().min(0).default(0),
})
export type InteractionTrace = z.infer<typeof InteractionTraceSchema>

export const AnswerPayloadSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION).default(SCHEMA_VERSION),
  /** Bước 1 – bắt buộc: không dự đoán thì không được mở cổng vào thử nghiệm. */
  predict: AnswerEntrySchema,
  /** Bước 2 – dấu vết thao tác thay cho câu trả lời. */
  experiment: InteractionTraceSchema,
  /** Bước 3 – có thể bỏ trống nếu đề không đặt câu hỏi quan sát. */
  observe: AnswerEntrySchema.optional(),
  /** Bước 4 – bắt buộc. */
  conclude: AnswerEntrySchema,
})
export type AnswerPayload = z.infer<typeof AnswerPayloadSchema>
