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
      prompt: 'Một hình lập phương có cạnh 2 cm. Ta tăng cạnh lên thành 4 cm.',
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
        'Cạnh gấp k lần thì diện tích mỗi mặt gấp k² lần, còn thể tích gấp k³ lần, vì cả chiều dài, chiều rộng và chiều cao đều gấp k lần.',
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

/**
 * Lớp 7 — Trải hộp chữ nhật để tự tìm ra công thức diện tích xung quanh.
 *
 * Chương trình 2018 dạy hình hộp chữ nhật (diện tích xung quanh, thể tích) ở
 * lớp 7; hình học lớp 6 chỉ có các hình phẳng.
 *
 * Ý tưởng sư phạm: học sinh thường học thuộc "Sxq = chu vi đáy × chiều cao" mà
 * không hiểu vì sao. Khi trải hộp ra, bốn mặt bên ghép lại thành **đúng một
 * hình chữ nhật** có chiều dài bằng chu vi đáy — công thức hiện ra ngay trên
 * hình, không cần học thuộc.
 *
 * Đây cũng là chỗ phân biệt diện tích xung quanh với diện tích toàn phần: hai
 * mặt đáy nằm tách ra, nhìn thấy rõ là không thuộc phần "xung quanh".
 */
export const CUBOID_NET_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Trải hộp chữ nhật: bốn mặt bên ghép thành hình gì?',
  description:
    'Mở hộp chữ nhật ra mặt phẳng để tìm công thức diện tích xung quanh.',
  grade: 7,
  curriculumRef: 'Toán 7 - Hình hộp chữ nhật và hình lập phương',
  tags: ['hình hộp chữ nhật', 'diện tích xung quanh', 'trải hình'],
  scene: {
    engine: 'solid3d',
    solid: 'cuboid',
    dimensions: { length: 5, width: 3, height: 4 },
    allowNetAnimation: true,
    showMeasurements: true,
  },
  parameters: [
    {
      kind: 'number',
      key: 'length',
      label: 'Chiều dài đáy',
      min: 1,
      max: 8,
      step: 1,
      defaultValue: 5,
      unit: 'cm',
    },
    {
      kind: 'number',
      key: 'width',
      label: 'Chiều rộng đáy',
      min: 1,
      max: 8,
      step: 1,
      defaultValue: 3,
      unit: 'cm',
    },
    {
      kind: 'number',
      key: 'height',
      label: 'Chiều cao',
      min: 1,
      max: 8,
      step: 1,
      defaultValue: 4,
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
      prompt:
        'Một hộp chữ nhật có đáy dài 5 cm, rộng 3 cm và cao 4 cm. Ta cắt rời hai mặt đáy, rồi mở bốn mặt bên ra cho phẳng.',
      question: {
        id: 'predictNetShape',
        type: 'multipleChoice',
        prompt: 'Bốn mặt bên trải phẳng sẽ ghép lại thành',
        options: [
          { id: 'rectangle', label: 'Một hình chữ nhật' },
          { id: 'square', label: 'Một hình vuông' },
          { id: 'separate', label: 'Bốn hình rời nhau, không ghép khít được' },
          { id: 'cross', label: 'Một hình chữ thập' },
        ],
        expectedAnswer: 'rectangle',
      },
    },
    experiment: {
      prompt:
        'Kéo thanh "Trải hình" từ 0% tới 100% để mở hộp ra. Vừa kéo vừa nhìn bốn mặt bên ghép vào nhau.',
      gate: { type: 'parameterReachedRange', key: 'unfold', min: 100, max: 100 },
    },
    observe: {
      prompt:
        'Giữ nguyên dài 5 cm, rộng 3 cm, cao 4 cm và để hình đã trải hẳn. Đo chiều dài của hình chữ nhật do bốn mặt bên ghép thành.',
      question: {
        id: 'observeNetLength',
        type: 'numeric',
        prompt: 'Hình chữ nhật đó dài bao nhiêu xăng-ti-mét?',
        unit: 'cm',
        expectedAnswer: { value: 16, tolerance: 0 },
      },
    },
    conclude: {
      prompt:
        'Chiều dài vừa đo chính là chu vi đáy, còn chiều rộng của nó là chiều cao của hộp.',
      question: {
        id: 'concludeLateralArea',
        type: 'numeric',
        prompt: 'Vậy diện tích xung quanh của hộp này bằng bao nhiêu?',
        unit: 'cm²',
        expectedAnswer: { value: 64, tolerance: 0 },
      },
      explanation:
        'Bốn mặt bên trải ra ghép khít thành một hình chữ nhật dài 2 × (5 + 3) = 16 cm và rộng 4 cm, nên diện tích xung quanh là 16 × 4 = 64 cm². Đó chính là "chu vi đáy nhân chiều cao". Hai mặt đáy nằm riêng, muốn có diện tích toàn phần thì phải cộng thêm 2 × 5 × 3 = 30 cm².',
    },
  },
}
