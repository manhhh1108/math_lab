import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CUBE_SCALING_SPEC, ExperimentSpecSchema } from '../../contracts/index.ts'
import { AuthContext, type AuthState, type UserRole } from '../auth/authContext.ts'
import { AssignForm } from './AssignForm.tsx'
import { Library } from '../library/Library.tsx'

// Giữ lại hàm nhận tin để test tự đóng vai máy chủ báo "có bài mới".
const stomp = vi.hoisted(() => ({ topics: [] as string[], notify: () => {} }))
vi.mock('../presentation/stompClient.ts', () => ({
  connectStomp: (topics: string[], onMessage: () => void) => {
    stomp.topics = topics
    stomp.notify = onMessage
    return { publish: () => {}, disconnect: async () => {} }
  },
}))

vi.mock('../runner/SimulationStage.tsx', () => ({ SimulationStage: () => null }))

const spec = ExperimentSpecSchema.parse(CUBE_SCALING_SPEC)
const result = {
  id: 's1',
  assignmentId: 'a1',
  studentId: 'h1',
  score: 5,
  predictionCorrect: false,
  status: 'GRADED',
  answers: [
    { step: 'predict', prompt: 'Gấp mấy lần?', answer: 'Gấp 2 lần', correct: false },
    { step: 'observe', prompt: 'Diện tích?', answer: '4 lần', correct: true },
  ],
}

describe('Classrooms', () => {
  let routes: Record<string, unknown>
  let calls: { route: string; body: unknown }[]

  beforeEach(() => {
    calls = []
    routes = {
      'GET /api/classrooms': [
        { id: 'c1', name: '7A1', grade: 7, joinCode: 'K7MP2Q', studentCount: 1 },
      ],
      'GET /api/assignments': [{ id: 'a1', title: spec.title }],
      'GET /api/assignments/a1': { spec },
      'GET /api/analytics/classrooms/c1': [
        { assignmentId: 'a1', submitted: 1, predicted: 1, predictedRight: 0, changedMind: 1 },
      ],
      'GET /api/analytics/assignments/a1': {
        answers: [
          { step: 'predict', prompt: 'Gấp mấy lần?', answer: 'Gấp 2 lần', correct: false, students: 1 },
        ],
        missingStudentIds: ['h2'],
      },
      'GET /api/submissions/mine': [],
      'GET /api/submissions': [result],
      'GET /api/classrooms/c1/students': [
        { id: 'h1', fullName: 'Minh Anh' },
        { id: 'h2', fullName: 'Lê Bình' },
      ],
    }
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
      const route = `${init.method ?? 'GET'} ${url.split('?')[0]}`
      calls.push({ route, body: init.body ? JSON.parse(init.body as string) : null })
      const found = routes[route]
      return found === undefined
        ? new Response(JSON.stringify({ detail: 'Máy chủ từ chối.' }), { status: 409 })
        : new Response(JSON.stringify(found), { status: 200 })
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  async function show(role: UserRole) {
    const auth = {
      status: 'authenticated',
      user: { id: 'u1', email: 'a@b.vn', fullName: 'Lan', role },
    } as AuthState
    render(
      <AuthContext value={auth}>
        <Library />
      </AuthContext>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Lớp học' }))
  }

  async function doExperiment() {
    const next = () => userEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Làm bài' }))
    await userEvent.click(await screen.findByLabelText('Gấp 2 lần'))
    await userEvent.type(screen.getByLabelText(/Vì sao em nghĩ vậy/), 'Cạnh gấp đôi')
    await next()
    fireEvent.change(screen.getByRole('slider', { name: /Cạnh/ }), { target: { value: '4' } })
    fireEvent.change(screen.getByRole('slider', { name: /Trải hình/ }), {
      target: { value: '100' },
    })
    await userEvent.type(screen.getByLabelText(/Nhận xét/), 'To hơn')
    await userEvent.click(screen.getByRole('button', { name: 'Ghi lại lần thử' }))
    expect(screen.getByRole('cell', { name: '4 cm' })).toBeInTheDocument()
    await next()
    await userEvent.type(screen.getByLabelText(/Diện tích toàn phần/), '4')
    await next()
    await userEvent.type(screen.getByLabelText(/Nếu cạnh gấp 3 lần/), '9')
    await userEvent.click(screen.getByRole('button', { name: 'Nộp bài' }))
  }

  it('học sinh làm bài, nộp và thấy kết quả chấm', async () => {
    routes['POST /api/submissions'] = result
    await show('STUDENT')
    await doExperiment()

    expect(await screen.findByText('5 điểm')).toBeInTheDocument()
    expect(screen.getByText(/✗ Chưa đúng/)).toBeInTheDocument()
    const sent = calls.find(({ route }) => route === 'POST /api/submissions')!.body
    expect(sent).toMatchObject({
      assignmentId: 'a1',
      payload: {
        predict: { value: { optionId: 'x2' }, reason: 'Cạnh gấp đôi' },
        experiment: { trials: [{ note: 'To hơn' }] },
        conclude: { value: { raw: '9' } },
      },
    })
  })

  it('nộp lỗi thì giữ bài làm và cho gửi lại', async () => {
    await show('STUDENT')
    await doExperiment()
    expect(await screen.findByRole('alert')).toHaveTextContent('Máy chủ từ chối.')

    routes['POST /api/submissions'] = result
    await userEvent.click(screen.getByRole('button', { name: 'Gửi lại' }))
    expect(await screen.findByText('5 điểm')).toBeInTheDocument()
  })

  it('bài đã nộp chỉ mở để luyện tập', async () => {
    routes['GET /api/submissions/mine'] = [result]
    await show('STUDENT')
    expect(await screen.findByRole('button', { name: 'Luyện tập lại' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Làm bài' })).toBeNull()
  })

  it('giáo viên thấy mã lớp, ai chưa nộp, và sửa được điểm', async () => {
    routes['PUT /api/submissions/s1/score'] = { ...result, score: 8 }
    await show('TEACHER')
    expect(await screen.findByText('K7MP2Q')).toBeInTheDocument()
    expect(await screen.findByText(/Đã nộp 1\/2, dự đoán đúng 0\/1, 1 em dự đoán sai/)).toBeVisible()
    // Chưa mở kết quả thì chưa tải bài nộp của từng em.
    expect(calls.some(({ route }) => route === 'GET /api/submissions')).toBe(false)

    await userEvent.click(screen.getByRole('button', { name: 'Kết quả' }))
    expect(await screen.findByText('Chưa nộp (1): Lê Bình')).toBeInTheDocument()
    expect(screen.getByText('1 em')).toBeInTheDocument()

    const student = screen.getByText(/Minh Anh:/).closest('li')!
    const score = within(student).getByLabelText('Điểm')
    await userEvent.clear(score)
    await userEvent.type(score, '8')
    await userEvent.click(within(student).getByRole('button', { name: 'Lưu điểm', hidden: true }))
    expect(calls).toContainEqual({ route: 'PUT /api/submissions/s1/score', body: { score: 8 } })
  })

  it('giáo viên tải bảng kết quả Excel, có thể ẩn tên học sinh', async () => {
    const files: Blob[] = []
    URL.createObjectURL = vi.fn((blob: Blob) => {
      files.push(blob)
      return 'blob:ket-qua'
    })
    URL.revokeObjectURL = vi.fn()
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      await show('TEACHER')
      await userEvent.click(await screen.findByRole('button', { name: 'Kết quả' }))
      await screen.findByText('Chưa nộp (1): Lê Bình')

      await userEvent.click(screen.getByRole('checkbox', { name: /thay tên bằng mã/i }))
      await userEvent.click(screen.getByRole('button', { name: 'Tải bảng kết quả (Excel)' }))

      expect(download).toHaveBeenCalledTimes(1)
      const link = download.mock.contexts[0] as HTMLAnchorElement
      expect(link.download).toMatch(/^ket-qua-.+\.xlsx$/)
      expect(files[0]!.type).toBe(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )
      const text = new TextDecoder().decode(await files[0]!.arrayBuffer())
      expect(text).toContain('HS01')
      expect(text).toContain('Lớp: 7A1')
      expect(text).not.toContain('Minh Anh')
    } finally {
      download.mockRestore()
    }
  })

  it('có em vừa nộp thì trang giáo viên tự cập nhật', async () => {
    await show('TEACHER')
    expect(await screen.findByText(/Đã nộp 1\/2/)).toBeVisible()
    expect(stomp.topics).toEqual(['/topic/assignments/a1/submissions'])

    routes['GET /api/analytics/classrooms/c1'] = [
      { assignmentId: 'a1', submitted: 2, predicted: 2, predictedRight: 1, changedMind: 1 },
    ]
    stomp.notify()
    stomp.notify()
    const before = calls.length
    expect(await screen.findByText(/Đã nộp 2\/2/, {}, { timeout: 5_000 })).toBeVisible()
    // Hai tin dồn dập chỉ gây một lượt tải lại (3 yêu cầu của trang lớp).
    expect(calls.length - before).toBe(3)
  })

  it('giáo viên giao một bài đã lưu cho lớp', async () => {
    routes['POST /api/assignments'] = { id: 'a2', title: spec.title }
    render(<AssignForm experimentId="e1" />)
    await userEvent.click(screen.getByRole('button', { name: 'Giao cho lớp' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Giao bài' }))

    expect(await screen.findByText('Đã giao cho lớp 7A1.')).toBeInTheDocument()
    expect(calls).toContainEqual({
      route: 'POST /api/assignments',
      body: { classroomId: 'c1', experimentId: 'e1' },
    })
  })
})
