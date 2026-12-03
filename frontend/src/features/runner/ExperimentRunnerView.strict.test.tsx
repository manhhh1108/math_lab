import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { describe, expect, it } from 'vitest'
import {
  ExperimentSpecSchema,
  LINEAR_FUNCTION_SPEC,
} from '../../contracts/index.ts'
import { ExperimentRunnerView } from './ExperimentRunnerView.tsx'

const SPEC = ExperimentSpecSchema.parse(LINEAR_FUNCTION_SPEC)

/**
 * `main.tsx` bọc ứng dụng trong `<StrictMode>`, nên React gọi effect theo chu
 * trình **chạy → dọn dẹp → chạy lại** ngay ở lần gắn đầu tiên.
 *
 * Mọi tài nguyên được tạo *ngoài* effect (ví dụ bằng `useMemo`) nhưng lại được
 * giải phóng trong cleanup của effect sẽ bị huỷ mà không được tạo lại. Với
 * `ExperimentRunner`, hậu quả là toàn bộ `Property` bị gỡ listener: học sinh
 * chốt dự đoán nhưng cổng không bao giờ mở, nút "Tiếp theo" khoá vĩnh viễn.
 *
 * Bộ test thường không bắt được vì `render()` của testing-library không bọc
 * StrictMode — lỗi chỉ hiện ra khi chạy ứng dụng thật.
 */
describe('ExperimentRunnerView dưới StrictMode', () => {
  it('chốt dự đoán vẫn mở được cổng sau khi effect bị chạy lại', async () => {
    const user = userEvent.setup()
    render(
      <StrictMode>
        <ExperimentRunnerView spec={SPEC} />
      </StrictMode>,
    )

    await user.click(
      await screen.findByRole('radio', {
        name: 'Đổi thành đi xuống từ trái sang phải',
      }),
    )

    expect(screen.getByRole('button', { name: 'Tiếp theo' })).toBeEnabled()
  })

  it('đi được tới bước Thử nghiệm và mở khoá thanh trượt', async () => {
    const user = userEvent.setup()
    render(
      <StrictMode>
        <ExperimentRunnerView spec={SPEC} />
      </StrictMode>,
    )

    await user.click(await screen.findByRole('radio', { name: /đi xuống/ }))
    await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))

    expect(screen.getByRole('slider', { name: /Hệ số góc a/ })).toBeEnabled()
  })
})
