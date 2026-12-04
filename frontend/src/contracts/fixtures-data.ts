import type { ExperimentSpec } from './experiment-spec.ts'

/** Lớp 8 — Gieo càng nhiều, tần số càng ổn định. */
export const DICE_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Gieo xúc xắc 10.000 lần',
  description: 'Gieo càng nhiều lần thì tần số tương đối của mỗi mặt thay đổi thế nào?',
  grade: 8,
  curriculumRef: 'Toán 8 - Mối liên hệ giữa xác suất thực nghiệm và xác suất',
  tags: ['xác suất', 'xúc xắc', 'tần số'],
  // Không đặt seed: mỗi em có kết quả riêng, so với bạn mới thấy được quy luật chung.
  scene: {
    engine: 'probability',
    trial: 'die',
    outcomes: ['1', '2', '3', '4', '5', '6'].map((face) => ({ id: `mat${face}`, label: `Mặt ${face}` })),
    maxTrials: 10_000,
    showTheoreticalProbability: true,
  },
  parameters: [],
  steps: {
    predict: {
      prompt: 'Một con xúc xắc cân đối được gieo nhiều lần.',
      question: {
        id: 'predictTrend',
        type: 'multipleChoice',
        prompt: 'Gieo càng nhiều lần thì tần số tương đối của mặt 6 sẽ',
        options: [
          { id: 'exact', label: 'Luôn bằng đúng 1/6' },
          { id: 'near', label: 'Dao động ít dần và gần 1/6' },
          { id: 'grow', label: 'Tăng dần' },
          { id: 'wild', label: 'Lúc nào cũng thay đổi mạnh' },
        ],
        expectedAnswer: 'near',
      },
    },
    experiment: {
      prompt:
        'Gieo 10 lần, 100 lần rồi 1.000 lần. Sau mỗi lượt, ghi lại để so sánh. Chạm vào cột của mặt 6 để xem đường tần số của nó.',
      gate: { type: 'minInteractions', count: 5 },
    },
    observe: {
      prompt: 'Gieo ít nhất 1.000 lần rồi đọc tần số tương đối của mặt 6. Trong sách, số này còn gọi là xác suất thực nghiệm.',
      question: {
        id: 'observeFrequency',
        type: 'numeric',
        prompt: 'Tần số tương đối của mặt 6 gần với bao nhiêu phần trăm?',
        unit: '%',
        expectedAnswer: { value: 16.7, tolerance: 4 },
      },
    },
    conclude: {
      prompt: 'Dùng quy luật vừa tìm được.',
      question: {
        id: 'concludeExpect',
        type: 'numeric',
        prompt: 'Nếu gieo 600 lần, mặt 6 xuất hiện khoảng bao nhiêu lần?',
        unit: 'lần',
        expectedAnswer: { value: 100, tolerance: 0 },
      },
      explanation:
        'Vài lần gieo đầu không nói lên điều gì. Gieo càng nhiều, tần số tương đối càng gần xác suất 1/6, nhưng hiếm khi bằng đúng 1/6.',
    },
  },
}

/** Lớp 7 — Trục đứng không bắt đầu từ 0 làm chênh lệch trông lớn hơn thật. */
export const MISLEADING_CHART_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Biểu đồ đánh lừa mắt',
  description: 'Cùng một số liệu, vì sao hai biểu đồ trông khác hẳn nhau?',
  grade: 7,
  curriculumRef: 'Toán 7 - Thu thập và biểu diễn dữ liệu',
  tags: ['biểu đồ', 'thống kê', 'đọc số liệu'],
  scene: {
    engine: 'statistics',
    dataset: {
      label: 'Giấy vụn thu được (kg)',
      categories: ['Lớp 7A', 'Lớp 7B', 'Lớp 7C'],
      values: [92, 96, 100],
    },
    charts: ['bar'],
    measures: [],
    allowStudentInput: false,
  },
  parameters: [
    {
      kind: 'number',
      key: 'axisStart',
      label: 'Trục đứng bắt đầu từ',
      min: 0,
      max: 90,
      step: 10,
      defaultValue: 0,
      unit: 'kg',
    },
  ],
  steps: {
    predict: {
      prompt: 'Biểu đồ này có trục đứng bắt đầu từ 0. Ta vẽ lại với trục bắt đầu từ 90.',
      question: {
        id: 'predictLook',
        type: 'multipleChoice',
        prompt: 'Chênh lệch giữa các lớp trông sẽ',
        options: [
          { id: 'smaller', label: 'Nhỏ hơn' },
          { id: 'same', label: 'Như cũ, vì số liệu không đổi' },
          { id: 'bigger', label: 'Lớn hơn nhiều' },
        ],
        expectedAnswer: 'bigger',
      },
    },
    experiment: {
      prompt: 'Kéo điểm bắt đầu của trục từ 0 tới 90. Ghi lại vài lần thử để so sánh.',
      gate: { type: 'parameterReachedRange', key: 'axisStart', min: 90, max: 90 },
    },
    observe: {
      prompt: 'Để trục bắt đầu từ 90.',
      question: {
        id: 'observeRatio',
        type: 'numeric',
        prompt: 'Trên hình, cột lớp 7C cao gấp mấy lần cột lớp 7A?',
        unit: 'lần',
        expectedAnswer: { value: 5, tolerance: 0 },
      },
    },
    conclude: {
      prompt: 'Bây giờ chỉ dựa vào số liệu, không dựa vào hình.',
      question: {
        id: 'concludeDifference',
        type: 'numeric',
        prompt: 'Thật ra lớp 7C thu được nhiều hơn lớp 7A bao nhiêu?',
        unit: 'kg',
        expectedAnswer: { value: 8, tolerance: 0 },
      },
      explanation:
        'Lớp 7C chỉ hơn lớp 7A 8 kg, chưa tới một phần mười. Khi đọc biểu đồ cột, hãy nhìn xem trục đứng có bắt đầu từ 0 không.',
    },
  },
}

/**
 * Lớp 6 — Tung đồng xu 10 lần có chắc được 5 sấp 5 ngửa không?
 *
 * Ý tưởng sư phạm: đây là ngộ nhận đầu tiên và dai dẳng nhất về xác suất. Học
 * sinh nghe "khả năng ngửa là một nửa" rồi hiểu thành "cứ 10 lần phải đúng 5
 * lần". Bài này cố tình bắt các em tung **ít** lần trước để thấy kết quả nhảy
 * loạn, rồi mới cho tung nhiều.
 *
 * Khác với bài xúc xắc lớp 8 (nhìn tần số *hội tụ*), ở đây trọng tâm là nhìn
 * thấy sự *dao động* khi số lần thử còn nhỏ.
 */
export const COIN_SPEC: ExperimentSpec = {
  schemaVersion: 1,
  title: 'Tung đồng xu 10 lần có được đúng 5 ngửa không?',
  description:
    'Tung thử nhiều lượt 10 lần, rồi tung thật nhiều, xem kết quả khác nhau thế nào.',
  grade: 6,
  curriculumRef: 'Toán 6 - Xác suất thực nghiệm trong một số trò chơi đơn giản',
  tags: ['xác suất thực nghiệm', 'đồng xu', 'tần số'],
  // Không đặt seed: mỗi em một kết quả, đem so với bạn mới thấy rõ sự dao động.
  scene: {
    engine: 'probability',
    trial: 'coin',
    outcomes: [
      { id: 'sap', label: 'Sấp' },
      { id: 'ngua', label: 'Ngửa' },
    ],
    maxTrials: 1_000,
    showTheoreticalProbability: true,
  },
  parameters: [],
  steps: {
    predict: {
      prompt:
        'Một đồng xu cân đối được tung 10 lần. Cô Lan nói: "Khả năng ra ngửa là một nửa."',
      question: {
        id: 'predictTenTosses',
        type: 'multipleChoice',
        prompt: 'Vậy tung 10 lần thì số lần ra ngửa sẽ',
        options: [
          { id: 'exactly', label: 'Luôn đúng bằng 5' },
          { id: 'around', label: 'Thường quanh 5 nhưng hay khác 5' },
          { id: 'never', label: 'Không bao giờ bằng 5' },
          { id: 'anything', label: 'Số nào từ 0 tới 10 cũng dễ xảy ra như nhau' },
        ],
        expectedAnswer: 'around',
      },
    },
    experiment: {
      prompt:
        'Tung 10 lần, ghi lại số lần ngửa. Làm như vậy ít nhất 5 lượt và so các lượt với nhau. Sau đó tung 1.000 lần một lượt.',
      gate: { type: 'minInteractions', count: 5 },
    },
    observe: {
      prompt: 'Tung một lượt thật dài: 1.000 lần. Tần số tương đối trên hình chính là xác suất thực nghiệm trong sách.',
      question: {
        id: 'observeLongRun',
        type: 'numeric',
        prompt: 'Tần số tương đối của mặt ngửa gần với bao nhiêu phần trăm?',
        unit: '%',
        expectedAnswer: { value: 50, tolerance: 5 },
      },
    },
    conclude: {
      prompt: 'So lại hai điều em vừa thấy: 10 lần tung và 1.000 lần tung.',
      question: {
        id: 'concludeStability',
        type: 'text',
        prompt:
          'Vì sao tung 10 lần thì số lần ngửa hay khác 5, mà tung 1.000 lần lại gần một nửa?',
        maxLength: 500,
        expectedAnswer: {
          keywords: ['ít lần', 'nhiều lần', 'dao động', 'gần', 'một nửa'],
        },
      },
      explanation:
        '"Khả năng một nửa" nói về xu hướng khi tung rất nhiều lần, không hứa hẹn gì cho 10 lần. Tung ít thì kết quả nhảy loạn: 3 ngửa hay 7 ngửa đều khá thường gặp. Tung càng nhiều, tần số tương đối càng bám sát một nửa, nhưng hiếm khi bằng đúng một nửa.',
    },
  },
}
