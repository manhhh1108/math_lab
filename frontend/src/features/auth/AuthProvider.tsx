import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  apiFetch,
  refreshSession,
  saveSession,
  setSessionExpiredHandler,
} from './apiClient.ts'
import {
  AuthContext,
  type AuthState,
  type TokenResponse,
  type UserSummary,
} from './authContext.ts'
import { tokenStore } from './tokenStore.ts'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null)
  const [status, setStatus] = useState<AuthState['status']>('loading')

  // Phiên chết giữa lúc đang dùng (refresh token bị thu hồi, hoặc bị phát hiện
  // tái sử dụng ở Backend) thì đưa giao diện về trạng thái khách ngay.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null)
      setStatus('anonymous')
    })
    return () => setSessionExpiredHandler(null)
  }, [])

  // Mở lại trang: nếu còn refresh token thì thử phục hồi phiên.
  useEffect(() => {
    let cancelled = false

    void (async () => {
      if (!tokenStore.getRefreshToken()) {
        if (!cancelled) setStatus('anonymous')
        return
      }
      const restored = await refreshSession()
      if (cancelled) return
      if (!restored) {
        setStatus('anonymous')
        return
      }
      try {
        const me = await apiFetch<UserSummary>('/api/auth/me')
        if (!cancelled) {
          setUser(me)
          setStatus('authenticated')
        }
      } catch {
        if (!cancelled) setStatus('anonymous')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const accept = useCallback((response: TokenResponse) => {
    saveSession(response)
    setUser(response.user)
    setStatus('authenticated')
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      accept(
        await apiFetch<TokenResponse>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
          allowRefresh: false,
        }),
      )
    },
    [accept],
  )

  const register = useCallback<AuthState['register']>(
    async (input) => {
      accept(
        await apiFetch<TokenResponse>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(input),
          allowRefresh: false,
        }),
      )
    },
    [accept],
  )

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.getRefreshToken()
    if (refreshToken) {
      try {
        await apiFetch('/api/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
          allowRefresh: false,
        })
      } catch {
        // Đăng xuất không được phép thất bại trước mặt người dùng: dù gọi API
        // lỗi thì vẫn phải xoá token ở máy họ.
      }
    }
    tokenStore.clear()
    setUser(null)
    setStatus('anonymous')
  }, [])

  const value = useMemo<AuthState>(
    () => ({ status, user, login, register, logout }),
    [status, user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

