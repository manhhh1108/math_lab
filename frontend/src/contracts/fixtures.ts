import type { ExperimentSpec } from './experiment-spec.ts'

/**
 * Bài mẫu chuẩn dùng cho test và cho màn hình demo GĐ1.
 *
 * Nội dung bám SGK Toán 8: khảo sát ảnh hưởng của hệ số góc `a` và tung độ gốc
 * `b` lên đồ thị hàm số bậc nhất `y = ax + b`.
 */
export const LINEAR_FUNCTION_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Hệ số góc a quyết định điều gì ở đồ thị y = ax + b?',
  description:
    'Kéo thanh trượt a và b để khám phá vai trò của từng hệ số trong hàm số bậc nhất.',
  grade: 8,
  curriculumRef: 'Toán 8 – Hàm số bậc nhất y = ax + b (a ≠ 0)',
  tags: ['hàm số bậc nhất', 'hệ số góc', 'đồ thị'],
  scene: {
    engine: 'graph2d',
    viewport: { xMin: -10, xMax: 10, yMin: -10, yMax: 10 },
    showGrid: true,
    showAxes: true,
    functions: [
      {
        id: 'f',
        expression: 'a*x + b',
        label: 'y = ax + b',
        color: '#2563eb',
        visible: true,
        trace: true,
      },
    ],
    markedPoints: [],
    showIntersections: false,
  },
  parameters: [
    {
      kind: 'number',
      key: 'a',
      label: 'Hệ số góc a',
      min: -5,
      max: 5,
      step: 0.5,
      defaultValue: 1,
    },
    {
      kind: 'number',
      key: 'b',
      label: 'Tung độ gốc b',
      min: -5,
      max: 5,
      step: 0.5,
      defaultValue: 0,
    },
  ],
  steps: {
    predict: {
      prompt:
        'Trước khi kéo thanh trượt, hãy dự đoán: khi a chuyển từ số dương sang số âm thì đường thẳng thay đổi thế nào?',
      question: {
        id: 'predictSlope',
        type: 'multipleChoice',
        prompt: 'Em dự đoán đường thẳng sẽ…',
        options: [
          { id: 'up', label: 'Vẫn đi lên từ trái sang phải' },
          { id: 'down', label: 'Đổi thành đi xuống từ trái sang phải' },
          { id: 'flat', label: 'Trở thành đường nằm ngang' },
          { id: 'vertical', label: 'Trở thành đường thẳng đứng' },
        ],
        expectedAnswer: 'down',
      },
    },
    experiment: {
      prompt:
        'Kéo thanh trượt a qua cả giá trị âm và dương, quan sát kỹ chiều nghiêng của đường thẳng.',
      gate: {
        type: 'parameterReachedRange',
        key: 'a',
        min: -5,
        max: -0.5,
      },
    },
    observe: {
      prompt: 'Hãy đọc giá trị b trên thanh trượt và nhìn giao điểm với trục Oy.',
      question: {
        id: 'observeIntercept',
        type: 'numeric',
        prompt: 'Khi b = 2,5 thì đồ thị cắt trục Oy tại điểm có tung độ bằng bao nhiêu?',
        expectedAnswer: { value: 2.5, tolerance: 0.001 },
      },
    },
    conclude: {
      prompt: 'Tổng kết lại điều em vừa khám phá.',
      question: {
        id: 'concludeSlope',
        type: 'text',
        prompt:
          'Bằng lời của em, hãy cho biết hệ số a quyết định đặc điểm nào của đường thẳng y = ax + b?',
        maxLength: 500,
        expectedAnswer: { keywords: ['hệ số góc', 'chiều', 'nghiêng', 'dốc'] },
      },
      explanation:
        'Hệ số a là hệ số góc: a > 0 đường thẳng đi lên, a < 0 đường thẳng đi xuống, |a| càng lớn đường càng dốc. Hệ số b là tung độ gốc, cho biết đồ thị cắt trục Oy tại điểm (0; b).',
    },
  },
}
