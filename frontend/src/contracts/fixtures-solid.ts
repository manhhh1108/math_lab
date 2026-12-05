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

/** Thanh trượt kích thước, bước 1 hoặc 0,5, đơn vị cm. */
const size = (key: string, label: string, min: number, max: number, defaultValue: number, step = 1) =>
  ({ kind: 'number', key, label, min, max, step, defaultValue, unit: 'cm' }) as const

const UNFOLD = {
  kind: 'number',
  key: 'unfold',
  label: 'Trải hình',
  min: 0,
  max: 100,
  step: 1,
  defaultValue: 0,
  unit: '%',
} as const

/**
 * Lớp 7 — Trải lăng trụ đứng tam giác.
 *
 * Ý tưởng sư phạm: học sinh đã thấy "chu vi đáy × chiều cao" ở hình hộp nhưng
 * thường nghĩ công thức chỉ dành cho hộp. Ba mặt bên của lăng trụ tam giác cũng
 * ghép thành một hình chữ nhật, nên quy luật đúng cho mọi lăng trụ đứng.
 */
export const PRISM_NET_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Trải lăng trụ đứng tam giác: ba mặt bên ghép thành hình gì?',
  description: 'Mở lăng trụ ra mặt phẳng và kiểm tra công thức diện tích xung quanh.',
  grade: 7,
  curriculumRef: 'Toán 7 - Hình lăng trụ đứng tam giác, hình lăng trụ đứng tứ giác',
  tags: ['lăng trụ đứng', 'diện tích xung quanh', 'trải hình'],
  scene: {
    engine: 'solid3d',
    solid: 'prism',
    dimensions: { sides: 3, edge: 3, height: 5 },
    allowNetAnimation: true,
    showMeasurements: true,
  },
  parameters: [
    { kind: 'number', key: 'sides', label: 'Số cạnh của đáy', min: 3, max: 4, step: 1, defaultValue: 3 },
    size('edge', 'Cạnh đáy', 1, 6, 3),
    size('height', 'Chiều cao', 1, 8, 5),
    UNFOLD,
  ],
  steps: {
    predict: {
      prompt:
        'Một lăng trụ đứng có đáy là tam giác đều cạnh 3 cm, chiều cao 5 cm. Ta cắt rời hai đáy rồi mở ba mặt bên ra cho phẳng.',
      question: {
        id: 'predictNetShape',
        type: 'multipleChoice',
        prompt: 'Ba mặt bên trải phẳng sẽ ghép lại thành',
        options: [
          { id: 'rectangle', label: 'Một hình chữ nhật' },
          { id: 'triangle', label: 'Một hình tam giác' },
          { id: 'separate', label: 'Ba hình rời nhau, không ghép khít được' },
          { id: 'trapezoid', label: 'Một hình thang' },
        ],
        expectedAnswer: 'rectangle',
      },
    },
    experiment: {
      prompt:
        'Kéo "Trải hình" tới 100% để mở lăng trụ ra. Sau đó đổi số cạnh của đáy thành 4 và trải lại, so sánh hai lần.',
      gate: { type: 'parameterReachedRange', key: 'unfold', min: 100, max: 100 },
    },
    observe: {
      prompt:
        'Đặt lại đáy tam giác cạnh 3 cm, chiều cao 5 cm và để hình trải hẳn. Đo chiều dài của hình chữ nhật do ba mặt bên ghép thành.',
      question: {
        id: 'observeNetLength',
        type: 'numeric',
        prompt: 'Hình chữ nhật đó dài bao nhiêu xăng-ti-mét?',
        unit: 'cm',
        expectedAnswer: { value: 9, tolerance: 0 },
      },
    },
    conclude: {
      prompt:
        'Quy luật không cần đáy là tam giác đều. Một lăng trụ đứng có đáy là tam giác với ba cạnh 3 cm, 4 cm, 5 cm và chiều cao 10 cm.',
      question: {
        id: 'concludeLateralArea',
        type: 'numeric',
        prompt: 'Diện tích xung quanh của lăng trụ này bằng bao nhiêu?',
        unit: 'cm²',
        expectedAnswer: { value: 120, tolerance: 0 },
      },
      explanation:
        'Các mặt bên của lăng trụ đứng là những hình chữ nhật cùng chiều cao, trải ra ghép khít thành một hình chữ nhật dài bằng chu vi đáy. Vì vậy diện tích xung quanh bằng chu vi đáy nhân chiều cao, với mọi lăng trụ đứng chứ không riêng hình hộp. Lăng trụ trên có chu vi đáy 3 + 4 + 5 = 12 cm nên diện tích xung quanh là 12 × 10 = 120 cm².',
    },
  },
}

/**
 * Lớp 8 — Thể tích hình chóp tứ giác đều.
 *
 * Ý tưởng sư phạm: hình chóp "trông như" một nửa hình hộp nên phần lớn học sinh
 * đoán thể tích bằng một nửa. Đọc số đo rồi tự tính thể tích hình hộp cùng đáy,
 * cùng chiều cao, các em thấy tỉ số là một phần ba.
 */
export const PYRAMID_VOLUME_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Hình chóp chiếm mấy phần hình hộp cùng đáy, cùng chiều cao?',
  description: 'So thể tích hình chóp tứ giác đều với hình hộp có cùng đáy và chiều cao.',
  grade: 8,
  curriculumRef: 'Toán 8 - Hình chóp tam giác đều, hình chóp tứ giác đều',
  tags: ['hình chóp', 'thể tích', 'hình không gian'],
  scene: {
    engine: 'solid3d',
    solid: 'pyramid',
    dimensions: { sides: 4, edge: 6, height: 6 },
    allowNetAnimation: true,
    showMeasurements: true,
  },
  parameters: [size('edge', 'Cạnh đáy', 2, 8, 6), size('height', 'Chiều cao', 2, 8, 6), UNFOLD],
  steps: {
    predict: {
      prompt:
        'Một hình chóp tứ giác đều và một hình hộp chữ nhật có cùng đáy là hình vuông, cùng chiều cao.',
      question: {
        id: 'predictRatio',
        type: 'multipleChoice',
        prompt: 'Thể tích hình chóp bằng bao nhiêu phần thể tích hình hộp?',
        options: [
          { id: 'half', label: 'Một nửa' },
          { id: 'third', label: 'Một phần ba' },
          { id: 'quarter', label: 'Một phần tư' },
          { id: 'depends', label: 'Tuỳ hình chóp cao hay thấp' },
        ],
        expectedAnswer: 'third',
      },
    },
    experiment: {
      prompt:
        'Đổi cạnh đáy và chiều cao vài lần. Mỗi lần, ghi lại thể tích hình chóp và tự tính thể tích hình hộp cùng đáy, cùng chiều cao (cạnh đáy × cạnh đáy × chiều cao) để so sánh. Kéo "Trải hình" để xem bốn mặt bên.',
      gate: { type: 'parametersTouched', keys: ['edge', 'height'] },
    },
    observe: {
      prompt:
        'Đặt cạnh đáy 6 cm, chiều cao 6 cm. Hình hộp cùng đáy, cùng chiều cao có thể tích 6 × 6 × 6 = 216 cm³.',
      question: {
        id: 'observeVolume',
        type: 'numeric',
        prompt: 'Thể tích hình chóp bằng bao nhiêu?',
        unit: 'cm³',
        expectedAnswer: { value: 72, tolerance: 0 },
      },
    },
    conclude: {
      prompt: 'Một chiếc lều có dạng hình chóp tứ giác đều, cạnh đáy 3 m, chiều cao 2 m.',
      question: {
        id: 'concludeTent',
        type: 'numeric',
        prompt: 'Khoảng không bên trong lều bằng bao nhiêu mét khối?',
        unit: 'm³',
        expectedAnswer: { value: 6, tolerance: 0 },
      },
      explanation:
        'Thể tích hình chóp bằng một phần ba diện tích đáy nhân chiều cao, tức là bằng một phần ba hình hộp cùng đáy, cùng chiều cao: 216 : 3 = 72 cm³. Chiếc lều có thể tích 3 × 3 × 2 : 3 = 6 m³. Lưu ý khi tính diện tích xung quanh: mỗi mặt bên là tam giác có chiều cao là trung đoạn của hình chóp, không phải chiều cao của hình chóp, nên diện tích xung quanh bằng nửa chu vi đáy nhân trung đoạn.',
    },
  },
}

/**
 * Lớp 9 — Trải mặt xung quanh của hình nón.
 *
 * Ý tưởng sư phạm: học sinh hay tưởng tượng ra tam giác hoặc nửa hình tròn. Thấy
 * hình quạt tròn hiện ra, các em suy được cung của quạt chính là chu vi đáy, và
 * công thức πrl không cần học thuộc nữa.
 */
export const CONE_NET_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Trải mặt xung quanh hình nón ra thì được hình gì?',
  description: 'Cắt hình nón dọc theo một đường sinh, trải phẳng và tìm công thức diện tích.',
  grade: 9,
  curriculumRef: 'Toán 9 - Hình nón',
  tags: ['hình nón', 'diện tích xung quanh', 'hình quạt tròn'],
  scene: {
    engine: 'solid3d',
    solid: 'cone',
    dimensions: { radius: 3, height: 4 },
    allowNetAnimation: true,
    showMeasurements: true,
  },
  parameters: [
    UNFOLD,
    size('radius', 'Bán kính đáy r', 1, 5, 3, 0.5),
    size('height', 'Chiều cao h', 1, 8, 4, 0.5),
  ],
  steps: {
    predict: {
      prompt:
        'Hãy tưởng tượng cắt chiếc mũ hình nón dọc theo một đường từ đỉnh xuống vành rồi trải phẳng ra bàn.',
      question: {
        id: 'predictShape',
        type: 'multipleChoice',
        prompt: 'Mặt xung quanh của hình nón trở thành hình gì?',
        options: [
          { id: 'triangle', label: 'Hình tam giác' },
          { id: 'semicircle', label: 'Nửa hình tròn' },
          { id: 'sector', label: 'Hình quạt tròn' },
          { id: 'circle', label: 'Hình tròn' },
        ],
        expectedAnswer: 'sector',
      },
    },
    experiment: {
      prompt:
        'Kéo "Trải hình" tới 100% rồi gấp lại vài lần. Sau đó đổi bán kính đáy và chiều cao, trải lại xem hình quạt rộng ra hay hẹp lại.',
      gate: { type: 'parameterReachedRange', key: 'unfold', min: 95, max: 100 },
    },
    observe: {
      prompt: 'Nhìn lại hình đã trải phẳng. Bán kính của hình quạt chính là đường sinh l của hình nón.',
      question: {
        id: 'observeArc',
        type: 'multipleChoice',
        prompt: 'Cung tròn của hình quạt dài bằng',
        options: [
          { id: 'slant', label: 'Đường sinh của hình nón' },
          { id: 'circumference', label: 'Chu vi đáy' },
          { id: 'diameter', label: 'Đường kính đáy' },
        ],
        expectedAnswer: 'circumference',
      },
    },
    conclude: {
      prompt: 'Dùng điều vừa khám phá để tính, lấy π ≈ 3,14.',
      question: {
        id: 'concludeArea',
        type: 'numeric',
        prompt: 'Hình nón có bán kính đáy 6 cm, đường sinh 10 cm. Diện tích xung quanh bằng bao nhiêu?',
        unit: 'cm²',
        expectedAnswer: { value: 188.4, tolerance: 0.5 },
      },
      explanation:
        'Mặt xung quanh trải ra thành hình quạt tròn có bán kính là đường sinh l và cung dài bằng chu vi đáy 2πr. Diện tích hình quạt bằng nửa độ dài cung nhân bán kính, nên diện tích xung quanh của hình nón là ½ × 2πr × l = πrl. Với r = 6 cm, l = 10 cm: 3,14 × 6 × 10 = 188,4 cm².',
    },
  },
}

/**
 * Lớp 9 — Diện tích mặt cầu.
 *
 * Ý tưởng sư phạm: mặt cầu không trải phẳng được nên học sinh khó hình dung con
 * số 4πr². So diện tích mặt cầu với hình tròn lớn (hình tròn qua tâm) ở nhiều
 * bán kính khác nhau, các em thấy tỉ số luôn là 4.
 */
export const SPHERE_AREA_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Vỏ quả bóng phủ được mấy hình tròn lớn?',
  description: 'So diện tích mặt cầu với diện tích hình tròn đi qua tâm của nó.',
  grade: 9,
  curriculumRef: 'Toán 9 - Hình cầu',
  tags: ['hình cầu', 'diện tích mặt cầu', 'hình không gian'],
  scene: {
    engine: 'solid3d',
    solid: 'sphere',
    dimensions: { radius: 2 },
    // Mặt cầu không trải phẳng được, nên bài này không có hoạt ảnh trải hình.
    allowNetAnimation: false,
    showMeasurements: true,
  },
  parameters: [size('radius', 'Bán kính r', 1, 6, 2)],
  steps: {
    predict: {
      prompt:
        'Cắt đôi quả bóng qua tâm, mặt cắt là một hình tròn lớn có cùng bán kính với quả bóng. Đường viền trên hình là chu vi của hình tròn lớn ấy.',
      question: {
        id: 'predictRatio',
        type: 'multipleChoice',
        prompt: 'Vỏ quả bóng có diện tích gấp mấy lần hình tròn lớn?',
        options: [
          { id: 'two', label: 'Gấp 2 lần, vì có hai nửa quả bóng' },
          { id: 'three', label: 'Gấp 3 lần' },
          { id: 'four', label: 'Gấp 4 lần' },
          { id: 'pi', label: 'Gấp π lần' },
        ],
        expectedAnswer: 'four',
      },
    },
    experiment: {
      prompt:
        'Đổi bán kính r vài lần. Mỗi lần, ghi lại diện tích mặt cầu rồi tự tính diện tích hình tròn lớn πr² để chia thử.',
      gate: { type: 'minInteractions', count: 3 },
    },
    observe: {
      prompt: 'Đặt r = 2 cm. Hình tròn lớn có diện tích π × 2² ≈ 12,57 cm².',
      question: {
        id: 'observeRatio',
        type: 'numeric',
        prompt: 'Diện tích mặt cầu gấp mấy lần diện tích hình tròn lớn?',
        unit: 'lần',
        expectedAnswer: { value: 4, tolerance: 0.05 },
      },
    },
    conclude: {
      prompt: 'Một quả bóng có bán kính 10 cm. Lấy π ≈ 3,14.',
      question: {
        id: 'concludeBall',
        type: 'numeric',
        prompt: 'Cần bao nhiêu xăng-ti-mét vuông da để bọc kín quả bóng?',
        unit: 'cm²',
        expectedAnswer: { value: 1256, tolerance: 1 },
      },
      explanation:
        'Diện tích mặt cầu luôn gấp 4 lần diện tích hình tròn lớn, dù bán kính là bao nhiêu: S = 4πr². Quả bóng bán kính 10 cm cần 4 × 3,14 × 10² = 1256 cm² da.',
    },
  },
}
