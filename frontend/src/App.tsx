import { useMemo, useState } from 'react'
import { ExperimentSpecSchema, SAMPLE_SPECS } from './contracts/index.ts'
import { AuthPanel } from './features/auth/AuthPanel.tsx'
import { AuthProvider } from './features/auth/AuthProvider.tsx'
import { useAuth } from './features/auth/authContext.ts'
import { ExperimentRunnerView } from './features/runner/ExperimentRunnerView.tsx'

/**
 * GĐ2 — màn hình thư viện bài mẫu.
 *
 * Từ GĐ3 danh sách này sẽ lấy từ `GET /api/experiments` thay cho hằng số, nhưng
 * `ExperimentSpecSchema.parse` vẫn giữ nguyên vai trò: dữ liệu vào ứng dụng
 * phải đi qua hợp đồng, bất kể đến từ hằng số hay từ mạng.
 */
const SPECS = SAMPLE_SPECS.map((spec) => ExperimentSpecSchema.parse(spec))

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-svh bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
        <TopBar />
        <Library />
      </div>
    </AuthProvider>
  )
}

function TopBar() {
  const { status, user, logout } = useAuth()

  return (
    <header className="border-b border-slate-200 dark:border-slate-700">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <span className="font-semibold">MathLab VN</span>
        {status === 'authenticated' && user ? (
          <span className="flex items-center gap-3 text-sm">
            <span>
              {user.fullName}
              <span className="ml-1 text-slate-500">
                ({user.role === 'TEACHER' ? 'Giáo viên' : 'Học sinh'})
              </span>
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-md border border-slate-300 px-2 py-1 dark:border-slate-600"
            >
              Đăng xuất
            </button>
          </span>
        ) : (
          <span className="text-sm text-slate-500">
            {status === 'loading' ? 'Đang kiểm tra phiên…' : 'Chưa đăng nhập'}
          </span>
        )}
      </div>
    </header>
  )
}

function Library() {
  const { status } = useAuth()
  const [chiSo, setChiSo] = useState(1)
  const spec = useMemo(() => SPECS[chiSo] ?? SPECS[0]!, [chiSo])

  if (status === 'loading') {
    return (
      <p role="status" className="px-4 py-10 text-center text-slate-500">
        Đang kiểm tra phiên đăng nhập…
      </p>
    )
  }

  if (status === 'anonymous') {
    return (
      <div className="px-4 py-10">
        <AuthPanel />
      </div>
    )
  }

  return (
    <>
      <nav
        aria-label="Chọn bài thí nghiệm"
        className="mx-auto flex max-w-3xl flex-wrap gap-2 px-4 pt-6"
      >
        {SPECS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            aria-current={index === chiSo ? 'true' : undefined}
            onClick={() => setChiSo(index)}
            className={`rounded-full px-3 py-1 text-sm ${
              index === chiSo
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'border border-slate-300 dark:border-slate-600'
            }`}
          >
            Lớp {item.grade}
          </button>
        ))}
      </nav>

      {/* `key` buộc React dựng lại Runner khi đổi bài: mỗi bài là một phiên làm
          việc riêng, không được mang dự đoán của bài trước sang bài sau. */}
      <ExperimentRunnerView key={spec.title} spec={spec} />
    </>
  )
}
