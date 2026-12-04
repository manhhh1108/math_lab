import type { ExperimentSpec } from './experiment-spec.ts'
import type { Parameter } from './parameters.ts'

const length = (key: string, label: string, max: number, defaultValue: number): Parameter => ({
  kind: 'number',
  key,
  label,
  min: 1,
  max,
  step: 1,
  defaultValue,
  unit: 'cm',
})

const unfold = (label: string): Parameter => ({
  kind: 'number',
  key: 'unfold',
  label,
  min: 0,
  max: 100,
  step: 1,
  defaultValue: 0,
  unit: '%',
})

/** Lớp 8 — Sai lầm phổ biến: (a + b)² = a² + b². */
export const SQUARE_OF_SUM_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Bình phương của một tổng',
  description: 'Cắt hình vuông cạnh a + b để xem (a + b)² gồm những mảnh nào.',
  grade: 8,
  curriculumRef: 'Toán 8 - Hằng đẳng thức đáng nhớ',
  tags: ['hằng đẳng thức', 'diện tích', 'đại số'],
  scene: { engine: 'algebra', model: 'squareOfSum' },
  parameters: [length('a', 'Đoạn a', 8, 3), length('b', 'Đoạn b', 8, 2), unfold('Tách các mảnh')],
  steps: {
    predict: {
      prompt: 'Một hình vuông có cạnh dài a + b.',
      question: {
        id: 'predictArea',
        type: 'multipleChoice',
        prompt: 'Diện tích (a + b)² bằng',
        options: [
          { id: 'missing', label: 'a² + b²' },
          { id: 'one', label: 'a² + ab + b²' },
          { id: 'two', label: 'a² + 2ab + b²' },
        ],
        expectedAnswer: 'two',
      },
    },
    experiment: {
      prompt:
        'Tách các mảnh ra và đếm. Sau đó đổi a và b, mỗi lần bấm "Ghi lại lần thử" để so sánh các diện tích.',
      gate: { type: 'parametersTouched', keys: ['a', 'b', 'unfold'] },
    },
    observe: {
      prompt: 'Nhìn lại hình và nhật ký thử nghiệm.',
      question: {
        id: 'observeGap',
        type: 'numeric',
        prompt: 'Khi a = 4 và b = 3, hai mảnh ab có tổng diện tích bao nhiêu?',
        unit: 'cm²',
        expectedAnswer: { value: 24, tolerance: 0 },
      },
    },
    conclude: {
      prompt: 'Dùng quy luật vừa tìm được.',
      question: {
        id: 'concludeExpand',
        type: 'numeric',
        prompt: '(x + 5)² = x² + ?·x + 25. Số còn thiếu là',
        expectedAnswer: { value: 10, tolerance: 0 },
      },
      explanation:
        'Hình vuông cạnh a + b gồm một mảnh a², một mảnh b² và hai mảnh ab. Vì vậy (a + b)² = a² + 2ab + b².',
    },
  },
}

/** Lớp 8 — Dời bốn tam giác để chứng minh định lí Pythagore. */
export const PYTHAGORAS_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Ghép hình Pythagore',
  description: 'Dời bốn tam giác vuông và xem phần còn trống thay đổi ra sao.',
  grade: 8,
  curriculumRef: 'Toán 8 - Định lí Pythagore',
  tags: ['Pythagore', 'tam giác vuông', 'diện tích'],
  scene: { engine: 'algebra', model: 'pythagoras' },
  parameters: [
    unfold('Dời tam giác'),
    length('a', 'Cạnh góc vuông a', 8, 3),
    length('b', 'Cạnh góc vuông b', 8, 4),
  ],
  steps: {
    predict: {
      prompt:
        'Bốn tam giác vuông có hai cạnh góc vuông 3 cm và 4 cm được xếp trong một hình vuông. Phần màu vàng ở giữa là hình vuông dựng trên cạnh huyền.',
      question: {
        id: 'predictHypotenuse',
        type: 'multipleChoice',
        prompt: 'Diện tích hình vuông màu vàng bằng',
        options: [
          { id: 'sum', label: '7 cm²' },
          { id: 'product', label: '12 cm²' },
          { id: 'squares', label: '25 cm²' },
          { id: 'whole', label: '49 cm²' },
        ],
        expectedAnswer: 'squares',
      },
    },
    experiment: {
      prompt:
        'Kéo "Dời tam giác" tới 100%. Phần màu vàng đổi hình nhưng không bị che thêm. Thử với vài cặp cạnh khác và ghi lại.',
      gate: { type: 'parameterReachedRange', key: 'unfold', min: 100, max: 100 },
    },
    observe: {
      prompt: 'So sánh phần màu vàng trước và sau khi dời.',
      question: {
        id: 'observeArea',
        type: 'multipleChoice',
        prompt: 'Diện tích phần màu vàng',
        options: [
          { id: 'bigger', label: 'Tăng lên' },
          { id: 'same', label: 'Không đổi' },
          { id: 'smaller', label: 'Giảm đi' },
        ],
        expectedAnswer: 'same',
      },
    },
    conclude: {
      prompt: 'Một chiếc thang dài 5 m dựa vào tường, chân thang cách tường 3 m.',
      question: {
        id: 'concludeLadder',
        type: 'numeric',
        prompt: 'Đầu thang cách mặt đất bao nhiêu mét?',
        unit: 'm',
        expectedAnswer: { value: 4, tolerance: 0 },
      },
      explanation:
        'Bốn tam giác chỉ trượt đi nên phần màu vàng giữ nguyên diện tích: lúc đầu là c², lúc sau là a² + b². Vì vậy c² = a² + b².',
    },
  },
}

/** Lớp 8 — Làm như nhau ở hai bên thì cân vẫn thăng bằng. */
export const BALANCE_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Giải phương trình bằng cân',
  description: 'Bớt đồ trên hai đĩa cân để tìm khối lượng của một hộp x.',
  grade: 8,
  curriculumRef: 'Toán 8 - Phương trình bậc nhất một ẩn',
  tags: ['phương trình', 'cân thăng bằng', 'đại số'],
  scene: {
    engine: 'algebra',
    model: 'balance',
    left: { x: 3, ones: 2 },
    right: { x: 1, ones: 10 },
  },
  parameters: [],
  steps: {
    predict: {
      prompt:
        'Cân đang thăng bằng. Các hộp x nặng như nhau, mỗi quả cân tròn nặng 1 kg. Ta bớt 2 quả cân ở đĩa trái.',
      question: {
        id: 'predictTilt',
        type: 'multipleChoice',
        prompt: 'Chuyện gì xảy ra?',
        options: [
          { id: 'balanced', label: 'Cân vẫn thăng bằng' },
          { id: 'left', label: 'Đĩa trái hạ xuống' },
          { id: 'right', label: 'Đĩa phải hạ xuống' },
        ],
        expectedAnswer: 'right',
      },
    },
    experiment: {
      prompt:
        'Làm cho một đĩa chỉ còn đúng một hộp x mà cân vẫn thăng bằng. Bấm "Ghi lại lần thử" sau mỗi bước để có lời giải.',
      gate: { type: 'minInteractions', count: 5 },
    },
    observe: {
      prompt: 'Nhìn lại các bước em đã làm.',
      question: {
        id: 'observeBox',
        type: 'numeric',
        prompt: 'Một hộp x nặng bao nhiêu?',
        unit: 'kg',
        expectedAnswer: { value: 4, tolerance: 0 },
      },
    },
    conclude: {
      prompt: 'Làm tương tự mà không cần cân.',
      question: {
        id: 'concludeSolve',
        type: 'numeric',
        prompt: 'Giải phương trình 5x + 3 = 2x + 18. x bằng',
        expectedAnswer: { value: 5, tolerance: 0 },
      },
      explanation:
        'Cùng thêm, cùng bớt hoặc cùng chia hai bên cho một số khác 0 thì cân vẫn thăng bằng. Đó chính là cách biến đổi phương trình.',
    },
  },
}
