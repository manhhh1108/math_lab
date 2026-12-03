import * as z from 'zod'
import { GradeSchema, LabelSchema, SCHEMA_VERSION } from './common.ts'
import { ParameterSchema } from './parameters.ts'
import { SceneSchema } from './scenes.ts'
import { StepsSchema } from './steps.ts'

/**
 * `ExperimentSpec` – hợp đồng dữ liệu trung tâm của MathLab VN (ADR-0001).
 *
 * Một tài liệu khai báo độc lập giao diện, mô tả trọn vẹn **một bài thí nghiệm**:
 * dùng engine nào, cảnh toán học ra sao, học sinh kéo được tham số gì và bốn
 * bước sư phạm hỏi điều gì. Frontend dựng bài từ đây; Backend lưu nguyên văn
 * vào cột `spec JSONB` của bảng `experiment_versions` (bất biến, append-only).
 */
export const ExperimentSpecSchema = z
  .object({
    /** Phiên bản cấu trúc, giữ chỗ sẵn cho việc nâng cấp tương thích ngược. */
    schemaVersion: z.literal(SCHEMA_VERSION).default(SCHEMA_VERSION),
    title: LabelSchema,
    description: z.string().trim().max(1000).optional(),
    grade: GradeSchema,
    /** Tham chiếu chương trình, ví dụ `Toán 8 – Chương 3 – Bài 2`. */
    curriculumRef: z.string().trim().max(200).optional(),
    /** Thẻ phân loại để tìm kiếm trong thư viện bài. */
    tags: z.array(z.string().trim().min(1).max(32)).max(10).default([]),
    /** Cảnh toán học, đa hình theo `engine` (discriminated union). */
    scene: SceneSchema,
    /** Thanh trượt / công tắc học sinh điều khiển ở bước Thử nghiệm. */
    parameters: z.array(ParameterSchema).max(16).default([]),
    /** Bốn bước có cổng: predict → experiment → observe → conclude. */
    steps: StepsSchema,
  })
  .superRefine((spec, ctx) => {
    assertUniqueParameterKeys(spec.parameters, ctx)
    assertGateReferencesKnownParameters(spec, ctx)
  })

export type ExperimentSpec = z.infer<typeof ExperimentSpecSchema>

/** Engine của một spec – lấy từ `scene` để chỉ có **một nguồn sự thật**. */
export function engineOf(spec: ExperimentSpec): ExperimentSpec['scene']['engine'] {
  return spec.scene.engine
}

type RefinementContext = Parameters<
  Parameters<typeof ExperimentSpecSchema.superRefine>[0]
>[1]

function assertUniqueParameterKeys(
  parameters: ExperimentSpec['parameters'],
  ctx: RefinementContext,
): void {
  const seen = new Set<string>()
  parameters.forEach((parameter, index) => {
    if (seen.has(parameter.key)) {
      ctx.addIssue({
        code: 'custom',
        path: ['parameters', index, 'key'],
        message: `Khoá tham số "${parameter.key}" bị trùng.`,
      })
    }
    seen.add(parameter.key)
  })
}

/**
 * Cổng sau bước Thử nghiệm chỉ có ý nghĩa khi nó nhắc tới tham số **thật sự
 * tồn tại**; gõ sai tên sẽ tạo ra cổng không bao giờ mở, học sinh kẹt luôn.
 */
function assertGateReferencesKnownParameters(
  spec: ExperimentSpec,
  ctx: RefinementContext,
): void {
  const known = new Set(spec.parameters.map((parameter) => parameter.key))
  const gate = spec.steps.experiment.gate

  const referenced =
    gate.type === 'parametersTouched'
      ? gate.keys
      : gate.type === 'parameterReachedRange'
        ? [gate.key]
        : []

  for (const key of referenced) {
    if (!known.has(key)) {
      ctx.addIssue({
        code: 'custom',
        path: ['steps', 'experiment', 'gate'],
        message: `Cổng tham chiếu tham số "${key}" không có trong danh sách parameters.`,
      })
    }
  }
}
