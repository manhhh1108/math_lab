import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  apiFetch,
  refreshSession,
  saveSession,
  setSessionExpiredHandler,
} from './apiClient.ts'
import { tokenStore } from './tokenStore.ts'

/** Phiên giả với access token còn hạn 15 phút. */
function phienMoi(suffix = '1') {
  return {
    accessToken: `access-${suffix}`,
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    refreshToken: `refresh-${suffix}`,
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('apiFetch', () => {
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

  it('gắn access token vào header Authorization', async () => {
    saveSession(phienMoi())
    fetchMock.mockResolvedValue(json({ ok: true }))

    await apiFetch('/api/auth/me')

    const headers = fetchMock.mock.calls[0]![1].headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer access-1')
  })

  it('không gắn Authorization khi chưa đăng nhập', async () => {
    fetchMock.mockResolvedValue(json({ ok: true }))

    await apiFetch('/api/experiments/validate', { method: 'POST', body: '{}' })

    const headers = fetchMock.mock.calls[0]![1].headers as Headers
    expect(headers.has('Authorization')).toBe(false)
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('ném ApiError mang ProblemDetail và lỗi theo từng trường', async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          type: 'https://mathlab.vn/errors/validation-failed',
          detail: 'Dữ liệu chưa hợp lệ.',
          errors: [{ field: 'email', message: 'Email không đúng định dạng.' }],
        },
        400,
      ),
    )

    const error = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: '{}',
      allowRefresh: false,
    }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(400)
    expect((error as ApiError).fieldErrors).toEqual({
      email: 'Email không đúng định dạng.',
    })
  })

  it('trả về undefined với phản hồi 204', async () => {
    saveSession(phienMoi())
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(apiFetch('/api/auth/logout-everywhere', { method: 'POST' }))
      .resolves.toBeUndefined()
  })

  describe('làm mới phiên khi gặp 401', () => {
    it('làm mới rồi thử lại đúng một lần', async () => {
      saveSession(phienMoi())
      fetchMock
        .mockResolvedValueOnce(json({ detail: 'hết hạn' }, 401))
        .mockResolvedValueOnce(json(phienMoi('2')))
        .mockResolvedValueOnce(json({ email: 'co.lan@thcs.edu.vn' }))

      const result = await apiFetch<{ email: string }>('/api/auth/me')

      expect(result.email).toBe('co.lan@thcs.edu.vn')
      expect(fetchMock).toHaveBeenCalledTimes(3)
      expect(fetchMock.mock.calls[1]![0]).toBe('/api/auth/refresh')
      // Lần thử lại phải dùng access token MỚI.
      const retryHeaders = fetchMock.mock.calls[2]![1].headers as Headers
      expect(retryHeaders.get('Authorization')).toBe('Bearer access-2')
    })

    it('không thử lại vô hạn khi làm mới cũng thất bại', async () => {
      saveSession(phienMoi())
      const expired = vi.fn()
      setSessionExpiredHandler(expired)

      fetchMock
        .mockResolvedValueOnce(json({ detail: 'hết hạn' }, 401))
        .mockResolvedValueOnce(json({ detail: 'phiên chết' }, 401))

      await expect(apiFetch('/api/auth/me')).rejects.toBeInstanceOf(ApiError)

      expect(fetchMock).toHaveBeenCalledTimes(2)
      // Đúng MỘT lần: yêu cầu 401 đi qua hai chỗ phát hiện phiên chết, nếu báo
      // cả hai thì giao diện bị đẩy về màn đăng nhập hai lượt.
      expect(expired).toHaveBeenCalledOnce()
      expect(tokenStore.getRefreshToken()).toBeNull()
    })

    it('gộp nhiều lần làm mới đồng thời thành đúng MỘT yêu cầu refresh', async () => {
      // Đây là bài test quan trọng nhất của file: Backend coi việc trình lại
      // một refresh token đã xoay vòng là token bị đánh cắp và cắt sạch phiên.
      // Nếu client gọi refresh song song, chính nó sẽ tự làm mình bị đăng xuất.
      saveSession(phienMoi())

      let moPhienMoi: (value: Response) => void = () => {}
      const refreshChuaXong = new Promise<Response>((resolve) => {
        moPhienMoi = resolve
      })

      fetchMock.mockImplementation((url: string) => {
        if (url === '/api/auth/refresh') return refreshChuaXong
        const token = (fetchMock.mock.calls.length, tokenStore.getAccessToken())
        return Promise.resolve(
          token === 'access-2' ? json({ ok: true }) : json({ detail: 'hết hạn' }, 401),
        )
      })

      const dongThoi = Promise.all([
        apiFetch('/api/a'),
        apiFetch('/api/b'),
        apiFetch('/api/c'),
      ])

      // Để ba yêu cầu đầu kịp nhận 401 và cùng xếp hàng chờ refresh.
      await Promise.resolve()
      await Promise.resolve()
      moPhienMoi(json(phienMoi('2')))
      await dongThoi

      const soLanRefresh = fetchMock.mock.calls.filter(
        (call) => call[0] === '/api/auth/refresh',
      ).length
      expect(soLanRefresh).toBe(1)
    })
  })

  it('refreshSession() trả false khi chưa có refresh token', async () => {
    await expect(refreshSession()).resolves.toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('mất mạng giữa lúc làm mới thì giữ nguyên phiên', async () => {
    saveSession(phienMoi())
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(refreshSession()).resolves.toBe(false)
    // Không xoá token: phòng máy trường hay ngắt mạng chốc lát.
    expect(tokenStore.getRefreshToken()).toBe('refresh-1')
  })
})
