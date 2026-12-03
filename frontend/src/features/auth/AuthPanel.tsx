import { useState } from 'react'
import { ApiError } from './apiClient.ts'
import { useAuth, type UserRole } from './authContext.ts'

type Mode = 'login' | 'register'

/**
 * Biểu mẫu đăng nhập / đăng ký.
 *
 * <p>Lỗi hiển thị lấy thẳng từ `ProblemDetail` của Backend: `detail` làm thông
 * báo chung, còn `errors` gắn đúng vào từng ô nhập. Nhờ vậy thông điệp tiếng
 * Việt chỉ cần viết một lần, ở phía máy chủ.
 */
export function AuthPanel() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<UserRole>('STUDENT')
  const [dangGui, setDangGui] = useState(false)
  const [loiChung, setLoiChung] = useState<string | null>(null)
  const [loiTruong, setLoiTruong] = useState<Record<string, string>>({})

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setDangGui(true)
    setLoiChung(null)
    setLoiTruong({})
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register({ email, password, fullName, role })
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setLoiChung(error.message)
        setLoiTruong(error.fieldErrors)
      } else {
        setLoiChung('Không kết nối được tới máy chủ. Em kiểm tra lại mạng nhé.')
      }
    } finally {
      setDangGui(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      aria-label={mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
      className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-xl border border-slate-200 p-6 dark:border-slate-700"
    >
      <h2 className="text-lg font-semibold">
        {mode === 'login' ? 'Đăng nhập MathLab VN' : 'Tạo tài khoản mới'}
      </h2>

      {mode === 'register' && (
        <Field
          id="fullName"
          label="Họ và tên"
          value={fullName}
          onChange={setFullName}
          error={loiTruong.fullName}
          autoComplete="name"
        />
      )}

      <Field
        id="email"
        label="Email"
        type="email"
        value={email}
        onChange={setEmail}
        error={loiTruong.email}
        autoComplete="email"
      />

      <Field
        id="password"
        label="Mật khẩu"
        type="password"
        value={password}
        onChange={setPassword}
        error={loiTruong.password}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
      />

      {mode === 'register' && (
        <div className="flex flex-col gap-1">
          <label htmlFor="role" className="text-sm">
            Em là
          </label>
          <select
            id="role"
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
            className="rounded-md border border-slate-300 px-2 py-1 dark:border-slate-600"
          >
            <option value="STUDENT">Học sinh</option>
            <option value="TEACHER">Giáo viên</option>
          </select>
        </div>
      )}

      {loiChung && (
        <p role="alert" className="text-sm text-red-600">
          {loiChung}
        </p>
      )}

      <button
        type="submit"
        disabled={dangGui}
        className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
      >
        {dangGui ? 'Đang xử lý…' : mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
      </button>

      <button
        type="button"
        onClick={() => {
          setMode(mode === 'login' ? 'register' : 'login')
          setLoiChung(null)
          setLoiTruong({})
        }}
        className="text-sm text-slate-600 underline dark:text-slate-400"
      >
        {mode === 'login' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
      </button>
    </form>
  )
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  type = 'text',
  autoComplete,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  type?: string
  autoComplete?: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="rounded-md border border-slate-300 px-2 py-1 dark:border-slate-600"
      />
      {error && (
        <p id={`${id}-error`} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
