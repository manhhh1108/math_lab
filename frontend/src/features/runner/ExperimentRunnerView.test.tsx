import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ExperimentSpecSchema,
  LINEAR_FUNCTION_SPEC,
} from '../../contracts/index.ts'
import { ExperimentRunnerView } from './ExperimentRunnerView.tsx'
import { draftKey, loadDraft, specFingerprint } from './draftStore.ts'

const submit = vi.hoisted(() => vi.fn())
vi.mock('../classroom/classroomApi.ts', () => ({ classroomApi: { submit } }))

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

  it('ở bài được giao, "Đặt lại thí nghiệm" không cho đoán lại', async () => {
    const user = userEvent.setup()
    render(<ExperimentRunnerView spec={SPEC} assignmentId="bai-1" />)

    await user.click(screen.getByRole('radio', { name: /đi xuống/ }))
    await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    await user.click(screen.getByRole('button', { name: 'Đặt lại thí nghiệm' }))

    expect(screen.getByRole('slider', { name: /Hệ số góc a/ })).toBeEnabled()
    expect(screen.queryByRole('radio', { name: /đi xuống/ })).not.toBeInTheDocument()
    expect(screen.getByText(/dự đoán đã chốt được giữ nguyên/i)).toBeInTheDocument()
  })

  describe('tự lưu bài được giao', () => {
    const KEY = draftKey('hs-1', 'bai-1')
    beforeEach(() => {
      localStorage.clear()
      submit.mockReset()
    })

    it('mở lại bài thì làm tiếp đúng chỗ, dự đoán vẫn khoá', async () => {
      const user = userEvent.setup()
      const first = render(<ExperimentRunnerView spec={SPEC} assignmentId="bai-1" draftKey={KEY} />)
      await user.click(screen.getByRole('radio', { name: /đi xuống/ }))
      await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))
      // Rời trang giữa chừng: bản lưu phải được ghi ngay, không chờ hết nhịp gom.
      first.unmount()

      render(<ExperimentRunnerView spec={SPEC} assignmentId="bai-1" draftKey={KEY} />)

      expect(await screen.findByText(/đã mở lại bài em đang làm dở/i)).toBeInTheDocument()
      expect(screen.getByRole('slider', { name: /Hệ số góc a/ })).toBeEnabled()
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })

    it('nộp thành công thì xoá bản lưu', async () => {
      submit.mockResolvedValue({
        id: 's1',
        assignmentId: 'bai-1',
        studentId: 'hs-1',
        status: 'SUBMITTED',
        answers: [],
      })
      localStorage.setItem(
        KEY,
        JSON.stringify({
          fingerprint: specFingerprint(SPEC),
          savedAt: Date.now(),
          snapshot: {
            step: 'conclude',
            answers: {
              predict: { type: 'choice', optionId: 'down' },
              observe: { type: 'numeric', raw: '2,5' },
              conclude: null,
            },
            predictionReason: '',
            parameters: { a: -2, b: 0 },
            trials: [],
            interactionCount: 2,
            parametersTouched: ['a'],
            parameterRanges: { a: { min: -2, max: 1 }, b: { min: 0, max: 0 } },
            startedAt: Date.now() - 60_000,
          },
        }),
      )
      const user = userEvent.setup()
      render(<ExperimentRunnerView spec={SPEC} assignmentId="bai-1" draftKey={KEY} />)

      await user.click(await screen.findByRole('textbox', { name: /hệ số a/i }))
      await user.paste('a là hệ số góc')
      await user.click(screen.getByRole('button', { name: 'Nộp bài' }))

      await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
      await vi.waitFor(() => expect(loadDraft(KEY, specFingerprint(SPEC))).toBeNull())
    })
  })
})
