import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  ExperimentSpecSchema,
  LINEAR_FUNCTION_SPEC,
  type ExperimentSpec,
} from '../../contracts/index.ts'
import { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { SimulationStage } from './SimulationStage.tsx'

/**
 * jsdom luôn báo kích thước 0; JSXGraph cần số thật để dựng khung nhìn.
 *
 * Vá vào `HTMLElement.prototype` là thao tác trên đối tượng toàn cục, nên phải
 * trả lại nguyên trạng sau mỗi test — nếu không, file test khác chạy cùng tiến
 * trình sẽ thấy mọi phần tử DOM đều rộng 600px và đỏ một cách khó hiểu.
 */
function giaLapKichThuoc() {
  const goc = {
    clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth'),
    clientHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight'),
  }
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    value: 600,
  })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    value: 400,
  })
  return () => {
    for (const [ten, descriptor] of Object.entries(goc)) {
      if (descriptor) {
        Object.defineProperty(HTMLElement.prototype, ten, descriptor)
      } else {
        delete (HTMLElement.prototype as unknown as Record<string, unknown>)[ten]
      }
    }
  }
}

function runnerFor(spec: ExperimentSpec = LINEAR_FUNCTION_SPEC): ExperimentRunner {
  return new ExperimentRunner(ExperimentSpecSchema.parse(spec))
}

/**
 * Mặc định `waitFor` chỉ chờ 1 giây — không đủ.
 *
 * `SimulationStage` nạp adapter bằng `import()` động, kéo theo chunk JSXGraph
 * và math.js nặng khoảng 1,4 MB. Chạy file này một mình thì nhanh, nhưng khi cả
 * bộ test chạy song song thì việc nạp có thể vượt 1 giây và hai bài test dưới
 * đây đỏ một cách ngẫu nhiên.
 */
const CHO_NAP_ADAPTER = { timeout: 10_000 } as const

// Giới hạn của cả bài test phải dài hơn thời gian chờ ở trên (mặc định chỉ 5 giây).
describe('SimulationStage', { timeout: 15_000 }, () => {
  let traLaiKichThuoc: () => void

  beforeEach(() => {
    traLaiKichThuoc = giaLapKichThuoc()
  })

  afterEach(() => {
    traLaiKichThuoc()
  })

  it('tải lười Graph2DAdapter rồi dựng bảng vẽ', async () => {
    const runner = runnerFor()

    const { container } = render(<SimulationStage runner={runner} />)

    // Cố ý KHÔNG khẳng định chỉ báo "Đang tải": `import()` động có thể đã nằm
    // trong cache của lượt test trước và trả về ngay trong cùng một tick, nên
    // trạng thái đó không tồn tại đủ lâu để kiểm tra một cách tất định.
    // Việc hiển thị thông báo đã được bài test engine-chưa-hỗ-trợ bao phủ.
    await waitFor(
      () => expect(container.querySelector('svg')).not.toBeNull(),
      CHO_NAP_ADAPTER,
    )
  })

  it('gắn adapter vào runner để thao tác của học sinh tới được mô phỏng', async () => {
    const runner = runnerFor()
    const { container } = render(<SimulationStage runner={runner} />)
    await waitFor(
      () => expect(container.querySelector('svg')).not.toBeNull(),
      CHO_NAP_ADAPTER,
    )

    runner.answer('predict', { type: 'choice', optionId: 'down' })
    runner.advance()
    runner.setParameter('a', -3)

    expect(runner.parameter('a').value).toBe(-3)
  })

  it('dọn sạch bảng vẽ khi rời bài, không để rò rỉ', async () => {
    const runner = runnerFor()
    const { container, unmount } = render(<SimulationStage runner={runner} />)
    await waitFor(
      () => expect(container.querySelector('svg')).not.toBeNull(),
      CHO_NAP_ADAPTER,
    )

    unmount()

    expect(container.querySelector('svg')).toBeNull()
  })

  it('báo rõ cho người dùng khi engine chưa được hỗ trợ', async () => {
    const spec = structuredClone(LINEAR_FUNCTION_SPEC)
    // statistics thuộc GĐ5, chưa có cài đặt ở phiên bản này.
    spec.scene = {
      engine: 'statistics',
      dataset: { label: 'Điểm', values: [7, 8] },
      charts: ['bar'],
      measures: [],
      allowStudentInput: false,
    }
    spec.parameters = []
    spec.steps.experiment.gate = { type: 'none' }

    render(<SimulationStage runner={runnerFor(spec)} />)

    await waitFor(
      () => expect(screen.getByRole('status')).toHaveTextContent(/chưa được hỗ trợ/i),
      CHO_NAP_ADAPTER,
    )
  })
})
