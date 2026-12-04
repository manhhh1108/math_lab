import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.pushState({}, '', '/')
})

it('mở link trình chiếu khi chưa đăng nhập thì được mời đăng nhập, không báo lỗi', async () => {
  const fetched = vi.fn(async (_url: string) => new Response('{}', { status: 401 }))
  vi.stubGlobal('fetch', fetched)
  // App đọc đường dẫn ngay lúc được nạp, nên phải đổi địa chỉ trước.
  window.history.pushState({}, '', '/trinh-chieu/K7M2PQ')
  const { default: App } = await import('./App.tsx')

  render(<App />)

  expect(await screen.findByText(/đăng nhập để vào xem thầy cô trình chiếu/)).toBeVisible()
  expect(screen.getByRole('form', { name: 'Đăng nhập' })).toBeVisible()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(fetched.mock.calls.map(([url]) => url)).not.toContainEqual(
    expect.stringContaining('/api/presentations'),
  )
})
