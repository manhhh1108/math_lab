import { useEffect, useState } from 'react'
import type { ExperimentSpec } from '../../contracts/index.ts'
import { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'

/**
 * Tạo một `ExperimentRunner` gắn với vòng đời của component.
 *
 * <p><strong>Runner được tạo bên trong `useEffect`, không phải bằng
 * `useMemo`.</strong> Đây là điểm bắt buộc, không phải sở thích: ở chế độ
 * `StrictMode` (đang bật trong `main.tsx`), React cố tình chạy effect theo chu
 * trình <em>chạy → dọn dẹp → chạy lại</em> ngay lần gắn đầu tiên, để lộ những
 * tài nguyên bị giải phóng mà không được tạo lại.
 *
 * <p>Nếu tạo bằng `useMemo` rồi `dispose()` trong cleanup, cùng một runner sẽ
 * bị huỷ ở nhịp dọn dẹp rồi vẫn tiếp tục được dùng: mọi `Property` đã mất
 * listener nên cổng 4 bước không bao giờ mở, học sinh chốt dự đoán xong vẫn
 * thấy nút "Tiếp theo" khoá cứng.
 *
 * @param spec đề bài; đổi `spec` sẽ dựng một phiên làm việc hoàn toàn mới
 * @returns runner, hoặc `null` ở lần render đầu khi effect chưa chạy
 */
export function useExperimentRunner(spec: ExperimentSpec): ExperimentRunner | null {
  const [runner, setRunner] = useState<ExperimentRunner | null>(null)

  useEffect(() => {
    const current = new ExperimentRunner(spec)
    // Gọi setState trong effect là có chủ đích, đúng với ngoại lệ mà chính quy
    // tắc lint nêu ra: ExperimentRunner là một hệ thống bên ngoài có vòng đời
    // riêng (Property, adapter, JXG.Board) và bắt buộc phải được tạo — huỷ
    // trong cùng một effect để sống sót qua chu trình StrictMode.
    // oxlint-disable-next-line react/set-state-in-effect
    setRunner(current)

    return () => {
      // Gỡ listener của mọi Property và gọi adapter.destroy() để trả
      // JXG.Board / WebGL context khi học sinh chuyển bài (ADR-0002 §3).
      current.dispose()
      setRunner(null)
    }
  }, [spec])

  return runner
}
