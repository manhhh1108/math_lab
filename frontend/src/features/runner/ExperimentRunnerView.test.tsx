import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  ExperimentSpecSchema,
  LINEAR_FUNCTION_SPEC,
} from '../../contracts/index.ts'
import { ExperimentRunnerView } from './ExperimentRunnerView.tsx'

const SPEC = ExperimentSpecSchema.parse(LINEAR_FUNCTION_SPEC)

describe('ExperimentRunnerView', () => {
  it('mở ở bước Dự đoán, khoá bảng tham số và khoá nút Tiếp theo', () => {
    render(<ExperimentRunnerView spec={SPEC} />)

    expect(screen.getByRole('heading', { name: SPEC.title })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Tiếp theo' })).toBeDisabled()
    expect(screen.getByRole('slider', { name: /Hệ số góc a/ })).toBeDisabled()
  })

  it('chốt dự đoán thì mở cổng và mở khoá bảng tham số ở bước Thử nghiệm', async () => {
    const user = userEvent.setup()
    render(<ExperimentRunnerView spec={SPEC} />)

    await user.click(
      screen.getByRole('radio', {
        name: 'Đổi thành đi xuống từ trái sang phải',
      }),
    )
    const next = screen.getByRole('button', { name: 'Tiếp theo' })
    expect(next).toBeEnabled()

    await user.click(next)

    expect(screen.getByRole('slider', { name: /Hệ số góc a/ })).toBeEnabled()
    expect(screen.getByTestId('gate-message')).toHaveTextContent(/kéo "Hệ số góc a" tới khoảng/i)
  })

  it('"Đặt lại thí nghiệm" đưa học sinh về lại bước Dự đoán', async () => {
    const user = userEvent.setup()
    render(<ExperimentRunnerView spec={SPEC} />)

    await user.click(screen.getByRole('radio', { name: /đi xuống/ }))
    await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    await user.click(screen.getByRole('button', { name: 'Đặt lại thí nghiệm' }))

    expect(screen.getByRole('slider', { name: /Hệ số góc a/ })).toBeDisabled()
    expect(screen.getByRole('radio', { name: /đi xuống/ })).not.toBeChecked()
  })
})
