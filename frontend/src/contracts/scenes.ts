import * as z from 'zod'
import {
  ColorSchema,
  IdentifierSchema,
  LabelSchema,
  Point2DSchema,
  SeedSchema,
  ViewportSchema,
} from './common.ts'
import { CONSTRUCTION_TYPES, findConstructionIssues } from './construction.ts'

/**
 * Phần `scene` – mô tả **nội dung toán học** của thí nghiệm, đa hình theo
 * `engine` (ADR-0001 §2.2, ADR-0004 §1.2).
 *
 * Mỗi engine mở rộng dần qua các giai đoạn; nguyên tắc tương thích ngược của
 * ADR-0004 là **chỉ thêm trường tuỳ chọn có giá trị mặc định**, giữ nguyên
 * `schemaVersion: 1`.
 */

/* ------------------------------------------------------- graph2d (GĐ2) */

/**
 * Biểu thức hàm số do người dùng nhập. Tuyệt đối không `eval()`: chuỗi này chỉ
 * được biên dịch một lần qua `math.compile()` của math.js (ADR-0002 §2.2).
 * Danh sách ký tự cho phép chặn sẵn mọi cú pháp gọi hàm lạ ngay từ hợp đồng.
 */
export const ExpressionSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(
    /^[0-9a-zA-Z_+\-*/^().,\s|]+$/,
    'Biểu thức chỉ được chứa chữ, số, dấu ngoặc và các phép toán cơ bản.',
  )

export const PlottedFunctionSchema = z.object({
  id: IdentifierSchema,
  /** Ví dụ: `a*x + b`, `x^2`, `abs(x - h) + k`. */
  expression: ExpressionSchema,
  label: LabelSchema.optional(),
  color: ColorSchema.optional(),
  visible: z.boolean().default(true),
  /** Để lại vết của đồ thị khi tham số thay đổi (chức năng `trace`). */
  trace: z.boolean().default(false),
})

export const Graph2DSceneSchema = z.object({
  engine: z.literal('graph2d'),
  viewport: ViewportSchema,
  showGrid: z.boolean().default(true),
  showAxes: z.boolean().default(true),
  functions: z.array(PlottedFunctionSchema).min(1).max(5),
  /** Điểm đánh dấu cố định (giao điểm mẫu, điểm đặc biệt cần chú ý). */
  markedPoints: z
    .array(
      Point2DSchema.extend({
        id: IdentifierSchema,
        label: LabelSchema.optional(),
      }),
    )
    .max(20)
    .default([]),
  /** Bật công cụ tìm giao điểm của hai đồ thị. */
  showIntersections: z.boolean().default(false),
})

/* ---------------------------------------------------- geometry2d (GĐ3) */

/**
 * Kịch bản dựng hình, lưu theo **thứ tự các bước dựng** chứ không lưu toạ độ
 * kết quả – ý tưởng `Construction` của GeoGebra (ADR-0001). Nhờ vậy kéo thả
 * vẫn bảo toàn ràng buộc và phát lại được từng bước dựng cho học sinh xem.
 */
export const ConstructionStepSchema = z.object({
  id: IdentifierSchema,
  /** Xem luật của từng loại trong `construction.ts`. */
  type: z.enum(CONSTRUCTION_TYPES),
  /** Id các đối tượng đầu vào, theo đúng thứ tự dựng. */
  inputs: z.array(IdentifierSchema).max(8).default([]),
  /** Tham số riêng của bước dựng (toạ độ điểm tự do, bán kính, …). */
  options: z.record(z.string(), z.unknown()).default({}),
  label: LabelSchema.optional(),
  /** Khoá lại để học sinh không kéo được (giáo viên cố định dữ kiện đề bài). */
  locked: z.boolean().default(false),
})
export type ConstructionStep = z.infer<typeof ConstructionStepSchema>

export const Geometry2DSceneSchema = z.object({
  engine: z.literal('geometry2d'),
  viewport: ViewportSchema,
  showGrid: z.boolean().default(true),
  /** Hút điểm về mắt lưới – giúp học sinh dựng hình chính xác trên điện thoại. */
  snapToGrid: z.boolean().default(false),
  construction: z
    .array(ConstructionStepSchema)
    .min(1)
    .max(200)
    .superRefine((steps, ctx) => {
      for (const { index, message } of findConstructionIssues(steps)) {
        ctx.addIssue({ code: 'custom', path: [index], message })
      }
    }),
})

/* -------------------------------------------------------- solid3d (GĐ4) */

/**
 * 7 khối chuẩn của Toán 6–9 và các kích thước bắt buộc của từng khối. Đáy của
 * lăng trụ và hình chóp là đa giác đều có `sides` cạnh.
 */
export const SOLID_DIMENSIONS = {
  cuboid: ['length', 'width', 'height'],
  cube: ['edge'],
  prism: ['sides', 'edge', 'height'],
  pyramid: ['sides', 'edge', 'height'],
  cylinder: ['radius', 'height'],
  cone: ['radius', 'height'],
  sphere: ['radius'],
} as const
export type SolidKind = keyof typeof SOLID_DIMENSIONS
export const SOLIDS = Object.keys(SOLID_DIMENSIONS) as [SolidKind, ...SolidKind[]]
export const SolidKindSchema = z.enum(SOLIDS)

/** Tham số điều khiển trải hình: số 0–100 (phần trăm) hoặc công tắc. */
export const UNFOLD_PARAMETER = 'unfold'

export const Solid3DSceneSchema = z
  .object({
    engine: z.literal('solid3d'),
    solid: SolidKindSchema,
    /** Kích thước ban đầu. Tham số cùng tên sẽ thay thế kích thước này. */
    dimensions: z.record(IdentifierSchema, z.number().positive()),
    /** Cho phép chạy hoạt ảnh trải hình phẳng (net). */
    allowNetAnimation: z.boolean().default(true),
    showMeasurements: z.boolean().default(true),
  })
  .superRefine(({ solid, dimensions }, ctx) => {
    for (const key of SOLID_DIMENSIONS[solid] ?? []) {
      if (dimensions[key] === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['dimensions'],
          message: `Khối "${solid}" thiếu kích thước "${key}".`,
        })
      }
    }
  })

/* ----------------------------------------------------- statistics (GĐ5) */

export const DatasetSchema = z.object({
  label: LabelSchema,
  /**
   * Tên từng cột, ứng với từng số trong `values`. Để trống nghĩa là `values` là số
   * liệu thô và biểu đồ tự đếm tần số.
   */
  categories: z.array(LabelSchema).max(20).default([]),
  /** Dữ liệu có sẵn trong đề; để mảng rỗng nếu học sinh tự nhập/tự thu thập. */
  values: z.array(z.number()).max(1000).default([]),
})

export const CHART_KINDS = [
  'bar',
  'pie',
  'histogram',
  'line',
  'frequencyTable',
] as const

/** Tham số đặt điểm bắt đầu của trục đứng trong biểu đồ cột và đoạn thẳng. */
export const AXIS_START_PARAMETER = 'axisStart'

export const StatisticsSceneSchema = z.object({
  engine: z.literal('statistics'),
  dataset: DatasetSchema,
  charts: z.array(z.enum(CHART_KINDS)).min(1).max(5),
  /** Số đặc trưng hiển thị, dùng đúng thuật ngữ SGK Việt Nam. */
  measures: z
    .array(z.enum(['mean', 'median', 'mode', 'range', 'variance', 'stdDev']))
    .default([]),
  allowStudentInput: z.boolean().default(false),
})

/* ---------------------------------------------------- probability (GĐ5) */

export const TRIAL_KINDS = ['coin', 'die', 'spinner', 'drawBall'] as const

export const ProbabilitySceneSchema = z.object({
  engine: z.literal('probability'),
  trial: z.enum(TRIAL_KINDS),
  /** Số mặt / số phần của dụng cụ (xu = 2, xúc xắc = 6, vòng quay tuỳ chọn). */
  outcomes: z
    .array(z.object({ id: IdentifierSchema, label: LabelSchema }))
    .min(2)
    .max(20),
  /** Số lần thử tối đa học sinh được chạy trong một lượt (README: tới 10.000). */
  maxTrials: z.int().min(1).max(10_000).default(1_000),
  /** Đặt hạt giống để cả lớp có cùng kết quả; bỏ trống thì mỗi em một kết quả. */
  seed: SeedSchema.optional(),
  showTheoreticalProbability: z.boolean().default(true),
})

/* -------------------------------------------------------- algebra (GĐ5) */

/** Một bên của phương trình: `x` hộp giống nhau và `ones` quả cân 1 đơn vị. */
const BalanceSideSchema = z.object({
  x: z.int().min(0).max(5),
  ones: z.int().min(0).max(20),
})

/**
 * Mô hình đại số bằng hình. Hai mô hình diện tích lấy độ dài từ tham số `a`, `b`
 * và dời các mảnh theo tham số `unfold`.
 */
export const AlgebraSceneSchema = z.discriminatedUnion('model', [
  z.object({ engine: z.literal('algebra'), model: z.literal('squareOfSum') }),
  z.object({ engine: z.literal('algebra'), model: z.literal('pythagoras') }),
  z
    .object({
      engine: z.literal('algebra'),
      model: z.literal('balance'),
      left: BalanceSideSchema,
      right: BalanceSideSchema,
    })
    .refine(({ left, right }) => left.x !== right.x && (right.ones - left.ones) / (left.x - right.x) >= 0, {
      path: ['left'],
      message: 'Phương trình của cân phải có đúng một nghiệm không âm.',
    }),
])

/* ------------------------------------------------------------- Hợp nhất */

export const SceneSchema = z.discriminatedUnion('engine', [
  Graph2DSceneSchema,
  Geometry2DSceneSchema,
  Solid3DSceneSchema,
  StatisticsSceneSchema,
  ProbabilitySceneSchema,
  AlgebraSceneSchema,
])
export type Scene = z.infer<typeof SceneSchema>
