import type { ExperimentSpec } from './experiment-spec.ts'

/**
 * Lớp 7 — Gấp đôi cạnh hình lập phương.
 *
 * Ý tưởng sư phạm: phần lớn học sinh đoán thể tích cũng gấp đôi.
 */
export const CUBE_SCALING_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Gấp đôi cạnh hình lập phương',
  description: 'Cạnh dài gấp đôi thì diện tích và thể tích lớn gấp mấy lần?',
  grade: 7,
  curriculumRef: 'Toán 7 - Hình hộp chữ nhật và hình lập phương',
  tags: ['hình lập phương', 'thể tích', 'hình không gian'],
  scene: {
    engine: 'solid3d',
    solid: 'cube',
    dimensions: { edge: 2 },
    allowNetAnimation: true,
    showMeasurements: true,
  },
  parameters: [
    {
      kind: 'number',
      key: 'edge',
      label: 'Cạnh hình lập phương',
      min: 1,
      max: 6,
      step: 1,
      defaultValue: 2,
      unit: 'cm',
    },
    {
      kind: 'number',
      key: 'unfold',
      label: 'Trải hình',
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: '%',
    },
  ],
  steps: {
    predict: {
      prompt: 'Một hình lập phương có cạnh 2 cm. Ta kéo dài cạnh thành 4 cm.',
      question: {
        id: 'predictVolume',
        type: 'multipleChoice',
        prompt: 'Thể tích mới gấp mấy lần thể tích cũ?',
        options: [
          { id: 'x2', label: 'Gấp 2 lần' },
          { id: 'x4', label: 'Gấp 4 lần' },
          { id: 'x6', label: 'Gấp 6 lần' },
          { id: 'x8', label: 'Gấp 8 lần' },
        ],
        expectedAnswer: 'x8',
      },
    },
    experiment: {
      prompt:
        'Đổi cạnh từ 2 cm thành 4 cm và so sánh thể tích. Sau đó kéo "Trải hình" để thấy sáu mặt của hình lập phương.',
      gate: { type: 'parametersTouched', keys: ['edge', 'unfold'] },
    },
    observe: {
      prompt: 'So sánh hai hình lập phương cạnh 2 cm và cạnh 4 cm.',
      question: {
        id: 'observeArea',
        type: 'numeric',
        prompt: 'Diện tích toàn phần gấp lên mấy lần?',
        unit: 'lần',
        expectedAnswer: { value: 4, tolerance: 0 },
      },
    },
    conclude: {
      prompt: 'Dùng quy luật vừa tìm được cho trường hợp mới.',
      question: {
        id: 'concludeVolume',
        type: 'numeric',
        prompt: 'Nếu cạnh gấp 3 lần thì thể tích gấp mấy lần?',
        unit: 'lần',
        expectedAnswer: { value: 27, tolerance: 0 },
      },
      explanation:
        'Cạnh gấp k lần thì mỗi mặt gấp k² lần, còn thể tích gấp k³ lần, vì cả chiều dài, chiều rộng và chiều cao đều gấp k lần.',
    },
  },
}

/** Lớp 9 — Trải mặt xung quanh của hình trụ để tìm ra công thức diện tích. */
export const CYLINDER_NET_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Trải hình trụ ra mặt phẳng',
  description: 'Cắt dọc hình trụ, trải phẳng và tìm công thức diện tích xung quanh.',
  grade: 9,
  curriculumRef: 'Toán 9 - Hình trụ',
  tags: ['hình trụ', 'diện tích xung quanh', 'hình không gian'],
  scene: {
    engine: 'solid3d',
    solid: 'cylinder',
    dimensions: { radius: 2, height: 4 },
    allowNetAnimation: true,
    showMeasurements: true,
  },
  parameters: [
    {
      kind: 'number',
      key: 'unfold',
      label: 'Trải hình',
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: '%',
    },
    {
      kind: 'number',
      key: 'radius',
      label: 'Bán kính đáy r',
      min: 1,
      max: 4,
      step: 0.5,
      defaultValue: 2,
      unit: 'cm',
    },
    {
      kind: 'number',
      key: 'height',
      label: 'Chiều cao h',
      min: 1,
      max: 8,
      step: 0.5,
      defaultValue: 4,
      unit: 'cm',
    },
  ],
  steps: {
    predict: {
      prompt: 'Hãy tưởng tượng cắt vỏ một lon nước theo chiều dọc rồi trải phẳng ra bàn.',
      question: {
        id: 'predictShape',
        type: 'multipleChoice',
        prompt: 'Mặt xung quanh của hình trụ trở thành hình gì?',
        options: [
          { id: 'circle', label: 'Hình tròn' },
          { id: 'rectangle', label: 'Hình chữ nhật' },
          { id: 'trapezoid', label: 'Hình thang' },
          { id: 'sector', label: 'Hình quạt tròn' },
        ],
        expectedAnswer: 'rectangle',
      },
    },
    experiment: {
      prompt:
        'Kéo "Trải hình" tới 100% rồi gấp lại vài lần. Theo dõi xem vành đáy trở thành cạnh nào của hình vừa trải.',
      gate: { type: 'parameterReachedRange', key: 'unfold', min: 95, max: 100 },
    },
    observe: {
      prompt: 'Nhìn lại hình đã trải phẳng.',
      question: {
        id: 'observeLength',
        type: 'multipleChoice',
        prompt: 'Chiều dài của hình vừa trải bằng',
        options: [
          { id: 'diameter', label: 'Đường kính đáy' },
          { id: 'circumference', label: 'Chu vi đáy' },
          { id: 'height', label: 'Chiều cao hình trụ' },
        ],
        expectedAnswer: 'circumference',
      },
    },
    conclude: {
      prompt: 'Dùng điều vừa khám phá để tính, lấy π ≈ 3,14.',
      question: {
        id: 'concludeArea',
        type: 'numeric',
        prompt: 'Hình trụ có r = 5 cm, h = 10 cm. Diện tích xung quanh bằng bao nhiêu?',
        unit: 'cm²',
        expectedAnswer: { value: 314, tolerance: 0.5 },
      },
      explanation:
        'Mặt xung quanh trải ra thành hình chữ nhật có một cạnh là chu vi đáy 2πr, cạnh kia là chiều cao h. Vì vậy diện tích xung quanh bằng 2πrh.',
    },
  },
}
