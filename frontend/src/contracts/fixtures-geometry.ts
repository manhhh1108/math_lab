import type { ExperimentSpec } from './experiment-spec.ts'

/**
 * Lớp 7 — Tổng ba góc của một tam giác.
 *
 * Ý tưởng sư phạm: nhiều em tin rằng tam giác to hơn thì tổng góc lớn hơn. Ba số
 * đo góc thay đổi liên tục khi kéo, còn tổng của chúng thì đứng yên.
 */
export const TRIANGLE_ANGLE_SUM_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Tổng ba góc của tam giác có thay đổi không?',
  description: 'Kéo các đỉnh để biến đổi tam giác và theo dõi tổng ba góc.',
  grade: 7,
  curriculumRef: 'Toán 7 - Tổng các góc của một tam giác',
  tags: ['tam giác', 'góc', 'hình học phẳng'],
  scene: {
    engine: 'geometry2d',
    viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
    showGrid: true,
    snapToGrid: false,
    construction: [
      { id: 'A', type: 'point', inputs: [], options: { x: -1, y: 2.5 }, locked: false },
      { id: 'B', type: 'point', inputs: [], options: { x: -4, y: -2 }, locked: false },
      { id: 'C', type: 'point', inputs: [], options: { x: 4, y: -2 }, locked: false },
      { id: 'ABC', type: 'polygon', inputs: ['A', 'B', 'C'], options: {}, locked: false },
      { id: 'gocA', type: 'angle', inputs: ['B', 'A', 'C'], options: {}, locked: false },
      { id: 'gocB', type: 'angle', inputs: ['A', 'B', 'C'], options: {}, locked: false },
      { id: 'gocC', type: 'angle', inputs: ['A', 'C', 'B'], options: {}, locked: false },
      {
        id: 'tong',
        type: 'sum',
        inputs: ['gocA', 'gocB', 'gocC'],
        options: { x: -5.5, y: 3.5 },
        label: 'Tổng ba góc',
        locked: false,
      },
    ],
  },
  parameters: [],
  steps: {
    predict: {
      prompt: 'Chưa kéo hình, hãy dự đoán trước.',
      question: {
        id: 'predictSum',
        type: 'multipleChoice',
        prompt: 'Khi kéo đỉnh A ra xa để tam giác to hơn, tổng ba góc sẽ',
        options: [
          { id: 'increase', label: 'Tăng lên' },
          { id: 'decrease', label: 'Giảm đi' },
          { id: 'same', label: 'Không đổi' },
          { id: 'depends', label: 'Lúc tăng lúc giảm' },
        ],
        expectedAnswer: 'same',
      },
    },
    experiment: {
      prompt:
        'Kéo các đỉnh A, B, C để tạo tam giác nhọn, tam giác vuông rồi tam giác tù. Theo dõi từng góc và tổng của chúng.',
      gate: { type: 'minInteractions', count: 3 },
    },
    observe: {
      prompt:
        'Ghi lại điều em thấy. Số đo từng góc được làm tròn tới 0,1° nên khi tự cộng có thể lệch một chút.',
      question: {
        id: 'observeSum',
        type: 'numeric',
        prompt: 'Tổng ba góc bằng bao nhiêu độ?',
        unit: '°',
        expectedAnswer: { value: 180, tolerance: 0.5 },
      },
    },
    conclude: {
      prompt: 'Hãy phát biểu điều em vừa khám phá.',
      question: {
        id: 'concludeSum',
        type: 'text',
        prompt: 'Tổng ba góc của một tam giác bất kỳ có tính chất gì?',
        maxLength: 500,
        expectedAnswer: { keywords: ['180', 'không đổi', 'luôn'] },
      },
      explanation:
        'Tổng ba góc của mọi tam giác bằng 180°. Muốn chứng minh, hãy kẻ qua A đường thẳng song song với BC: hai góc so le trong cùng với góc A ghép thành một góc bẹt.',
    },
  },
}

/**
 * Lớp 8 — Đường trung bình của tam giác.
 *
 * Bật hút lưới để học sinh đặt được BC đúng bằng một số chẵn rồi đối chiếu MN.
 */
export const MIDLINE_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Đường trung bình của tam giác',
  description: 'So sánh đoạn nối hai trung điểm với cạnh thứ ba của tam giác.',
  grade: 8,
  curriculumRef: 'Toán 8 - Đường trung bình của tam giác',
  tags: ['tam giác', 'trung điểm', 'song song'],
  scene: {
    engine: 'geometry2d',
    viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
    showGrid: true,
    snapToGrid: true,
    construction: [
      { id: 'A', type: 'point', inputs: [], options: { x: -1, y: 3 }, locked: false },
      { id: 'B', type: 'point', inputs: [], options: { x: -3, y: -2 }, locked: false },
      { id: 'C', type: 'point', inputs: [], options: { x: 3, y: -2 }, locked: false },
      { id: 'ABC', type: 'polygon', inputs: ['A', 'B', 'C'], options: {}, locked: false },
      { id: 'M', type: 'midpoint', inputs: ['A', 'B'], options: {}, locked: false },
      { id: 'N', type: 'midpoint', inputs: ['A', 'C'], options: {}, locked: false },
      { id: 'MN', type: 'segment', inputs: ['M', 'N'], options: {}, locked: false },
      {
        id: 'doDaiMN',
        type: 'distance',
        inputs: ['M', 'N'],
        options: {},
        label: 'MN',
        locked: false,
      },
      {
        id: 'doDaiBC',
        type: 'distance',
        inputs: ['B', 'C'],
        options: {},
        label: 'BC',
        locked: false,
      },
      { id: 'gocM', type: 'angle', inputs: ['A', 'M', 'N'], options: {}, locked: false },
      { id: 'gocB', type: 'angle', inputs: ['A', 'B', 'C'], options: {}, locked: false },
    ],
  },
  parameters: [],
  steps: {
    predict: {
      prompt: 'M là trung điểm của AB, N là trung điểm của AC. Hãy dự đoán trước khi đo.',
      question: {
        id: 'predictRatio',
        type: 'multipleChoice',
        prompt: 'Độ dài MN so với BC thì',
        options: [
          { id: 'third', label: 'Bằng một phần ba' },
          { id: 'half', label: 'Bằng một nửa' },
          { id: 'equal', label: 'Bằng nhau' },
          { id: 'depends', label: 'Tuỳ hình dạng tam giác' },
        ],
        expectedAnswer: 'half',
      },
    },
    experiment: {
      prompt:
        'Kéo các đỉnh A, B, C. So sánh MN với BC, và so sánh góc tại M với góc tại B.',
      gate: { type: 'minInteractions', count: 3 },
    },
    observe: {
      prompt: 'Kéo B và C sao cho BC = 8 rồi đọc độ dài MN.',
      question: {
        id: 'observeMN',
        type: 'numeric',
        prompt: 'Khi BC = 8 thì MN bằng bao nhiêu?',
        expectedAnswer: { value: 4, tolerance: 0.05 },
      },
    },
    conclude: {
      prompt: 'Hãy phát biểu điều em vừa khám phá.',
      question: {
        id: 'concludeMidline',
        type: 'text',
        prompt: 'Đoạn MN có quan hệ gì với cạnh BC về phương và độ dài?',
        maxLength: 500,
        expectedAnswer: { keywords: ['song song', 'một nửa'] },
      },
      explanation:
        'Đường trung bình của tam giác song song với cạnh thứ ba và bằng nửa cạnh ấy. Góc tại M luôn bằng góc tại B, hai góc này ở vị trí đồng vị nên MN song song với BC.',
    },
  },
}

/**
 * Lớp 6 — Cùng chu vi thì diện tích có bằng nhau không?
 *
 * Ý tưởng sư phạm: học sinh lớp 6 vừa học hai công thức chu vi và diện tích
 * hình chữ nhật cùng lúc, nên rất hay gộp hai đại lượng làm một: "chu vi bằng
 * nhau thì diện tích cũng bằng nhau". Cho các em tự kéo các đỉnh trên lưới ô
 * vuông, giữ chu vi 20 cm mà diện tích chạy từ 9 cm² tới 25 cm², là phản ví dụ
 * không thể chối cãi.
 *
 * Hình được dựng từ bốn đỉnh tự do trên lưới chứ không ràng buộc cứng thành
 * hình chữ nhật: "vẽ hình chữ nhật trên lưới ô vuông" đúng là kỹ năng của lớp 6,
 * và việc tự giữ cho hình vuông góc cũng là một phần bài học.
 */
export const SAME_PERIMETER_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Cùng chu vi 20 cm, diện tích có bằng nhau không?',
  description:
    'Kéo các đỉnh trên lưới ô vuông để tạo nhiều hình chữ nhật cùng chu vi.',
  grade: 6,
  curriculumRef: 'Toán 6 - Chu vi và diện tích hình chữ nhật, hình vuông',
  tags: ['chu vi', 'diện tích', 'hình chữ nhật'],
  scene: {
    engine: 'geometry2d',
    viewport: { xMin: -1, xMax: 11, yMin: -1, yMax: 8 },
    showGrid: true,
    // Hút về mắt lưới: học sinh đọc được số đo nguyên, dễ cộng nhẩm chu vi.
    snapToGrid: true,
    construction: [
      { id: 'A', type: 'point', inputs: [], options: { x: 1, y: 1 }, locked: false },
      { id: 'B', type: 'point', inputs: [], options: { x: 7, y: 1 }, locked: false },
      { id: 'C', type: 'point', inputs: [], options: { x: 7, y: 5 }, locked: false },
      { id: 'D', type: 'point', inputs: [], options: { x: 1, y: 5 }, locked: false },
      { id: 'ABCD', type: 'polygon', inputs: ['A', 'B', 'C', 'D'], options: {}, locked: false },
      { id: 'AB', type: 'distance', inputs: ['A', 'B'], options: {}, label: 'AB', locked: false },
      { id: 'BC', type: 'distance', inputs: ['B', 'C'], options: {}, label: 'BC', locked: false },
      { id: 'CD', type: 'distance', inputs: ['C', 'D'], options: {}, label: 'CD', locked: false },
      { id: 'DA', type: 'distance', inputs: ['D', 'A'], options: {}, label: 'DA', locked: false },
      {
        id: 'chuVi',
        type: 'sum',
        inputs: ['AB', 'BC', 'CD', 'DA'],
        options: { x: 0, y: 7.4 },
        label: 'Chu vi',
        locked: false,
      },
      {
        id: 'dienTich',
        type: 'area',
        inputs: ['ABCD'],
        options: { x: 0, y: 6.6 },
        label: 'Diện tích',
        locked: false,
      },
    ],
  },
  parameters: [],
  steps: {
    predict: {
      prompt:
        'Trên hình là một hình chữ nhật 6 cm × 4 cm, chu vi 20 cm. Bạn Nam vẽ một hình chữ nhật khác cũng có chu vi đúng 20 cm.',
      question: {
        id: 'predictArea',
        type: 'multipleChoice',
        prompt: 'Diện tích hình của bạn Nam so với hình trên sẽ',
        options: [
          { id: 'equal', label: 'Luôn bằng nhau, vì chu vi bằng nhau' },
          { id: 'differ', label: 'Có thể khác nhau' },
          { id: 'bigger', label: 'Luôn lớn hơn' },
          { id: 'smaller', label: 'Luôn nhỏ hơn' },
        ],
        expectedAnswer: 'differ',
      },
    },
    experiment: {
      prompt:
        'Kéo các đỉnh trên lưới để tạo những hình chữ nhật khác nhau. Mỗi lần kéo, nhìn ô "Chu vi": hãy cố giữ nó bằng 20 cm, rồi ghi lại diện tích. Thử ít nhất 6 hình.',
      gate: { type: 'minInteractions', count: 6 },
    },
    observe: {
      prompt:
        'Trong tất cả hình chữ nhật có chu vi 20 cm mà em vẽ được trên lưới, hãy tìm hình có diện tích lớn nhất.',
      question: {
        id: 'observeMaxArea',
        type: 'numeric',
        prompt: 'Diện tích lớn nhất em tìm được bằng bao nhiêu?',
        unit: 'cm²',
        expectedAnswer: { value: 25, tolerance: 0 },
      },
    },
    conclude: {
      prompt: 'Nhìn lại hình cho diện tích lớn nhất ấy.',
      question: {
        id: 'concludeShape',
        type: 'text',
        prompt:
          'Hình chữ nhật có chu vi 20 cm mà diện tích lớn nhất là hình gì, mỗi cạnh của nó dài bao nhiêu xăng-ti-mét?',
        maxLength: 500,
        expectedAnswer: { keywords: ['hình vuông', 'vuông', '5'] },
      },
      explanation:
        'Cùng chu vi 20 cm nhưng diện tích thay đổi hẳn: hình 9 cm × 1 cm chỉ có 9 cm², còn hình 5 cm × 5 cm được tới 25 cm². Chu vi đo đường bao quanh, diện tích đo phần mặt bên trong — hai đại lượng khác nhau, biết cái này không suy ra được cái kia. Hai cạnh càng gần bằng nhau thì diện tích càng lớn, và lớn nhất khi hình chữ nhật trở thành hình vuông.',
    },
  },
}

const fixed = { options: {}, locked: false } as const

/**
 * Lớp 6 — Diện tích hình bình hành.
 *
 * Ý tưởng sư phạm: học sinh hay lấy tích hai cạnh kề làm diện tích, như với hình
 * chữ nhật. Kéo D theo hàng ngang thì cạnh AD dài ra thấy rõ mà diện tích đứng
 * yên, vì đáy và chiều cao không đổi.
 *
 * A, B bị khoá để đáy luôn dài 5 cm. C không kéo được: nó là giao của hai đường
 * song song nên ABCD luôn là hình bình hành, học sinh không phải tự giữ hình.
 *
 * Chiều cao hạ từ C chứ không từ D: nhãn số đo của một đoạn nằm ở trung điểm của
 * nó, hạ từ D thì nhãn DK đè lên nhãn AD. Nhãn diện tích ghi ngắn là S để không
 * chạm nhãn AD trên màn hình điện thoại.
 */
export const PARALLELOGRAM_AREA_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Cạnh bên dài ra, diện tích hình bình hành có tăng không?',
  description: 'Kéo đỉnh D để làm nghiêng hình bình hành và theo dõi diện tích.',
  grade: 6,
  curriculumRef: 'Toán 6 - Chu vi và diện tích hình bình hành',
  tags: ['hình bình hành', 'diện tích', 'chiều cao'],
  scene: {
    engine: 'geometry2d',
    viewport: { xMin: -1, xMax: 11, yMin: -1, yMax: 8 },
    showGrid: true,
    // Hút về mắt lưới: chiều cao luôn là số nguyên, học sinh nhân nhẩm được.
    snapToGrid: true,
    construction: [
      { id: 'A', type: 'point', inputs: [], options: { x: 1, y: 1 }, locked: true },
      { id: 'B', type: 'point', inputs: [], options: { x: 6, y: 1 }, locked: true },
      { id: 'D', type: 'point', inputs: [], options: { x: 2, y: 5 }, locked: false },
      { id: 'day', type: 'line', inputs: ['A', 'B'], ...fixed },
      { id: 'canhAD', type: 'segment', inputs: ['A', 'D'], ...fixed },
      { id: 'tren', type: 'parallel', inputs: ['day', 'D'], ...fixed },
      { id: 'ben', type: 'parallel', inputs: ['canhAD', 'B'], ...fixed },
      { id: 'C', type: 'intersection', inputs: ['tren', 'ben'], ...fixed },
      { id: 'ABCD', type: 'polygon', inputs: ['A', 'B', 'C', 'D'], ...fixed },
      { id: 'cao', type: 'perpendicular', inputs: ['day', 'C'], ...fixed },
      { id: 'H', type: 'intersection', inputs: ['day', 'cao'], ...fixed },
      { id: 'doDaiAB', type: 'distance', inputs: ['A', 'B'], label: 'AB', ...fixed },
      { id: 'doDaiAD', type: 'distance', inputs: ['A', 'D'], label: 'AD', ...fixed },
      { id: 'doDaiCH', type: 'distance', inputs: ['C', 'H'], label: 'CH', ...fixed },
      {
        id: 'dienTich',
        type: 'area',
        inputs: ['ABCD'],
        options: { x: 0, y: 7.2 },
        label: 'S',
        locked: false,
      },
    ],
  },
  parameters: [],
  steps: {
    predict: {
      prompt:
        'Hình bình hành ABCD có đáy AB = 5 cm và chiều cao CH = 4 cm. Ta kéo đỉnh D sang phải theo hàng ngang của lưới: cạnh AD dài ra, hình nghiêng đi, còn chiều cao vẫn là 4 cm.',
      question: {
        id: 'predictArea',
        type: 'multipleChoice',
        prompt: 'Diện tích hình bình hành sẽ',
        options: [
          { id: 'bigger', label: 'Tăng lên, vì cạnh AD dài ra' },
          { id: 'smaller', label: 'Giảm đi, vì hình bị ép dẹp' },
          { id: 'same', label: 'Không đổi' },
        ],
        expectedAnswer: 'same',
      },
    },
    experiment: {
      prompt:
        'Kéo D sang trái, sang phải trên cùng một hàng ngang và theo dõi diện tích. Sau đó kéo D lên cao hoặc xuống thấp để đổi chiều cao. Số S trên hình là diện tích (cm²). Mỗi lần, ghi lại AD, CH và S.',
      gate: { type: 'minInteractions', count: 4 },
    },
    observe: {
      prompt: 'Kéo D sao cho chiều cao CH = 3 cm.',
      question: {
        id: 'observeArea',
        type: 'numeric',
        prompt: 'Diện tích hình bình hành bằng bao nhiêu?',
        unit: 'cm²',
        expectedAnswer: { value: 15, tolerance: 0 },
      },
    },
    conclude: {
      prompt:
        'Một mảnh vườn hình bình hành có hai cạnh dài 8 m và 5 m. Chiều cao ứng với cạnh 8 m là 4 m.',
      question: {
        id: 'concludeGarden',
        type: 'numeric',
        prompt: 'Diện tích mảnh vườn bằng bao nhiêu?',
        unit: 'm²',
        expectedAnswer: { value: 32, tolerance: 0 },
      },
      explanation:
        'Diện tích hình bình hành bằng độ dài đáy nhân với chiều cao tương ứng, không phải tích hai cạnh kề. Khi D chạy ngang, đáy và chiều cao giữ nguyên nên diện tích không đổi dù cạnh AD dài ra. Cắt hình tam giác ở một đầu rồi ghép sang đầu kia, ta được hình chữ nhật có cùng đáy và chiều cao. Mảnh vườn có diện tích 8 × 4 = 32 m², không phải 8 × 5 = 40 m².',
    },
  },
}

/**
 * Lớp 9 — Góc nội tiếp và góc ở tâm.
 *
 * Ý tưởng sư phạm: học sinh thường nghĩ đỉnh càng gần dây cung thì góc càng lớn.
 * Kéo M dọc cung lớn AB thì số đo góc đứng yên; chỉ khi đổi cung nó mới đổi.
 */
export const INSCRIBED_ANGLE_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Góc nội tiếp có đổi khi đỉnh chạy trên đường tròn không?',
  description: 'Kéo đỉnh M trên đường tròn và so sánh góc nội tiếp với góc ở tâm.',
  grade: 9,
  curriculumRef: 'Toán 9 - Góc ở tâm, góc nội tiếp',
  tags: ['đường tròn', 'góc nội tiếp', 'góc ở tâm'],
  scene: {
    engine: 'geometry2d',
    viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
    showGrid: false,
    snapToGrid: false,
    construction: [
      { id: 'O', type: 'point', inputs: [], options: { x: 0, y: 0 }, locked: true },
      { id: 'c', type: 'circle', inputs: ['O'], options: { radius: 3 }, locked: false },
      { id: 'A', type: 'pointOn', inputs: ['c'], options: { x: -2.6, y: -1.5 }, locked: false },
      { id: 'B', type: 'pointOn', inputs: ['c'], options: { x: 2.6, y: -1.5 }, locked: false },
      { id: 'M', type: 'pointOn', inputs: ['c'], options: { x: 0.8, y: 2.9 }, locked: false },
      { id: 'MA', type: 'segment', inputs: ['M', 'A'], ...fixed },
      { id: 'MB', type: 'segment', inputs: ['M', 'B'], ...fixed },
      { id: 'OA', type: 'segment', inputs: ['O', 'A'], ...fixed },
      { id: 'OB', type: 'segment', inputs: ['O', 'B'], ...fixed },
      { id: 'gocM', type: 'angle', inputs: ['A', 'M', 'B'], label: 'AMB', ...fixed },
      { id: 'gocO', type: 'angle', inputs: ['A', 'O', 'B'], label: 'AOB', ...fixed },
    ],
  },
  parameters: [],
  steps: {
    predict: {
      prompt: 'A, B, M nằm trên đường tròn tâm O. Ta kéo M chạy dọc cung lớn AB.',
      question: {
        id: 'predictAngle',
        type: 'multipleChoice',
        prompt: 'Số đo góc AMB sẽ',
        options: [
          { id: 'middle', label: 'Lớn nhất khi M ở chính giữa cung' },
          { id: 'near', label: 'Càng gần A thì càng nhỏ' },
          { id: 'same', label: 'Không đổi' },
        ],
        expectedAnswer: 'same',
      },
    },
    experiment: {
      prompt:
        'Kéo M dọc cung lớn AB và theo dõi góc AMB. Sau đó kéo B để đổi cung AB; mỗi lần, ghi lại hai góc để so sánh.',
      gate: { type: 'minInteractions', count: 4 },
    },
    observe: {
      prompt: 'Kéo B sao cho góc ở tâm AOB bằng 90°, để M trên cung lớn AB.',
      question: {
        id: 'observeHalf',
        type: 'numeric',
        prompt: 'Góc nội tiếp AMB bằng bao nhiêu độ?',
        unit: '°',
        expectedAnswer: { value: 45, tolerance: 1 },
      },
    },
    conclude: {
      prompt: 'Dùng quy luật vừa tìm được.',
      question: {
        id: 'concludeDiameter',
        type: 'numeric',
        prompt: 'Nếu AB là đường kính thì góc nội tiếp AMB bằng bao nhiêu độ?',
        unit: '°',
        expectedAnswer: { value: 90, tolerance: 0 },
      },
      explanation:
        'Góc nội tiếp bằng nửa góc ở tâm cùng chắn một cung, nên các góc nội tiếp cùng chắn một cung thì bằng nhau. Góc nội tiếp chắn nửa đường tròn là góc vuông. Khi M sang cung nhỏ AB, góc AMB chắn cung còn lại nên số đo của nó thay đổi.',
    },
  },
}

/**
 * Lớp 9 — Tỉ số lượng giác của góc nhọn.
 *
 * Ý tưởng sư phạm: sin là tính chất của góc, không phải của tam giác. B trượt
 * trên một tia cố định nên tam giác to nhỏ tuỳ ý mà tỉ số BC : AB đứng yên.
 */
export const SINE_RATIO_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'sin của một góc có phụ thuộc vào kích thước tam giác không?',
  description: 'Phóng to tam giác vuông và theo dõi tỉ số cạnh đối trên cạnh huyền.',
  grade: 9,
  curriculumRef: 'Toán 9 - Tỉ số lượng giác của góc nhọn',
  tags: ['tỉ số lượng giác', 'tam giác vuông', 'sin'],
  scene: {
    engine: 'geometry2d',
    viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 5 },
    showGrid: true,
    snapToGrid: false,
    construction: [
      { id: 'A', type: 'point', inputs: [], options: { x: -5, y: -3 }, locked: true },
      { id: 'P', type: 'point', inputs: [], options: { x: 5, y: -3 }, locked: true },
      { id: 'D', type: 'point', inputs: [], options: { x: 4.6, y: 4.2 }, locked: false },
      { id: 'day', type: 'line', inputs: ['A', 'P'], ...fixed },
      { id: 'tia', type: 'line', inputs: ['A', 'D'], ...fixed },
      { id: 'B', type: 'pointOn', inputs: ['tia'], options: { x: 1, y: 1.5 }, locked: false },
      { id: 'cao', type: 'perpendicular', inputs: ['day', 'B'], ...fixed },
      { id: 'C', type: 'intersection', inputs: ['day', 'cao'], ...fixed },
      { id: 'ABC', type: 'polygon', inputs: ['A', 'B', 'C'], ...fixed },
      { id: 'doi', type: 'distance', inputs: ['B', 'C'], label: 'BC', ...fixed },
      { id: 'huyen', type: 'distance', inputs: ['A', 'B'], label: 'AB', ...fixed },
      { id: 'gocA', type: 'angle', inputs: ['C', 'A', 'B'], label: 'A', ...fixed },
      {
        id: 'sin',
        type: 'ratio',
        inputs: ['doi', 'huyen'],
        options: { x: -5.6, y: 4.4 },
        label: 'BC : AB',
        locked: false,
      },
    ],
  },
  parameters: [],
  steps: {
    predict: {
      prompt:
        'Tam giác ABC vuông tại C. Ta kéo B ra xa A dọc theo tia AD: tam giác to lên nhưng góc A giữ nguyên.',
      question: {
        id: 'predictRatio',
        type: 'multipleChoice',
        prompt: 'Tỉ số BC : AB sẽ',
        options: [
          { id: 'bigger', label: 'Tăng lên' },
          { id: 'smaller', label: 'Giảm đi' },
          { id: 'same', label: 'Không đổi' },
        ],
        expectedAnswer: 'same',
      },
    },
    experiment: {
      prompt:
        'Kéo B dọc tia AD và ghi lại vài lần thử. Sau đó kéo D để đổi góc A rồi thử lại.',
      gate: { type: 'minInteractions', count: 4 },
    },
    observe: {
      prompt: 'Kéo D sao cho góc A bằng 30°.',
      question: {
        id: 'observeSine',
        type: 'numeric',
        prompt: 'Tỉ số BC : AB bằng bao nhiêu?',
        expectedAnswer: { value: 0.5, tolerance: 0.02 },
      },
    },
    conclude: {
      prompt: 'Một con dốc dài 10 m, nghiêng 30° so với mặt đất.',
      question: {
        id: 'concludeSlope',
        type: 'numeric',
        prompt: 'Đỉnh dốc cao hơn chân dốc bao nhiêu mét?',
        unit: 'm',
        expectedAnswer: { value: 5, tolerance: 0 },
      },
      explanation:
        'Các tam giác vuông có cùng một góc nhọn thì đồng dạng, nên tỉ số cạnh đối trên cạnh huyền chỉ phụ thuộc vào góc đó. Tỉ số này gọi là sin của góc. sin 30° = 0,5.',
    },
  },
}
