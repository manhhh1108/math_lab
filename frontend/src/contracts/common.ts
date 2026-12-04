import * as z from 'zod'

/**
 * Các mảnh schema dùng chung cho `ExperimentSpec` và `AnswerPayload`
 * (ADR-0001 §2.2).
 *
 * Lưu ý: ràng buộc liên trường (`superRefine`) **không** biểu diễn được trong
 * JSON Schema nên sẽ bị bỏ khi xuất ra `/contracts`. Mọi ràng buộc bắt buộc
 * phải chặn ở Backend đều được cài lại trong tầng Service của Java – xem
 * `ExperimentSpecValidator`.
 */

/** Phiên bản cấu trúc hợp đồng. Chỉ tăng khi có thay đổi **phá vỡ** tương thích. */
export const SCHEMA_VERSION = 1

/** Các bộ mô phỏng, trùng danh sách `EngineAdapter` ở ADR-0002 §2.3. */
export const ENGINES = [
  'graph2d',
  'geometry2d',
  'solid3d',
  'statistics',
  'probability',
  'algebra',
] as const

export const EngineSchema = z.enum(ENGINES)
export type Engine = z.infer<typeof EngineSchema>

/** Bốn bước cố định của quy trình nhận thức khoa học. */
export const STEP_IDS = ['predict', 'experiment', 'observe', 'conclude'] as const
export const StepIdSchema = z.enum(STEP_IDS)
export type StepId = z.infer<typeof StepIdSchema>

/** Khối lớp THCS theo Chương trình GDPT 2018. */
export const GradeSchema = z.union([
  z.literal(6),
  z.literal(7),
  z.literal(8),
  z.literal(9),
])
export type Grade = z.infer<typeof GradeSchema>

/**
 * Khoá định danh dùng trong mã (tên tham số, id đối tượng hình học).
 * Ràng buộc chặt để còn dùng trực tiếp làm khoá JSON và tên biến trong biểu thức.
 */
export const IdentifierSchema = z
  .string()
  .regex(
    /^[a-zA-Z][a-zA-Z0-9_]{0,31}$/,
    'Khoá phải bắt đầu bằng chữ cái, chỉ gồm chữ/số/gạch dưới, tối đa 32 ký tự.',
  )

/** Nhãn hiển thị cho học sinh. */
export const LabelSchema = z.string().trim().min(1).max(200)

/** Đoạn văn hướng dẫn / câu hỏi (cho phép xuống dòng và công thức KaTeX). */
export const ProseSchema = z.string().trim().min(1).max(2000)

/** Khung nhìn của mặt phẳng toạ độ. */
export const ViewportSchema = z
  .object({
    xMin: z.number(),
    xMax: z.number(),
    yMin: z.number(),
    yMax: z.number(),
  })
  .superRefine((viewport, ctx) => {
    if (viewport.xMin >= viewport.xMax) {
      ctx.addIssue({
        code: 'custom',
        path: ['xMax'],
        message: 'xMax phải lớn hơn xMin.',
      })
    }
    if (viewport.yMin >= viewport.yMax) {
      ctx.addIssue({
        code: 'custom',
        path: ['yMax'],
        message: 'yMax phải lớn hơn yMin.',
      })
    }
  })
export type Viewport = z.infer<typeof ViewportSchema>

/** Màu vẽ dạng mã hex, để lớp vẽ và bản in giữ đúng một bảng màu. */
export const ColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Màu phải ở dạng #RRGGBB.')

export const Point2DSchema = z.object({
  x: z.number(),
  y: z.number(),
})
export type Point2D = z.infer<typeof Point2DSchema>

/**
 * Hạt giống cho `SeededRandom` (Mulberry32) – số nguyên 32 bit không dấu.
 * Nhờ nó, kết quả 10.000 lần tung xu của học sinh phát lại được y hệt.
 */
export const SeedSchema = z.int().min(0).max(0xffff_ffff)
