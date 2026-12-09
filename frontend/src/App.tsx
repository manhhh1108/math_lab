import type { ReactNode } from 'react'
import { TeacherReviewPanel } from './features/auth/TeacherReviewPanel.tsx'
import { AuthPanel } from './features/auth/AuthPanel.tsx'
import { AuthProvider } from './features/auth/AuthProvider.tsx'
import { AuthContext, useAuth, type AuthState } from './features/auth/authContext.ts'
import { ThalesDemo } from './features/auth/ThalesDemo.tsx'
import { Library } from './features/library/Library.tsx'
import { SharedExperiment } from './features/library/SharedExperiment.tsx'
import { TryOut } from './features/library/TryOut.tsx'
import { FollowPresentation } from './features/presentation/FollowPresentation.tsx'
import { SAMPLE_SPECS } from './contracts/index.ts'
import { buttonClass } from './features/ui.ts'

/** Cả ứng dụng chỉ có vài đường dẫn riêng nên chưa cần thư viện định tuyến. */
const SHARE_TOKEN = /^\/share\/([\w-]+)$/.exec(window.location.pathname)?.[1]
const PRESENT_CODE = /^\/trinh-chieu\/?([A-Za-z0-9]*)$/.exec(window.location.pathname)?.[1]
const TRY_OUT_PATH = /^\/dung-thu\/?$/.test(window.location.pathname)

/**
 * Bản dựng chỉ để dùng thử (`npm run build:dung-thu`), đặt trên trang tĩnh
 * không có backend. Mọi đường dẫn đều vào thẳng thư viện bài mẫu.
 */
const TRY_OUT_BUILD = import.meta.env.VITE_DUNG_THU === 'true'

/**
 * Bản dựng tĩnh không dùng AuthProvider: nó sẽ thử phục hồi phiên cũ nếu trình
 * duyệt còn lưu refresh token, tức là gọi tới một máy chủ không tồn tại.
 */
const GUEST: AuthState = {
  status: 'anonymous',
  user: null,
  login: () => Promise.reject(new Error('Bản dùng thử không có đăng nhập.')),
  register: () => Promise.reject(new Error('Bản dùng thử không có đăng nhập.')),
  logout: () => Promise.resolve(),
}

export default function App() {
  if (TRY_OUT_BUILD) {
    return (
      <AuthContext value={GUEST}>
        <div className="paper-grid min-h-svh">
          <TopBar />
          <TryOut canSignIn={false} />
        </div>
      </AuthContext>
    )
  }

  return (
    <AuthProvider>
      <div className="paper-grid min-h-svh">
        <TopBar />
        {/^\/admin\/?$/.test(window.location.pathname) ? (
          <SignedIn reason="Đăng nhập bằng tài khoản quản trị viên để duyệt yêu cầu giáo viên.">
            <AdminPage />
          </SignedIn>
        ) : SHARE_TOKEN ? (
          <SharedExperiment token={SHARE_TOKEN} />
        ) : PRESENT_CODE !== undefined ? (
          <SignedIn reason="Em đăng nhập để vào xem thầy cô trình chiếu.">
            <FollowPresentation initialCode={PRESENT_CODE || undefined} />
          </SignedIn>
        ) : TRY_OUT_PATH ? (
          <TryOutPage />
        ) : (
          <Home />
        )}
      </div>
    </AuthProvider>
  )
}

function TopBar() {
  const { status, user, logout } = useAuth()

  return (
    <header className="border-b-2 border-margin bg-sheet">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <a href="/" className="font-display text-2xl font-bold text-accent">
          MathLab VN
        </a>
        {status === 'authenticated' && user && (
          <span className="flex items-center gap-3 text-sm">
            <span>
              {user.fullName}
              <span className="ml-1 text-muted">
                ({{ STUDENT: 'Học sinh', TEACHER: 'Giáo viên', ADMIN: 'Quản trị viên' }[user.role]})
              </span>
            </span>
            {user.role === 'ADMIN' && <a href="/admin" className={buttonClass}>Quản trị</a>}
            <button type="button" onClick={() => void logout()} className={buttonClass}>
              Đăng xuất
            </button>
          </span>
        )}
      </div>
      {user?.teacherRequest?.status === 'PENDING' && (
        <p role="status" className="mx-auto max-w-6xl px-4 pb-2">Yêu cầu giáo viên đang chờ duyệt. Tải lại trang để cập nhật.</p>
      )}
      {user?.teacherRequest?.status === 'REJECTED' && (
        <p className="mx-auto max-w-6xl px-4 pb-2">Yêu cầu giáo viên đã bị từ chối. Lý do: {user.teacherRequest.reason}</p>
      )}
    </header>
  )
}

/** Đã đăng nhập thì vào thư viện đầy đủ, chưa thì dùng thử ngay, không chờ. */
function TryOutPage() {
  const { status } = useAuth()
  return status === 'authenticated' ? <Library /> : <TryOut canSignIn />
}

/**
 * Chỉ hiện nội dung khi đã đăng nhập. Đăng nhập xong thì ở lại đúng trang đang mở,
 * nên học sinh bấm link trình chiếu không phải nhập lại mã.
 */
function SignedIn({ reason, children }: { reason: string; children: ReactNode }) {
  const { status } = useAuth()
  if (status === 'loading') {
    return (
      <p role="status" className="px-4 py-10 text-center text-muted">
        Đang kiểm tra phiên đăng nhập…
      </p>
    )
  }
  if (status === 'anonymous') {
    return (
      <main className="mx-auto flex max-w-sm flex-col gap-4 px-4 py-10">
        <p className="text-center">{reason}</p>
        <AuthPanel />
      </main>
    )
  }
  return children
}

function AdminPage() {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') return <TeacherReviewPanel />
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <p>Trang này yêu cầu tài khoản quản trị viên.</p>
      <a href="/" className="underline">Về trang chủ</a>
    </main>
  )
}

function Home() {
  const { status, user } = useAuth()

  if (status === 'loading') {
    return (
      <p role="status" className="px-4 py-10 text-center text-muted">
        Đang kiểm tra phiên đăng nhập…
      </p>
    )
  }

  if (status === 'anonymous') {
    return (
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-8 md:grid-cols-[1.3fr_1fr] md:py-14">
        <ThalesDemo />
        {/* Cùng bề rộng với khung đăng nhập (max-w-sm) để hai khối thẳng hàng. */}
        <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
          <AuthPanel />
          <a href="/dung-thu" className={`${buttonClass} text-center`}>
            Dùng thử {SAMPLE_SPECS.length} bài mẫu, không cần tài khoản
          </a>
        </div>
      </main>
    )
  }

  return user?.role === 'ADMIN' ? <TeacherReviewPanel /> : <Library />
}
