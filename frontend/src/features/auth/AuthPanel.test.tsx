import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { AuthContext, type AuthState } from './authContext.ts'
import { AuthPanel } from './AuthPanel.tsx'

it('chỉ giáo viên phải nhập và gửi mã giáo viên', async () => {
  const register = vi.fn(async () => {})
  render(
    <AuthContext value={{ status: 'anonymous', register } as unknown as AuthState}>
      <AuthPanel />
    </AuthContext>,
  )
  await userEvent.click(screen.getByRole('button', { name: /Chưa có tài khoản/ }))
  expect(screen.queryByLabelText(/Mã giáo viên/)).toBeNull()

  await userEvent.selectOptions(screen.getByLabelText('Em là'), 'TEACHER')
  await userEvent.type(screen.getByLabelText(/Mã giáo viên/), 'bi-mat')
  await userEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
  expect(register).toHaveBeenCalledWith(expect.objectContaining({ teacherCode: 'bi-mat' }))
})
