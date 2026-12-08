import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setSessionExpiredHandler } from './apiClient.ts'
import { AuthPanel } from './AuthPanel.tsx'
import { AuthProvider } from './AuthProvider.tsx'
import { useAuth } from './authContext.ts'
import { tokenStore } from './tokenStore.ts'

function tokenResponse(role: 'TEACHER' | 'STUDENT' = 'TEACHER') {
  return {
    accessToken: 'access-1',
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    refreshToken: 'refresh-1',
    user: {
      id: '11111111-1111-1111-1111-111111111111',
      email: 'co.lan@thcs.edu.vn',
      fullName: 'Nguyễn Thị Lan',
      role,
    },
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function Probe() {
  const { status, user } = useAuth()
  return (
    <output data-testid="probe">
      {status}:{user?.fullName ?? '-'}
    </output>
  )
}

describe('AuthProvider', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    tokenStore.clear()
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    setSessionExpiredHandler(null)
    tokenStore.clear()
    vi.unstubAllGlobals()
  })

  it('khởi đầu là khách khi máy chưa lưu phiên nào', async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent('anonymous:-'),
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('phục hồi phiên cũ khi mở lại trang', async () => {
    tokenStore.save({
      accessToken: 'cu',
      accessTokenExpiresAt: new Date(Date.now() - 1000).toISOString(),
      refreshToken: 'refresh-cu',
    })
    fetchMock
      .mockResolvedValueOnce(json(tokenResponse()))
      .mockResolvedValueOnce(json(tokenResponse().user))

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent(
        'authenticated:Nguyễn Thị Lan',
      ),
    )
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/auth/refresh')
  })

  it('refresh token đã bị thu hồi thì về trạng thái khách', async () => {
    tokenStore.save({
      accessToken: 'cu',
      accessTokenExpiresAt: new Date(Date.now() - 1000).toISOString(),
      refreshToken: 'refresh-da-thu-hoi',
    })
    fetchMock.mockResolvedValue(json({ detail: 'Phiên hết hiệu lực.' }, 401))

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent('anonymous:-'),
    )
    expect(tokenStore.getRefreshToken()).toBeNull()
  })

  it('đăng nhập xong thì lưu phiên và cập nhật người dùng', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(json(tokenResponse()))

    render(
      <AuthProvider>
        <Probe />
        <AuthPanel />
      </AuthProvider>,
    )
    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent('anonymous'),
    )

    await user.type(screen.getByLabelText('Email hoặc tên đăng nhập'), 'co.lan@thcs.edu.vn')
    await user.type(screen.getByLabelText('Mật khẩu'), 'matkhau123')
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }))

    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent('authenticated'),
    )
    expect(tokenStore.getRefreshToken()).toBe('refresh-1')
  })

  it('học sinh không có email đăng nhập bằng tên đăng nhập trên phiếu', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(json(tokenResponse()))
    render(
      <AuthProvider>
        <Probe />
        <AuthPanel />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('anonymous'))

    const login = screen.getByLabelText('Email hoặc tên đăng nhập')
    // Ô kiểu "email" sẽ chặn "khoi.k7mp2q" vì thiếu @.
    expect(login).toHaveAttribute('type', 'text')
    await user.type(login, 'khoi.k7mp2q')
    await user.type(screen.getByLabelText('Mật khẩu'), 'ab3kq7mz')
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }))

    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('authenticated'))
    const [url, init] = fetchMock.mock.calls.find(([called]) => called === '/api/auth/login')!
    expect(url).toBe('/api/auth/login')
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({
      login: 'khoi.k7mp2q',
      password: 'ab3kq7mz',
    })
  })

  it('hiện lỗi của Backend đúng vào ô nhập tương ứng', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(
      json(
        {
          detail: 'Email này đã được đăng ký.',
          errors: [{ field: 'email', message: 'Email đã được đăng ký.' }],
        },
        409,
      ),
    )

    render(
      <AuthProvider>
        <AuthPanel />
      </AuthProvider>,
    )
    await user.click(screen.getByRole('button', { name: /Đăng ký$/ }))
    await user.type(screen.getByLabelText('Họ và tên'), 'Nguyễn Thị Lan')
    await user.type(screen.getByLabelText('Email'), 'co.lan@thcs.edu.vn')
    await user.type(screen.getByLabelText('Mật khẩu'), 'matkhau123')
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email này đã được đăng ký.',
    )
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Email đã được đăng ký.',
    )
  })

  it('đăng xuất xoá token ngay cả khi gọi API thất bại', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValueOnce(json(tokenResponse()))

    function LogoutProbe() {
      const { logout } = useAuth()
      return (
        <button type="button" onClick={() => void logout()}>
          Đăng xuất
        </button>
      )
    }

    render(
      <AuthProvider>
        <Probe />
        <AuthPanel />
        <LogoutProbe />
      </AuthProvider>,
    )
    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent('anonymous'),
    )
    await user.type(screen.getByLabelText('Email hoặc tên đăng nhập'), 'co.lan@thcs.edu.vn')
    await user.type(screen.getByLabelText('Mật khẩu'), 'matkhau123')
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }))
    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent('authenticated'),
    )

    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await user.click(screen.getByRole('button', { name: 'Đăng xuất' }))

    await waitFor(() =>
      expect(screen.getByTestId('probe')).toHaveTextContent('anonymous'),
    )
    expect(tokenStore.getRefreshToken()).toBeNull()
  })
})
