import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ExperimentSpecSchema, MIDLINE_SPEC } from '../../contracts/index.ts'
import { AuthContext, type AuthState, type UserRole } from '../auth/authContext.ts'
import { Library } from './Library.tsx'

// Bản thân mô phỏng đã có test riêng; ở đây chỉ quan tâm thư viện mở đúng bài.
vi.mock('../runner/SimulationStage.tsx', () => ({ SimulationStage: () => null }))

const spec = ExperimentSpecSchema.parse(MIDLINE_SPEC)

const detail = (changes: object = {}) => ({
  id: 'e1',
  title: spec.title,
  engine: 'geometry2d',
  visibility: 'PRIVATE',
  version: 1,
  versionNumber: 1,
  canEdit: true,
  spec,
  ...changes,
})

const page = (items: object[]) => ({ items, page: 0, size: 20, totalItems: items.length, totalPages: 1 })

describe('Library', () => {
  /** Trả lời theo "PHƯƠNG THỨC đường-dẫn"; thiếu khai báo là test đỏ ngay. */
  let routes: Record<string, unknown>
  let calls: { route: string; body: unknown }[]

  beforeEach(() => {
    routes = {}
    calls = []
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
      const route = `${init.method ?? 'GET'} ${url.split('?')[0]}`
      calls.push({ route, body: init.body ? JSON.parse(init.body as string) : null })
      const found = routes[route]
      if (found === undefined) return new Response('{}', { status: 404 })
      return found === null
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify(found), { status: 200 })
    })
  })

  afterEach(() => vi.unstubAllGlobals())

  function show(role: UserRole) {
    const auth = {
      status: 'authenticated',
      user: { id: 'u1', email: 'a@b.vn', fullName: 'Lan', role },
    } as AuthState
    render(
      <AuthContext value={auth}>
        <Library />
      </AuthContext>,
    )
  }

  it('giáo viên xem lịch sử và khôi phục phiên bản cũ', async () => {
    routes['GET /api/experiments'] = page([{ id: 'e1', title: spec.title, grade: 8, engine: 'geometry2d' }])
    routes['GET /api/experiments/e1'] = detail({ version: 4, versionNumber: 2 })
    routes['GET /api/experiments/e1/versions'] = [
      { versionNumber: 2, createdAt: '2026-12-04T02:00:00Z' },
      { versionNumber: 1, changeNote: 'Bản đầu', createdAt: '2026-12-03T02:00:00Z' },
    ]
    routes['POST /api/experiments/e1/versions/1/restore'] = detail({
      version: 5,
      versionNumber: 3,
      spec: { ...spec, title: 'Đề cũ' },
    })
    show('TEACHER')
    await userEvent.click(screen.getByRole('button', { name: 'Bài của tôi' }))
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(spec.title) }))
    await userEvent.click(await screen.findByRole('button', { name: 'Lịch sử' }))

    expect(await screen.findByText('Đang dùng')).toBeVisible()
    expect(screen.getByText(/Bản đầu/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Khôi phục phiên bản 1' }))

    expect(await screen.findByRole('heading', { name: 'Đề cũ' })).toBeVisible()
    expect(calls).toContainEqual({
      route: 'POST /api/experiments/e1/versions/1/restore',
      body: { version: 4 },
    })
  })

  it('mở bài mẫu rồi quay lại danh sách', async () => {
    show('STUDENT')
    await userEvent.click(screen.getByRole('button', { name: /Đường trung bình/ }))
    expect(await screen.findByRole('heading', { name: spec.title })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Về thư viện' }))
    expect(screen.getByRole('button', { name: /Đường trung bình/ })).toBeInTheDocument()
  })

  it('học sinh không thấy công cụ của giáo viên', async () => {
    show('STUDENT')
    expect(screen.queryByRole('button', { name: 'Bài của tôi' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /Đường trung bình/ }))
    expect(screen.queryByRole('button', { name: 'Lưu vào bài của tôi' })).toBeNull()
  })

  it('tìm và mở bài trong thư viện chung', async () => {
    routes['GET /api/experiments'] = page([{ id: 'e1', title: 'Bài của cô Lan', grade: 8, engine: 'geometry2d' }])
    routes['GET /api/experiments/e1'] = detail({ canEdit: false })
    show('STUDENT')

    await userEvent.click(screen.getByRole('button', { name: 'Thư viện chung' }))
    await userEvent.click(await screen.findByRole('button', { name: /Bài của cô Lan/ }))

    expect(await screen.findByRole('heading', { name: spec.title })).toBeInTheDocument()
  })

  it('báo rõ khi thư viện chưa có bài nào', async () => {
    routes['GET /api/experiments'] = page([])
    show('STUDENT')
    await userEvent.click(screen.getByRole('button', { name: 'Thư viện chung' }))
    expect(await screen.findByText('Chưa có bài nào.')).toBeInTheDocument()
  })

  it('báo lỗi khi không tải được danh sách', async () => {
    show('STUDENT')
    await userEvent.click(screen.getByRole('button', { name: 'Thư viện chung' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('giáo viên lưu bài mẫu rồi công khai và chia sẻ', async () => {
    routes['POST /api/experiments'] = detail()
    routes['PUT /api/experiments/e1'] = detail({ visibility: 'PUBLIC', version: 2 })
    routes['POST /api/experiments/e1/share-links'] = { token: 'abc' }
    show('TEACHER')

    await userEvent.click(screen.getByRole('button', { name: /Đường trung bình/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu vào bài của tôi' }))

    await userEvent.selectOptions(await screen.findByLabelText('Ai xem được'), 'PUBLIC')
    await waitFor(() => expect(screen.getByLabelText('Ai xem được')).toHaveValue('PUBLIC'))
    expect(calls.at(-1)?.body).toMatchObject({ visibility: 'PUBLIC', version: 1 })

    await userEvent.click(screen.getByRole('button', { name: 'Tạo link chia sẻ' }))
    expect(await screen.findByLabelText('Link chia sẻ')).toHaveValue(
      `${window.location.origin}/share/abc`,
    )
  })

  it('sao chép bài của người khác thành bài của mình', async () => {
    routes['GET /api/experiments'] = page([{ id: 'e9', title: 'Bài người khác', grade: 8, engine: 'geometry2d' }])
    routes['GET /api/experiments/e9'] = detail({ id: 'e9', canEdit: false })
    routes['POST /api/experiments/e9/fork'] = detail({ id: 'e1' })
    show('TEACHER')

    await userEvent.click(screen.getByRole('button', { name: 'Thư viện chung' }))
    await userEvent.click(await screen.findByRole('button', { name: /Bài người khác/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Sao chép vào bài của tôi' }))

    expect(await screen.findByLabelText('Ai xem được')).toBeInTheDocument()
  })
})
