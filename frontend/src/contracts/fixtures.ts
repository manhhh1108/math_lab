import type { ExperimentSpec } from './experiment-spec.ts'
import { BALANCE_SPEC, PYTHAGORAS_SPEC, SQUARE_OF_SUM_SPEC } from './fixtures-algebra.ts'
import { COIN_SPEC, DICE_SPEC, MISLEADING_CHART_SPEC } from './fixtures-data.ts'
import {
  INSCRIBED_ANGLE_SPEC,
  MIDLINE_SPEC,
  PARALLELOGRAM_AREA_SPEC,
  SAME_PERIMETER_SPEC,
  SINE_RATIO_SPEC,
  TRIANGLE_ANGLE_SUM_SPEC,
} from './fixtures-geometry.ts'
import {
  CONE_NET_SPEC,
  CUBE_SCALING_SPEC,
  CUBOID_NET_SPEC,
  CYLINDER_NET_SPEC,
  PRISM_NET_SPEC,
  PYRAMID_VOLUME_SPEC,
  SPHERE_AREA_SPEC,
} from './fixtures-solid.ts'

/**
 * Ba bài mẫu `graph2d` của GĐ2 (hai bài lớp 8, một bài lớp 9), bám yêu cầu cần
 * đạt của Chương trình GDPT 2018.
 *
 * Các bài này là **nguồn sự thật dùng chung**: `npm run contracts:build` xuất
 * chúng ra `/contracts/examples`, và test của Backend nạp đúng những file đó.
 * Sửa ở đây mà quên chạy lại script thì `contracts:check` sẽ chặn ngay.
 */

/**
 * Lớp 8 — Đồ thị hàm số y = ax, trường hợp b = 0 của hàm số bậc nhất.
 *
 * Chương trình 2018 dạy mặt phẳng toạ độ và đồ thị hàm số ở lớp 8, không còn ở
 * lớp 7 như chương trình cũ, nên bài này xếp vào lớp 8.
 *
 * Ý tưởng sư phạm: học sinh thường nghĩ "đổi a thì đường thẳng dịch lên xuống".
 * Bài này buộc các em đối chiếu dự đoán đó với thực tế là đường thẳng luôn
 * xoay quanh gốc toạ độ.
 */
export const DIRECT_PROPORTION_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Đồ thị hàm số y = ax luôn đi qua điểm nào?',
  description:
    'Kéo thanh trượt a để quan sát đường thẳng y = ax xoay quanh một điểm cố định.',
  grade: 8,
  curriculumRef: 'Toán 8 - Hàm số và đồ thị: đồ thị hàm số y = ax (a khác 0)',
  tags: ['hàm số', 'đồ thị', 'hệ số'],
  scene: {
    engine: 'graph2d',
    viewport: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 },
    showGrid: true,
    showAxes: true,
    functions: [
      {
        id: 'f',
        expression: 'a*x',
        label: 'y = ax',
        color: '#2563eb',
        visible: true,
        trace: true,
      },
    ],
    markedPoints: [{ id: 'goc', x: 0, y: 0, label: 'O' }],
    showIntersections: false,
  },
  parameters: [
    {
      kind: 'number',
      key: 'a',
      label: 'Hệ số a',
      min: -4,
      max: 4,
      step: 0.5,
      defaultValue: 1,
    },
  ],
  steps: {
    predict: {
      prompt:
        'Chưa kéo thanh trượt, hãy dự đoán trước: khi thay đổi hệ số a, đường thẳng y = ax sẽ luôn đi qua điểm nào?',
      question: {
        id: 'predictFixedPoint',
        type: 'multipleChoice',
        prompt: 'Em dự đoán đường thẳng luôn đi qua điểm',
        options: [
          { id: 'origin', label: 'Gốc toạ độ O(0; 0)' },
          { id: 'one', label: 'Điểm (1; 1)' },
          { id: 'zeroA', label: 'Điểm (0; a)' },
          { id: 'none', label: 'Không có điểm nào cố định' },
        ],
        expectedAnswer: 'origin',
      },
    },
    experiment: {
      prompt:
        'Kéo thanh trượt a qua nhiều giá trị, cả dương lẫn âm. Các vết mờ để lại sẽ cho em thấy quy luật.',
      gate: { type: 'parametersTouched', keys: ['a'] },
    },
    observe: {
      prompt:
        'Đặt a = 3 rồi đọc giá trị của y trên đồ thị tại x = 2 (hoặc tính theo công thức).',
      question: {
        id: 'observeValue',
        type: 'numeric',
        prompt: 'Khi a = 3 và x = 2 thì y bằng bao nhiêu?',
        expectedAnswer: { value: 6, tolerance: 0.001 },
      },
    },
    conclude: {
      prompt: 'Hãy phát biểu điều em vừa khám phá.',
      question: {
        id: 'concludeRule',
        type: 'text',
        prompt:
          'Đồ thị hàm số y = ax là hình gì, và nó có đặc điểm chung nào dù a thay đổi?',
        maxLength: 500,
        expectedAnswer: {
          keywords: ['đường thẳng', 'gốc toạ độ', 'đi qua', 'O'],
        },
      },
      explanation:
        'Đồ thị hàm số y = ax (a khác 0) là một đường thẳng luôn đi qua gốc toạ độ O(0; 0), vì thay x = 0 luôn được y = 0 với mọi giá trị của a. Hệ số a quyết định độ dốc và chiều của đường thẳng: a > 0 thì đường thẳng đi lên, a < 0 thì đi xuống.',
    },
  },
}

/**
 * Lớp 8 — Hàm số bậc nhất y = ax + b.
 *
 * Ý tưởng sư phạm: tách bạch hai vai trò dễ lẫn của a và b - a làm đường thẳng
 * *xoay*, còn b làm nó *dịch lên xuống*.
 */
export const LINEAR_FUNCTION_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Hệ số góc a quyết định điều gì ở đồ thị y = ax + b?',
  description:
    'Kéo thanh trượt a và b để khám phá vai trò của từng hệ số trong hàm số bậc nhất.',
  grade: 8,
  curriculumRef: 'Toán 8 - Hàm số bậc nhất y = ax + b (a khác 0)',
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
        prompt: 'Em dự đoán đường thẳng sẽ',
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
      prompt: 'Đặt b = 2,5 rồi nhìn giao điểm của đồ thị với trục Oy.',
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

/**
 * Lớp 9 — Hàm số y = ax^2 và số giao điểm với đường thẳng y = m.
 *
 * Ý tưởng sư phạm: số giao điểm (0, 1 hay 2) chính là số nghiệm của phương
 * trình ax^2 = m. Bài này cho học sinh *thấy* điều đó trước khi học cách giải.
 * Các điểm xanh trên hình do thuật toán chia đôi tự viết tìm ra, không phải
 * tính năng có sẵn của thư viện vẽ.
 */
export const QUADRATIC_FUNCTION_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Parabol y = ax² cắt đường thẳng y = m tại mấy điểm?',
  description:
    'Kéo a để đổi bề lõm của parabol, kéo m để nâng hạ đường thẳng và đếm số giao điểm.',
  grade: 9,
  curriculumRef: 'Toán 9 - Hàm số y = ax² (a khác 0) và đồ thị',
  tags: ['parabol', 'hàm số bậc hai', 'giao điểm'],
  scene: {
    engine: 'graph2d',
    viewport: { xMin: -6, xMax: 6, yMin: -8, yMax: 10 },
    showGrid: true,
    showAxes: true,
    functions: [
      {
        id: 'parabol',
        expression: 'a*x^2',
        label: 'y = ax²',
        color: '#7c3aed',
        visible: true,
        trace: true,
      },
      {
        id: 'duongThang',
        expression: 'm',
        label: 'y = m',
        color: '#ea580c',
        visible: true,
        trace: false,
      },
    ],
    markedPoints: [],
    showIntersections: true,
  },
  parameters: [
    {
      kind: 'number',
      key: 'a',
      label: 'Hệ số a của parabol',
      min: -2,
      max: 2,
      step: 0.25,
      defaultValue: 1,
      hint: 'a khác 0; dấu của a quyết định parabol hướng lên hay hướng xuống.',
    },
    {
      kind: 'number',
      key: 'm',
      label: 'Độ cao m của đường thẳng',
      min: -6,
      max: 8,
      step: 0.5,
      defaultValue: 4,
    },
  ],
  steps: {
    predict: {
      prompt:
        'Với a = 1 (parabol có bề lõm hướng lên), hãy dự đoán trước khi thử: nếu hạ đường thẳng y = m xuống dưới trục hoành (m < 0) thì có bao nhiêu giao điểm?',
      question: {
        id: 'predictIntersectionCount',
        type: 'multipleChoice',
        prompt: 'Em dự đoán số giao điểm là',
        options: [
          { id: 'zero', label: '0 giao điểm' },
          { id: 'one', label: '1 giao điểm' },
          { id: 'two', label: '2 giao điểm' },
          { id: 'many', label: 'Vô số giao điểm' },
        ],
        expectedAnswer: 'zero',
      },
    },
    experiment: {
      prompt:
        'Giữ a = 1 rồi kéo m từ giá trị dương xuống qua 0 và xuống âm. Đếm các điểm xanh - đó là giao điểm do thuật toán tìm được.',
      gate: {
        type: 'parameterReachedRange',
        key: 'm',
        min: -6,
        max: -0.5,
      },
    },
    observe: {
      prompt: 'Giờ hãy đặt a = 1 và m = 4, rồi nhìn kỹ hoành độ hai giao điểm.',
      question: {
        id: 'observePositiveRoot',
        type: 'numeric',
        prompt: 'Giao điểm bên phải trục Oy có hoành độ bằng bao nhiêu?',
        expectedAnswer: { value: 2, tolerance: 0.05 },
      },
    },
    conclude: {
      prompt: 'Liên hệ hình vẽ với phương trình.',
      question: {
        id: 'concludeRootCount',
        type: 'text',
        prompt:
          'Số giao điểm của parabol y = ax² với đường thẳng y = m cho ta biết điều gì về phương trình ax² = m?',
        maxLength: 500,
        expectedAnswer: {
          keywords: ['số nghiệm', 'nghiệm', 'phương trình', 'giao điểm'],
        },
      },
      explanation:
        'Số giao điểm chính là số nghiệm của phương trình ax² = m. Với a > 0: m > 0 cho 2 nghiệm đối nhau, m = 0 cho đúng 1 nghiệm x = 0, còn m < 0 thì vô nghiệm vì ax² luôn không âm. Với a < 0 thì ngược lại: m < 0 cho 2 nghiệm, m > 0 thì vô nghiệm.',
    },
  },
}

/**
 * Lớp 9 — Hệ hai phương trình bậc nhất hai ẩn.
 *
 * Ý tưởng sư phạm: số nghiệm của hệ là số điểm chung của hai đường thẳng. Học
 * sinh tự tìm ra ba trường hợp cắt nhau, song song, trùng nhau.
 */
export const LINEAR_SYSTEM_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Hệ hai phương trình có mấy nghiệm?',
  description: 'Xoay và dời một đường thẳng để xem hai đường thẳng có mấy điểm chung.',
  grade: 9,
  curriculumRef: 'Toán 9 - Hệ hai phương trình bậc nhất hai ẩn',
  tags: ['hệ phương trình', 'đồ thị', 'giao điểm'],
  scene: {
    engine: 'graph2d',
    viewport: { xMin: -6, xMax: 6, yMin: -6, yMax: 8 },
    showGrid: true,
    showAxes: true,
    functions: [
      {
        id: 'coDinh',
        expression: '2*x - 1',
        label: 'y = 2x − 1',
        color: '#2563eb',
        visible: true,
        trace: false,
      },
      {
        id: 'thayDoi',
        expression: 'a*x + b',
        label: 'y = ax + b',
        color: '#ea580c',
        visible: true,
        trace: false,
      },
    ],
    markedPoints: [],
    showIntersections: true,
  },
  parameters: [
    { kind: 'number', key: 'a', label: 'Hệ số a', min: -3, max: 3, step: 1, defaultValue: -2 },
    { kind: 'number', key: 'b', label: 'Hệ số b', min: -4, max: 6, step: 1, defaultValue: 2 },
  ],
  steps: {
    predict: {
      prompt: 'Mỗi phương trình của hệ là một đường thẳng trên mặt phẳng toạ độ.',
      question: {
        id: 'predictSolutions',
        type: 'multipleChoice',
        prompt: 'Hệ gồm y = 2x − 1 và y = 2x + 3 có bao nhiêu nghiệm?',
        options: [
          { id: 'none', label: 'Không có nghiệm nào' },
          { id: 'one', label: 'Đúng một nghiệm' },
          { id: 'many', label: 'Vô số nghiệm' },
        ],
        expectedAnswer: 'none',
      },
    },
    experiment: {
      prompt:
        'Đổi a và b. Tìm lúc hai đường thẳng cắt nhau, song song và trùng nhau; ghi lại từng trường hợp.',
      gate: { type: 'parametersTouched', keys: ['a', 'b'] },
    },
    observe: {
      prompt: 'Đặt a = −1 và b = 5.',
      question: {
        id: 'observeX',
        type: 'numeric',
        prompt: 'Hai đường thẳng cắt nhau tại điểm có hoành độ bằng bao nhiêu?',
        expectedAnswer: { value: 2, tolerance: 0 },
      },
    },
    conclude: {
      prompt: 'Giải hệ gồm y = 2x − 1 và y = −x + 8 mà không cần vẽ.',
      question: {
        id: 'concludeY',
        type: 'numeric',
        prompt: 'Giá trị của y là',
        expectedAnswer: { value: 5, tolerance: 0 },
      },
      explanation:
        'Nghiệm của hệ là toạ độ điểm chung của hai đường thẳng. Khác hệ số góc thì cắt nhau tại một điểm: hệ có một nghiệm. Cùng hệ số góc mà khác tung độ gốc thì song song: hệ vô nghiệm. Trùng nhau thì hệ có vô số nghiệm.',
    },
  },
}

/** Toàn bộ bài mẫu, dùng cho thư viện bài và cho kiểm thử. */
export const SAMPLE_SPECS = [
  // Lớp 6
  SAME_PERIMETER_SPEC,
  PARALLELOGRAM_AREA_SPEC,
  COIN_SPEC,
  // Lớp 7 và lớp 8
  CUBOID_NET_SPEC,
  PRISM_NET_SPEC,
  DIRECT_PROPORTION_SPEC,
  LINEAR_FUNCTION_SPEC,
  QUADRATIC_FUNCTION_SPEC,
  TRIANGLE_ANGLE_SUM_SPEC,
  MIDLINE_SPEC,
  CUBE_SCALING_SPEC,
  CYLINDER_NET_SPEC,
  MISLEADING_CHART_SPEC,
  SQUARE_OF_SUM_SPEC,
  PYTHAGORAS_SPEC,
  BALANCE_SPEC,
  DICE_SPEC,
  PYRAMID_VOLUME_SPEC,
  // Lớp 9
  LINEAR_SYSTEM_SPEC,
  INSCRIBED_ANGLE_SPEC,
  SINE_RATIO_SPEC,
  CONE_NET_SPEC,
  SPHERE_AREA_SPEC,
] as const
