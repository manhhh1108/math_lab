/**
 * Nơi giữ token của phiên đăng nhập.
 *
 * <p><strong>Access token giữ trong bộ nhớ, không ghi ra đĩa.</strong> Nó là
 * JWT đi kèm mọi yêu cầu, nên lộ ra là dùng được ngay; để trong biến JavaScript
 * thì đóng tab là mất.
 *
 * <p><strong>Refresh token ghi vào `localStorage`</strong> để học sinh tải lại
 * trang không phải đăng nhập lại. Đây là một đánh đổi có ý thức: `localStorage`
 * đọc được bằng JavaScript nên không chống được XSS. Cách an toàn hơn là để
 * Backend trả refresh token trong cookie `HttpOnly; Secure; SameSite=Strict`
 * — việc này nằm trong GĐ6 cùng với rate limiting, vì phải sửa cả API.
 * Bù lại, cơ chế xoay vòng + phát hiện tái sử dụng ở Backend khiến một token
 * bị đánh cắp chỉ dùng được một lần rồi cả chuỗi phiên bị cắt.
 */

const REFRESH_TOKEN_KEY = 'mathlab.refreshToken'

export interface Session {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
}

let accessToken: string | null = null
let accessTokenExpiresAtMs: number | null = null

/** `localStorage` có thể ném lỗi ở chế độ ẩn danh hoặc khi bị chặn cookie. */
function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, value)
    }
  } catch {
    // Không ghi được thì phiên chỉ sống trong tab hiện tại — vẫn dùng được.
  }
}

export const tokenStore = {
  getAccessToken(): string | null {
    return accessToken
  },

  getRefreshToken(): string | null {
    return readStored(REFRESH_TOKEN_KEY)
  },

  save(session: Session): void {
    accessToken = session.accessToken
    accessTokenExpiresAtMs = Date.parse(session.accessTokenExpiresAt)
    writeStored(REFRESH_TOKEN_KEY, session.refreshToken)
  },

  clear(): void {
    accessToken = null
    accessTokenExpiresAtMs = null
    writeStored(REFRESH_TOKEN_KEY, null)
  },

  /**
   * Access token còn hạn hay không, trừ trước một khoảng an toàn.
   *
   * @param skewMs khoảng trừ trước, mặc định 30 giây, để token không hết hạn
   *               đúng lúc yêu cầu đang trên đường truyền
   */
  isAccessTokenFresh(skewMs = 30_000): boolean {
    if (accessToken === null || accessTokenExpiresAtMs === null) return false
    return accessTokenExpiresAtMs - skewMs > Date.now()
  },
}
