import { useEffect, useRef, useState } from 'react'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import type { ParameterUpdate } from './presentationApi.ts'
import { connectStomp, type StompConnection } from './stompClient.ts'
import { createThrottle } from './throttle.ts'

/** ADR-0004 §2.4 yêu cầu khoảng 15–20 gói mỗi giây. */
const BROADCAST_INTERVAL_MS = 50

export type LinkState = 'connecting' | 'live' | 'error'

/** Kết quả gắn với đúng mã phiên đã sinh ra nó. */
type Outcome = { code: string; state: 'live' | 'error' }

/**
 * Suy trạng thái lúc render thay vì gọi `setState` ngay trong effect.
 *
 * Nhờ vậy chỉ các callback của WebSocket (đúng nghĩa là sự kiện) mới đổi state,
 * và lúc đổi mã phiên thì trạng thái tự về `connecting` mà không cần thêm một
 * lượt render thừa.
 */
function linkState(code: string | null, outcome: Outcome | null): LinkState | null {
  if (!code) return null
  return outcome?.code === code ? outcome.state : 'connecting'
}

/**
 * Máy giáo viên: theo dõi mọi tham số của bài và phát xuống cả lớp.
 *
 * @param runner bài đang trình chiếu
 * @param code   mã phiên; `null` nghĩa là chưa trình chiếu
 */
export function usePresentationHost(
  runner: ExperimentRunner,
  code: string | null,
): LinkState | null {
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  useEffect(() => {
    if (!code) return

    let connection: StompConnection | null = null

    const throttle = createThrottle<ParameterUpdate>(BROADCAST_INTERVAL_MS, (update) => {
      connection?.publish(`/app/presentations/${code}`, update)
    })

    const snapshot = (): ParameterUpdate => ({
      parameters: Object.fromEntries(
        Object.entries(runner.parameterValues())
          .filter(([, value]) => typeof value === 'number')
          .map(([key, value]) => [key, value as number]),
      ),
      step: runner.step.value,
    })

    connection = connectStomp<never>(null, () => {}, {
      onConnect: () => {
        setOutcome({ code, state: 'live' })
        // Gửi ngay trạng thái hiện tại để máy vào muộn bắt kịp.
        throttle.push(snapshot())
        throttle.flush()
      },
      onError: () => setOutcome({ code, state: 'error' }),
    })

    const push = () => throttle.push(snapshot())
    const unsubscribes = [
      ...runner.spec.parameters.map((parameter) =>
        runner.parameter(parameter.key).subscribe(push),
      ),
      runner.step.subscribe(push),
    ]

    return () => {
      for (const unsubscribe of unsubscribes) unsubscribe()
      // Đẩy nốt giá trị đang chờ trước khi ngắt, để lớp không đứng ở giá trị cũ.
      throttle.flush()
      throttle.cancel()
      void connection?.disconnect()
    }
  }, [runner, code])

  return linkState(code, outcome)
}

/**
 * Máy học sinh: nhận gói của giáo viên và áp vào bài đang mở.
 *
 * @param runner bài đang xem
 * @param code   mã phiên đang theo dõi
 */
export function usePresentationViewer(
  runner: ExperimentRunner | null,
  code: string | null,
): LinkState | null {
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  // Giữ runner trong ref để kết nối không bị dựng lại mỗi lần runner đổi.
  // Gán trong effect chứ không gán lúc render: lúc render chưa chắc React đã
  // giữ lại kết quả của lần render đó.
  const runnerRef = useRef(runner)
  useEffect(() => {
    runnerRef.current = runner
  }, [runner])

  useEffect(() => {
    if (!code) return

    const connection = connectStomp<ParameterUpdate>(
      `/topic/presentations/${code}`,
      (update) => runnerRef.current?.applyRemoteParameters(update.parameters),
      {
        onConnect: () => setOutcome({ code, state: 'live' }),
        onError: () => setOutcome({ code, state: 'error' }),
      },
    )

    return () => {
      void connection.disconnect()
    }
  }, [code])

  return linkState(code, outcome)
}
