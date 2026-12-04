import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LINEAR_FUNCTION_SPEC } from '../../contracts/index.ts'
import { saveSession } from '../auth/apiClient.ts'
import { tokenStore } from '../auth/tokenStore.ts'
import { FollowPresentation } from './FollowPresentation.tsx'
import type { ParameterUpdate } from './presentationApi.ts'

/** Bắt lại callback nhận gói để tự tay "đóng vai" máy giáo viên. */
const stomp = vi.hoisted(() => ({
  onMessage: null as ((update: ParameterUpdate) => void) | null,
  onConnect: null as (() => void) | null,
  disconnect: vi.fn(async () => {}),
  publish: vi.fn(),
}))

vi.mock('./stompClient.ts', () => ({
  connectStomp: (
    _topic: string | null,
    onMessage: (update: ParameterUpdate) => void,
    handlers: { onConnect?: () => void; onError?: (m: string) => void },
  ) => {
    stomp.onMessage = onMessage
    stomp.onConnect = handlers.onConnect ?? null
    return { publish: stomp.publish, disconnect: stomp.disconnect }
  },
}))

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('FollowPresentation', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    stomp.onMessage = null
    stomp.onConnect = null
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

  /** Máy chủ trả về đề đã lọc đáp án, đúng như PresentationController. */
  function sessionResponse() {
    const spec = structuredClone(LINEAR_FUNCTION_SPEC) as Record<string, unknown>
    for (const step of Object.values(spec.steps as Record<string, Record<string, unknown>>)) {
      if (step.question) delete (step.question as Record<string, unknown>).expectedAnswer
    }
    return {
      sessionCode: 'K7M2PQ',
      experimentVersionId: '11111111-1111-1111-1111-111111111111',
      spec,
    }
  }

  it('gõ mã rồi vào được phiên và thấy bài', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(json(sessionResponse()))
    render(<FollowPresentation />)

    await user.type(screen.getByLabelText(/Mã giáo viên đọc/), 'k7m2pq')
    await user.click(screen.getByRole('button', { name: 'Vào xem' }))

    expect(await screen.findByRole('heading', { name: LINEAR_FUNCTION_SPEC.title }))
      .toBeVisible()
    // Mã luôn được viết hoa để khớp với mã máy chủ sinh ra.
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/presentations/K7M2PQ')
  })

  it('vào thẳng bằng đường dẫn thì không bắt gõ lại mã', async () => {
    fetchMock.mockResolvedValue(json(sessionResponse()))

    render(<FollowPresentation initialCode="K7M2PQ" />)

    expect(await screen.findByRole('heading', { name: LINEAR_FUNCTION_SPEC.title }))
      .toBeVisible()
  })

  it('mã sai thì báo lỗi của máy chủ và ở lại màn nhập', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(
      json({ detail: 'Không có phiên trình chiếu nào với mã ZZZZZZ.' }, 404),
    )
    render(<FollowPresentation />)

    await user.type(screen.getByLabelText(/Mã giáo viên đọc/), 'ZZZZZZ')
    await user.click(screen.getByRole('button', { name: 'Vào xem' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không có phiên trình chiếu nào với mã ZZZZZZ.',
    )
    expect(screen.getByLabelText(/Mã giáo viên đọc/)).toBeVisible()
  })

  it('màn hình học sinh đổi theo gói giáo viên đẩy xuống', async () => {
    fetchMock.mockResolvedValue(json(sessionResponse()))
    render(<FollowPresentation initialCode="K7M2PQ" />)
    await screen.findByRole('heading', { name: LINEAR_FUNCTION_SPEC.title })
    await waitFor(() => expect(stomp.onMessage).not.toBeNull())

    // Đóng vai máy giáo viên kéo hệ số a về -3.
    stomp.onMessage!({ parameters: { a: -3, b: 2 }, step: 'experiment' })

    // Bảng tham số của học sinh hiện giá trị của giáo viên, dù em đang ở bước
    // Dự đoán — nơi mà tự tay kéo thì bị cấm.
    await waitFor(() =>
      expect(screen.getByRole('slider', { name: /Hệ số góc a/ })).toHaveValue('-3'),
    )
  })

  it('ngắt kết nối khi rời màn hình', async () => {
    fetchMock.mockResolvedValue(json(sessionResponse()))
    const { unmount } = render(<FollowPresentation initialCode="K7M2PQ" />)
    await screen.findByRole('heading', { name: LINEAR_FUNCTION_SPEC.title })

    unmount()

    await waitFor(() => expect(stomp.disconnect).toHaveBeenCalled())
  })
})
