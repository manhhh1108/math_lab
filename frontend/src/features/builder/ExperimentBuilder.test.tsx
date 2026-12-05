import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveSession } from '../auth/apiClient.ts'
import { tokenStore } from '../auth/tokenStore.ts'
import { ExperimentBuilder } from './ExperimentBuilder.tsx'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('ExperimentBuilder', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    saveSession({
      accessToken: 'access-1',
      accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      refreshToken: 'refresh-1',
    })
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    tokenStore.clear()
    vi.unstubAllGlobals()
  })

  // Gõ tiêu đề bằng user.paste (một sự kiện) thay cho user.type (mỗi ký tự một
  // sự kiện): mỗi lần đổi tiêu đề, bản xem trước dựng lại cả bài thí nghiệm.
  // Gõ 11 ký tự là 11 lần dựng; lúc máy bận, test vượt 20 giây, bị cắt ngang mà
  // user.type vẫn chạy tiếp và gõ nhầm sang ô của test sau.
  function open() {
    return render(
      <ExperimentBuilder onSaved={vi.fn()} onCancel={vi.fn()} />,
    )
  }

  it('mở ra là đã có một bài hợp lệ, lưu được ngay', async () => {
    open()

    // Không bắt giáo viên sửa một đống lỗi trước khi làm được gì.
    expect(screen.queryByText(/Còn phải sửa trước khi lưu/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Lưu bài mới' })).toBeEnabled()
  })

  it('xem trước hiện đúng tiêu đề vừa gõ', async () => {
    const user = userEvent.setup()
    open()

    const title = screen.getByLabelText('Tiêu đề')
    await user.clear(title)
    await user.paste('Thử hệ số a')

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Thử hệ số a' })).toBeVisible(),
    )
  })

  it('tiêu đề rỗng thì khoá nút Lưu và nói rõ trường nào sai', async () => {
    const user = userEvent.setup()
    open()

    await user.clear(screen.getByLabelText('Tiêu đề'))

    expect(screen.getByRole('button', { name: 'Lưu bài mới' })).toBeDisabled()
    expect(await screen.findByText(/Còn phải sửa trước khi lưu/)).toBeVisible()
    expect(screen.getByText('title', { selector: 'code' })).toBeVisible()
  })

  it('đổi bộ mô phỏng thì giữ lại phần chữ đã soạn', async () => {
    const user = userEvent.setup()
    open()

    const title = screen.getByLabelText('Tiêu đề')
    await user.clear(title)
    await user.paste('Bài của cô Lan')
    await user.selectOptions(screen.getByLabelText('Bộ mô phỏng'), 'probability')

    expect(screen.getByLabelText('Tiêu đề')).toHaveValue('Bài của cô Lan')
    // Cảnh thì phải đổi theo engine.
    expect(screen.getByLabelText('Dụng cụ')).toBeVisible()
  })

  it('lưu bài mới thì gửi đúng spec lên máy chủ', async () => {
    const user = userEvent.setup()
    const onSaved = vi.fn()
    fetchMock.mockResolvedValue(
      json({ id: 'e1', visibility: 'PRIVATE', version: 0, canEdit: true, spec: null }),
    )
    render(<ExperimentBuilder onSaved={onSaved} onCancel={vi.fn()} />)

    const title = screen.getByLabelText('Tiêu đề')
    await user.clear(title)
    await user.paste('Bài mới toanh')
    await user.click(screen.getByRole('button', { name: 'Lưu bài mới' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const [url, init] = fetchMock.mock.calls[0]! as [string, RequestInit]
    expect(url).toBe('/api/experiments')
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body)).spec.title).toBe('Bài mới toanh')
  })

  it('máy chủ từ chối thì hiện lỗi chứ không im lặng', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(json({ detail: 'Em không có quyền tạo bài.' }, 403))
    open()

    await user.click(screen.getByRole('button', { name: 'Lưu bài mới' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Em không có quyền tạo bài.')
  })
})
