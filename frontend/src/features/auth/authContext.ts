import { createContext, useContext } from 'react'
import type { Session } from './tokenStore.ts'

/**
 * Context và kiểu dữ liệu của phiên đăng nhập.
 *
 * <p>Tách khỏi `AuthProvider.tsx` để file đó chỉ xuất duy nhất một component —
 * điều kiện để Fast Refresh của Vite hoạt động khi sửa giao diện.
 */

export type UserRole = 'TEACHER' | 'STUDENT' | 'ADMIN'

export interface UserSummary {
  id: string
  /** Trống với tài khoản học sinh do giáo viên tạo. */
  email?: string
  /** Tên đăng nhập trên phiếu; trống nếu em tự đăng ký bằng email. */
  username?: string
  fullName: string
  role: UserRole
  teacherRequest?: { status: 'PENDING' | 'APPROVED' | 'REJECTED'; reason?: string } | null
}

export interface TokenResponse extends Session {
  user: UserSummary
}

export interface AuthState {
  /** `loading` chỉ xuất hiện lúc mở trang, khi đang thử phục hồi phiên cũ. */
  status: 'loading' | 'authenticated' | 'anonymous'
  user: UserSummary | null
  /** @param login email hoặc tên đăng nhập */
  login: (login: string, password: string) => Promise<void>
  register: (input: {
    email: string
    password: string
    fullName: string
    role: UserRole
    /** Bắt buộc khi đăng ký làm giáo viên. */
    school?: string
  }) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

/**
 * @returns trạng thái đăng nhập hiện tại
 * @throws nếu dùng ngoài phạm vi `<AuthProvider>`
 */
export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth phải được dùng bên trong <AuthProvider>.')
  }
  return value
}
