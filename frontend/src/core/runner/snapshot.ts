import { z } from 'zod'
import {
  AnswerValueSchema,
  ParameterValuesSchema,
  STEP_IDS,
  TrialSchema,
} from '../../contracts/index.ts'

/**
 * Ảnh chụp bài đang làm dở, đủ để mở lại đúng chỗ em đang làm.
 *
 * Dữ liệu này đọc lại từ bộ nhớ trình duyệt, nơi có thể bị sửa tay hoặc còn
 * sót từ một phiên bản cũ, nên luôn được kiểm tra bằng schema trước khi dùng.
 */
export const RunnerSnapshotSchema = z.object({
  step: z.enum([...STEP_IDS, 'done']),
  answers: z.object({
    predict: AnswerValueSchema.nullable(),
    observe: AnswerValueSchema.nullable(),
    conclude: AnswerValueSchema.nullable(),
  }),
  predictionReason: z.string().max(500),
  parameters: ParameterValuesSchema,
  trials: z.array(TrialSchema),
  interactionCount: z.number().int().min(0),
  parametersTouched: z.array(z.string()),
  parameterRanges: z.record(z.string(), z.object({ min: z.number(), max: z.number() })),
  /** Thời điểm bắt đầu làm (ms), để thời gian làm bài vẫn tính đúng sau khi mở lại. */
  startedAt: z.number(),
})

export type RunnerSnapshot = z.infer<typeof RunnerSnapshotSchema>
