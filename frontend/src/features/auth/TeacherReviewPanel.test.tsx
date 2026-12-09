import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { apiFetch } from './apiClient.ts'
import { TeacherReviewPanel } from './TeacherReviewPanel.tsx'

vi.mock('./apiClient.ts', () => ({ apiFetch: vi.fn() }))

it('duyệt và từ chối đúng người, gửi lý do khi từ chối', async () => {
  const user = userEvent.setup()
  vi.mocked(apiFetch).mockResolvedValueOnce([
    { id: 'a', fullName: 'Cô An', email: 'a@example.com', school: 'THCS An Bình' },
    { id: 'b', fullName: 'Thầy Bình', email: 'b@example.com', school: 'THCS Bình An' },
  ]).mockResolvedValue(undefined)
  render(<TeacherReviewPanel />)
  await screen.findByText('THCS An Bình')
  await user.click(within(screen.getByRole('region', { name: 'a@example.com' })).getByRole('button', { name: 'Duyệt' }))
  expect(apiFetch).toHaveBeenCalledWith('/api/admin/teacher-requests/a', {
    method: 'POST', body: JSON.stringify({ approve: true, reason: null }),
  })
  await user.click(screen.getByRole('button', { name: 'Từ chối' }))
  expect(screen.getByRole('button', { name: 'Xác nhận từ chối' })).toBeDisabled()
  await user.type(screen.getByLabelText('Lý do từ chối'), 'Cần xác minh trường')
  await user.click(screen.getByRole('button', { name: 'Xác nhận từ chối' }))
  expect(apiFetch).toHaveBeenCalledWith('/api/admin/teacher-requests/b', {
    method: 'POST', body: JSON.stringify({ approve: false, reason: 'Cần xác minh trường' }),
  })
  expect(await screen.findByText('Không có yêu cầu chờ duyệt.')).toBeVisible()
})
