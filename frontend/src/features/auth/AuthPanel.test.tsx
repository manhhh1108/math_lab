import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { AuthContext, type AuthState } from './authContext.ts'
import { AuthPanel } from './AuthPanel.tsx'

it('chỉ giáo viên phải nhập và gửi tên trường', async () => {
  const register = vi.fn(async () => {})
  render(
    <AuthContext value={{ status: 'anonymous', register } as unknown as AuthState}>
      <AuthPanel />
    </AuthContext>,
  )
  await userEvent.click(screen.getByRole('button', { name: /Chưa có tài khoản/ }))
  expect(screen.queryByLabelText(/Tên trường/)).toBeNull()

  await userEvent.selectOptions(screen.getByLabelText('Em là'), 'TEACHER')
  await userEvent.type(screen.getByLabelText(/Tên trường/), 'Trường THCS')
  await userEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
  expect(register).toHaveBeenCalledWith(expect.objectContaining({ school: 'Trường THCS' }))
})
