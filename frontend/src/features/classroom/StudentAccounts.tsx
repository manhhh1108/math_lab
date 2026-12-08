import { useState, type FormEvent } from 'react'
import { buttonClass, errorMessage, inputClass, primaryButtonClass } from '../ui.ts'
import { classroomApi, type LoginSlip, type Student } from './classroomApi.ts'

/**
 * Giáo viên tạo tài khoản cho cả lớp từ danh sách họ tên.
 *
 * Học sinh lớp 6–7 thường chưa có email, nên không tự đăng ký được. Giáo viên dán danh
 * sách lớp (chép từ sổ điểm hay Excel), máy tạo tên đăng nhập và mật khẩu cho từng em,
 * rồi in phiếu phát tay.
 */
export function CreateStudents({
  classroomId,
  classroomName,
  onCreated,
}: {
  classroomId: string
  classroomName: string
  onCreated: () => void
}) {
  const [names, setNames] = useState('')
  const [slips, setSlips] = useState<LoginSlip[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function create(event: FormEvent) {
    event.preventDefault()
    const list = names
      .split('\n')
      .map((name) => name.trim())
      .filter(Boolean)
    if (list.length === 0) {
      setError('Hãy nhập ít nhất một họ tên.')
      return
    }
    setBusy(true)
    setError('')
    try {
      setSlips(await classroomApi.createStudents(classroomId, list))
      setNames('')
      onCreated()
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="mt-2">
      <summary className="cursor-pointer">Tạo tài khoản cho học sinh (không cần email)</summary>
      <form onSubmit={create} className="mt-3 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Họ tên học sinh, mỗi dòng một em (tối đa 60 em)
          <textarea
            rows={6}
            value={names}
            onChange={(event) => setNames(event.target.value)}
            placeholder={'Nguyễn Minh Khôi\nTrần Thu Hà'}
            className={inputClass}
          />
        </label>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${primaryButtonClass} self-start`}>
          Tạo tài khoản
        </button>
      </form>
      {slips && <LoginSlips slips={slips} classroomName={classroomName} />}
    </details>
  )
}

/**
 * Nút "Cấp lại mật khẩu" cạnh tên một em trong danh sách lớp.
 *
 * Chỉ hiện với tài khoản do giáo viên tạo (có tên đăng nhập). Máy chủ cũng tự kiểm tra
 * lại, nút ẩn ở đây chỉ để giao diện gọn.
 */
export function ResetPassword({
  classroomId,
  classroomName,
  student,
}: {
  classroomId: string
  classroomName: string
  student: Student
}) {
  const [slip, setSlip] = useState<LoginSlip | null>(null)
  const [error, setError] = useState('')
  if (!student.username) return null
  const username = student.username

  async function reset() {
    if (
      !window.confirm(
        `Cấp mật khẩu mới cho ${student.fullName}? Mật khẩu cũ sẽ hết dùng được và em bị đăng xuất khỏi mọi máy.`,
      )
    ) {
      return
    }
    setError('')
    try {
      const { password } = await classroomApi.resetPassword(classroomId, student.id)
      setSlip({ fullName: student.fullName, username, password })
    } catch (reason) {
      setError(errorMessage(reason))
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void reset()}
        aria-label={`Cấp lại mật khẩu cho ${student.fullName}`}
        className={`${buttonClass} ml-2`}
      >
        Cấp lại mật khẩu
      </button>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {slip && <LoginSlips slips={[slip]} classroomName={classroomName} />}
    </>
  )
}

/**
 * Phiếu đăng nhập để in và cắt rời, mỗi em một phiếu.
 *
 * Khi in, trang chỉ in các phiếu (quy tắc `.phieu-dang-nhap` trong `index.css`), không in
 * menu hay danh sách lớp.
 */
function LoginSlips({ slips, classroomName }: { slips: LoginSlip[]; classroomName: string }) {
  const address = window.location.origin
  return (
    <div className="phieu-dang-nhap mt-4 flex flex-col gap-3">
      <p role="status" className="font-medium text-warn print:hidden">
        Mật khẩu chỉ hiện lần này: máy chủ không lưu lại được. Hãy in hoặc chụp lại trước khi
        rời trang. Em nào mất phiếu thì bấm "Cấp lại mật khẩu".
      </p>
      <button
        type="button"
        onClick={() => window.print()}
        className={`${primaryButtonClass} self-start print:hidden`}
      >
        In phiếu
      </button>
      <ul aria-label="Phiếu đăng nhập" className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">
        {slips.map(({ fullName, username, password }) => (
          <li
            key={username}
            className="break-inside-avoid rounded-lg border-2 border-dashed border-rule p-3 text-sm"
          >
            <span className="block font-semibold">{fullName}</span>
            <span className="block text-muted">Lớp: {classroomName}</span>
            <span className="block">Vào trang: {address}</span>
            <span className="block">
              Tên đăng nhập: <strong className="font-mono text-base">{username}</strong>
            </span>
            <span className="block">
              Mật khẩu: <strong className="font-mono text-base">{password}</strong>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
