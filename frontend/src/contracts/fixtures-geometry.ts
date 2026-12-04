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
          'Hình chữ nhật có chu vi 20 cm mà diện tích lớn nhất là hình gì, hai cạnh của nó dài bao nhiêu?',
        maxLength: 500,
        expectedAnswer: { keywords: ['hình vuông', 'vuông', '5'] },
      },
      explanation:
        'Cùng chu vi 20 cm nhưng diện tích thay đổi hẳn: hình 9 cm × 1 cm chỉ có 9 cm², còn hình 5 cm × 5 cm được tới 25 cm². Chu vi đo đường bao quanh, diện tích đo phần mặt bên trong — hai đại lượng khác nhau, biết cái này không suy ra được cái kia. Hai cạnh càng gần bằng nhau thì diện tích càng lớn, và lớn nhất khi hình chữ nhật trở thành hình vuông.',
    },
  },
}
