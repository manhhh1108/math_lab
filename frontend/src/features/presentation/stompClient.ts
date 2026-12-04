import type { IMessage } from '@stomp/stompjs'
import { tokenStore } from '../auth/tokenStore.ts'

/**
 * Kết nối STOMP tới máy chủ trình chiếu (ADR-0004 §2.4).
 *
 * <p>Access token đi trong header của khung CONNECT chứ không phải header HTTP:
 * trình duyệt không cho đặt header khi mở WebSocket.
 *
 * <p>Thư viện STOMP được **nhập động**, không nhập ở đầu module. Trình chiếu là
 * tính năng hiếm dùng — chỉ giáo viên bật, và chỉ trong tiết học — nên không có
 * lý do gì bắt mọi học sinh tải nó kèm trang đầu. Đây cũng là lý do kỹ thuật:
 * nhập tĩnh khiến mọi màn hình bài thí nghiệm kéo theo thư viện này, làm các
 * bài test của Runner chậm tới mức hết giờ chờ.
 */

function brokerUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/ws`
}

export interface StompHandlers {
  onConnect?: () => void
  onError?: (message: string) => void
}

export interface StompConnection {
  /** Gửi một gói lên `/app/...`; bỏ qua nếu kết nối chưa sẵn sàng. */
  publish: (destination: string, body: unknown) => void
  disconnect: () => Promise<void>
}

/**
 * @param topic     đích cần nghe (một hoặc nhiều), ví dụ `/topic/presentations/ABC123`; để
 *                  `null` khi chỉ gửi — máy giáo viên không nghe lại chính
 *                  mình, nếu không sẽ tự áp lại gói vừa gửi thành một vòng lặp
 * @param onMessage nhận từng gói đã giải mã JSON
 */
export function connectStomp<T>(
  topic: string | readonly string[] | null,
  onMessage: (payload: T) => void,
  handlers: StompHandlers = {},
): StompConnection {
  let client: import('@stomp/stompjs').Client | null = null
  let disposed = false

  void (async () => {
    const { Client } = await import('@stomp/stompjs')
    // Người dùng có thể đã rời màn hình trước khi thư viện tải xong.
    if (disposed) return

    client = new Client({
      brokerURL: brokerUrl(),
      connectHeaders: { Authorization: `Bearer ${tokenStore.getAccessToken() ?? ''}` },
      // Phòng máy trường hay rớt mạng chốc lát; tự nối lại sau 3 giây.
      reconnectDelay: 3_000,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
      onConnect: () => {
        for (const each of topic === null ? [] : [topic].flat()) {
          client?.subscribe(each, (message: IMessage) => {
            try {
              onMessage(JSON.parse(message.body) as T)
            } catch {
              // Gói hỏng thì bỏ qua, không được làm sập màn hình đang chiếu.
            }
          })
        }
        handlers.onConnect?.()
      },
      onStompError: (frame) => {
        handlers.onError?.(frame.headers.message ?? 'Mất kết nối tới máy chủ trình chiếu.')
      },
      onWebSocketError: () => {
        handlers.onError?.('Không kết nối được tới máy chủ trình chiếu.')
      },
    })
    client.activate()
  })()

  return {
    publish(destination, body) {
      if (!client?.connected) return
      client.publish({ destination, body: JSON.stringify(body) })
    },
    async disconnect() {
      disposed = true
      await client?.deactivate()
    },
  }
}
