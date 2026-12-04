import type { ReactNode } from 'react'
import { AuthPanel } from './features/auth/AuthPanel.tsx'
import { AuthProvider } from './features/auth/AuthProvider.tsx'
import { useAuth } from './features/auth/authContext.ts'
import { ThalesDemo } from './features/auth/ThalesDemo.tsx'
import { Library } from './features/library/Library.tsx'
import { SharedExperiment } from './features/library/SharedExperiment.tsx'
import { FollowPresentation } from './features/presentation/FollowPresentation.tsx'
import { buttonClass } from './features/ui.ts'

/** Cả ứng dụng chỉ có vài đường dẫn riêng nên chưa cần thư viện định tuyến. */
const SHARE_TOKEN = /^\/share\/([\w-]+)$/.exec(window.location.pathname)?.[1]
const PRESENT_CODE = /^\/trinh-chieu\/?([A-Za-z0-9]*)$/.exec(window.location.pathname)?.[1]

export default function App() {
  return (
    <AuthProvider>
      <div className="paper-grid min-h-svh">
        <TopBar />
        {SHARE_TOKEN ? (
          <SharedExperiment token={SHARE_TOKEN} />
        ) : PRESENT_CODE !== undefined ? (
          <SignedIn reason="Em đăng nhập để vào xem thầy cô trình chiếu.">
            <FollowPresentation initialCode={PRESENT_CODE || undefined} />
          </SignedIn>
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
                ({user.role === 'STUDENT' ? 'Học sinh' : 'Giáo viên'})
              </span>
            </span>
            <button type="button" onClick={() => void logout()} className={buttonClass}>
              Đăng xuất
            </button>
          </span>
        )}
      </div>
    </header>
  )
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

function Home() {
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
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-8 md:grid-cols-[1.3fr_1fr] md:py-14">
        <ThalesDemo />
        <AuthPanel />
      </main>
    )
  }

  return <Library />
}
