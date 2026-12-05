import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SAMPLE_SPECS } from './contracts/index.ts'

// Mô phỏng có test riêng; ở đây chỉ quan tâm ai được vào và có gọi máy chủ không.
vi.mock('./features/runner/SimulationStage.tsx', () => ({ SimulationStage: () => null }))

/** Chế độ dùng thử không được gửi bất kỳ yêu cầu nào tới máy chủ. */
let fetched: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetched = vi.fn(async () => new Response('{}', { status: 503 }))
  vi.stubGlobal('fetch', fetched)
  // App đọc đường dẫn và biến môi trường ngay lúc được nạp, nên mỗi test nạp lại.
  vi.resetModules()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  window.history.pushState({}, '', '/')
})

async function openApp(path: string) {
  window.history.pushState({}, '', path)
  const { default: App } = await import('./App.tsx')
  render(<App />)
}

const sampleCards = () =>
  screen.getAllByRole('button').filter((button) => /Toán lớp/.test(button.textContent ?? ''))

describe('Dùng thử không cần tài khoản', () => {
  it('trang đầu có lối vào dùng thử ngay cạnh form đăng nhập', async () => {
    await openApp('/')

    const link = await screen.findByRole('link', { name: /Dùng thử 23 bài mẫu/ })
    expect(link).toHaveAttribute('href', '/dung-thu')
    expect(screen.getByRole('form', { name: 'Đăng nhập' })).toBeVisible()
  })

  it('đường dẫn /dung-thu mở thẳng đủ bài mẫu, không có lớp học, không gọi máy chủ', async () => {
    await openApp('/dung-thu')

    expect(await screen.findByRole('heading', { name: /thí nghiệm gì/ })).toBeVisible()
    expect(sampleCards()).toHaveLength(SAMPLE_SPECS.length)
    const tabs = within(screen.getByRole('navigation', { name: 'Nguồn bài thí nghiệm' }))
    expect(tabs.getAllByRole('button').map((tab) => tab.textContent)).toEqual(['Bài mẫu'])
    expect(screen.getByText(/bài làm không được lưu/)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('form', { name: 'Đăng nhập' })).toBeNull()
    expect(fetched).not.toHaveBeenCalled()
  })

  it('mở một bài khi dùng thử: không có Trình chiếu, Nộp bài và vẫn không gọi máy chủ', async () => {
    const user = userEvent.setup()
    await openApp('/dung-thu')
    await screen.findByRole('heading', { name: /thí nghiệm gì/ })

    await user.click(sampleCards()[0]!)

    expect(await screen.findByRole('button', { name: 'Về thư viện' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Trình chiếu' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Nộp bài' })).toBeNull()
    expect(fetched).not.toHaveBeenCalled()
  })

  it('bản dựng dùng thử (không có máy chủ) vào thẳng thư viện ở mọi đường dẫn', async () => {
    vi.stubEnv('VITE_DUNG_THU', 'true')
    await openApp('/')

    expect(await screen.findByRole('heading', { name: /thí nghiệm gì/ })).toBeVisible()
    expect(sampleCards()).toHaveLength(SAMPLE_SPECS.length)
    // Không có máy chủ thì đăng nhập chắc chắn lỗi, nên không mời đăng nhập.
    expect(screen.queryByRole('form', { name: 'Đăng nhập' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Đăng nhập' })).toBeNull()
    expect(fetched).not.toHaveBeenCalled()
  })
})
