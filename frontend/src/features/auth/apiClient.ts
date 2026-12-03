import { tokenStore, type Session } from './tokenStore.ts'

/**
 * Client gọi API có tự động làm mới phiên.
 *
 * <p>Điểm thiết kế quan trọng nhất ở đây là **gộp các lần làm mới đồng thời**
 * (single-flight). Backend xoay vòng refresh token và coi việc trình lại một
 * token đã xoay vòng là dấu hiệu bị đánh cắp, nên sẽ thu hồi sạch mọi phiên
 * (xem `RefreshTokenService`). Nếu màn hình có 4 yêu cầu cùng nhận 401 và mỗi
 * yêu cầu tự gọi `/api/auth/refresh`, thì yêu cầu đầu xoay vòng thành công còn
 * ba yêu cầu sau trình lại token cũ → học sinh bị đăng xuất giữa giờ làm bài
 * dù không ai tấn công. Vì vậy mọi lời gọi cùng chờ **một** promise chung.
 */

export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  errors?: { field: string; message: string }[]
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetail | null

  constructor(status: number, problem: ProblemDetail | null) {
    super(problem?.detail ?? `Yêu cầu thất bại (HTTP ${status}).`)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }

  /** Lỗi theo từng trường, để hiện ngay cạnh ô nhập trên biểu mẫu. */
  get fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {}
    for (const error of this.problem?.errors ?? []) {
      result[error.field] ??= error.message
    }
    return result
  }
}

/** Được gọi khi phiên hết hiệu lực hẳn, để giao diện đưa về màn đăng nhập. */
let onSessionExpired: (() => void) | null = null

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler
}

/**
 * Chặn thông báo trùng. Một yêu cầu gặp 401 sẽ đi qua hai chỗ phát hiện phiên
 * chết (lúc làm mới thất bại, và lúc kiểm tra lại mã trạng thái), nên nếu
 * không có cờ này thì giao diện bị đẩy về màn đăng nhập hai lần.
 */
let daBaoPhienChet = false

/** Dọn phiên và thông báo **đúng một lần** cho giao diện. */
function expireSession(): void {
  tokenStore.clear()
  if (!daBaoPhienChet) {
    daBaoPhienChet = true
    onSessionExpired?.()
  }
}

/**
 * Lưu phiên mới. Mọi nơi đăng nhập/làm mới thành công đều phải đi qua đây để
 * cờ thông báo được mở lại cho lần hết phiên sau.
 *
 * @param session cặp token vừa nhận từ Backend
 */
export function saveSession(session: Session): void {
  daBaoPhienChet = false
  tokenStore.save(session)
}

let refreshInFlight: Promise<boolean> | null = null

/**
 * Làm mới phiên. Nhiều lời gọi chồng nhau chỉ sinh **đúng một** yêu cầu HTTP.
 *
 * @returns làm mới được hay không
 */
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= performRefresh().finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

async function performRefresh(): Promise<boolean> {
  const refreshToken = tokenStore.getRefreshToken()
  if (!refreshToken) return false

  try {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })

    if (!response.ok) {
      expireSession()
      return false
    }

    saveSession((await response.json()) as Session)
    return true
  } catch {
    // Mất mạng thì giữ nguyên token: học sinh ở phòng máy hay bị ngắt chốc lát,
    // xoá phiên ngay sẽ bắt đăng nhập lại một cách vô lý.
    return false
  }
}

async function parseProblem(response: Response): Promise<ProblemDetail | null> {
  try {
    return (await response.json()) as ProblemDetail
  } catch {
    return null
  }
}

interface ApiFetchOptions extends RequestInit {
  /** Đặt false cho chính các endpoint xác thực, để tránh đệ quy. */
  allowRefresh?: boolean
}

/**
 * Gọi API kèm access token; nếu gặp 401 thì làm mới phiên và thử lại **một lần**.
 *
 * @param path đường dẫn bắt đầu bằng `/api`
 * @returns dữ liệu đã giải mã JSON, hoặc `undefined` với phản hồi 204
 * @throws ApiError kèm ProblemDetail của Backend
 */
export async function apiFetch<T>(
  path: string,
  { allowRefresh = true, ...init }: ApiFetchOptions = {},
): Promise<T> {
  // Token sắp hết hạn thì làm mới trước, đỡ mất một vòng 401 vô ích.
  if (allowRefresh && tokenStore.getRefreshToken() && !tokenStore.isAccessTokenFresh()) {
    await refreshSession()
  }

  let response = await send(path, init)

  if (response.status === 401 && allowRefresh && tokenStore.getRefreshToken()) {
    if (await refreshSession()) {
      response = await send(path, init)
    }
  }

  if (response.status === 401) {
    expireSession()
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseProblem(response))
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

function send(path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const accessToken = tokenStore.getAccessToken()
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  return fetch(path, { ...init, headers })
}
