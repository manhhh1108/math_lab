import {
  ExperimentSpecSchema,
  type Engine,
  type ExperimentSpec,
  type Scene,
} from '../../contracts/index.ts'

/**
 * Bài trắng cho trình soạn bài.
 *
 * <p>Mỗi engine có một cảnh mặc định **đã hợp lệ** chứ không phải rỗng: giáo
 * viên mở trình soạn bài là thấy ngay một bài chạy được rồi sửa dần, thay vì
 * đối diện một biểu mẫu trống báo đầy lỗi. Đây cũng là lý do mọi trường bắt
 * buộc đều có sẵn giá trị hợp lý.
 */

const SCENES: Record<Engine, Scene> = {
  graph2d: {
    engine: 'graph2d',
    viewport: { xMin: -10, xMax: 10, yMin: -10, yMax: 10 },
    showGrid: true,
    showAxes: true,
    functions: [
      { id: 'f', expression: 'a*x', label: 'y = ax', visible: true, trace: true },
    ],
    markedPoints: [],
    showIntersections: false,
  },
  geometry2d: {
    engine: 'geometry2d',
    viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
    showGrid: true,
    snapToGrid: true,
    construction: [
      { id: 'A', type: 'point', inputs: [], options: { x: -3, y: -2 }, locked: false },
      { id: 'B', type: 'point', inputs: [], options: { x: 3, y: -2 }, locked: false },
      { id: 'C', type: 'point', inputs: [], options: { x: 0, y: 2 }, locked: false },
      { id: 'ABC', type: 'polygon', inputs: ['A', 'B', 'C'], options: {}, locked: false },
    ],
  },
  solid3d: {
    engine: 'solid3d',
    solid: 'cuboid',
    dimensions: { length: 4, width: 3, height: 2 },
    allowNetAnimation: true,
    showMeasurements: true,
  },
  statistics: {
    engine: 'statistics',
    dataset: {
      label: 'Số liệu của lớp',
      categories: ['Nhóm 1', 'Nhóm 2', 'Nhóm 3'],
      values: [8, 12, 10],
    },
    charts: ['bar'],
    measures: [],
    allowStudentInput: false,
  },
  probability: {
    engine: 'probability',
    trial: 'coin',
    outcomes: [
      { id: 'sap', label: 'Sấp' },
      { id: 'ngua', label: 'Ngửa' },
    ],
    maxTrials: 1_000,
    showTheoreticalProbability: true,
  },
  algebra: { engine: 'algebra', model: 'squareOfSum' },
}

/** Tham số mặc định đi kèm từng engine, để bài trắng đã có cái để kéo. */
const PARAMETERS: Partial<Record<Engine, ExperimentSpec['parameters']>> = {
  graph2d: [
    { kind: 'number', key: 'a', label: 'Hệ số a', min: -5, max: 5, step: 0.5, defaultValue: 1 },
  ],
  solid3d: [
    { kind: 'number', key: 'unfold', label: 'Trải hình', min: 0, max: 100, step: 1, defaultValue: 0, unit: '%' },
  ],
  algebra: [
    { kind: 'number', key: 'a', label: 'Cạnh a', min: 1, max: 6, step: 1, defaultValue: 3 },
    { kind: 'number', key: 'b', label: 'Cạnh b', min: 1, max: 6, step: 1, defaultValue: 2 },
    { kind: 'number', key: 'unfold', label: 'Tách hình', min: 0, max: 100, step: 1, defaultValue: 0, unit: '%' },
  ],
}

/**
 * @param engine bộ mô phỏng giáo viên chọn
 * @returns một bài mới, hợp lệ ngay, sẵn sàng để sửa
 */
export function blankSpec(engine: Engine): ExperimentSpec {
  return ExperimentSpecSchema.parse({
    schemaVersion: 1,
    title: 'Bài thí nghiệm mới',
    grade: 6,
    tags: [],
    scene: SCENES[engine],
    parameters: PARAMETERS[engine] ?? [],
    steps: {
      predict: {
        prompt: 'Mô tả tình huống rồi hỏi học sinh dự đoán điều gì sẽ xảy ra.',
        question: {
          id: 'duDoan',
          type: 'multipleChoice',
          prompt: 'Em dự đoán điều gì?',
          options: [
            { id: 'a', label: 'Phương án A' },
            { id: 'b', label: 'Phương án B' },
          ],
          expectedAnswer: 'a',
        },
      },
      experiment: {
        prompt: 'Hướng dẫn học sinh cần thao tác gì để kiểm chứng dự đoán.',
        gate: { type: 'minInteractions', count: 3 },
      },
      observe: {
        prompt: 'Chỉ cho học sinh biết cần nhìn vào đâu.',
        question: {
          id: 'quanSat',
          type: 'numeric',
          prompt: 'Em đọc được giá trị bao nhiêu?',
          expectedAnswer: { value: 0, tolerance: 0.001 },
        },
      },
      conclude: {
        prompt: 'Yêu cầu học sinh phát biểu quy luật vừa tìm ra.',
        question: {
          id: 'ketLuan',
          type: 'text',
          prompt: 'Bằng lời của em, quy luật ở đây là gì?',
          maxLength: 500,
        },
        explanation: 'Giải thích hiện ra sau khi học sinh nộp bước kết luận.',
      },
    },
  })
}

/**
 * Đổi engine nhưng giữ lại phần soạn thảo của giáo viên.
 *
 * <p>Cảnh và tham số gắn chặt với engine nên bắt buộc phải thay mới; phần chữ
 * (tiêu đề, bốn bước) thì không liên quan gì tới engine, mất đi là mất công
 * gõ lại.
 */
export function withEngine(draft: ExperimentSpec, engine: Engine): ExperimentSpec {
  if (draft.scene.engine === engine) return draft
  const fresh = blankSpec(engine)
  return {
    ...draft,
    scene: fresh.scene,
    parameters: fresh.parameters,
    // Cổng có thể nhắc tới tham số vừa bị thay, nên trả về cổng của bài trắng.
    steps: { ...draft.steps, experiment: { ...draft.steps.experiment, gate: fresh.steps.experiment.gate } },
  }
}

export interface DraftProblem {
  field: string
  message: string
}

/**
 * @param draft bản nháp đang soạn
 * @returns danh sách lỗi; rỗng nghĩa là lưu được
 */
export function findProblems(draft: unknown): DraftProblem[] {
  const result = ExperimentSpecSchema.safeParse(draft)
  if (result.success) return []
  return result.error.issues.map((issue) => ({
    field: issue.path.join('.') || '(toàn bài)',
    message: issue.message,
  }))
}
