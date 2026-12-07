import { useCallback, useEffect, useState } from 'react'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { clearDraft, loadDraft, saveDraft, specFingerprint } from './draftStore.ts'

/** Gom các thay đổi liên tiếp (kéo thanh trượt 60 lần/giây) thành một lần ghi. */
const SAVE_DELAY_MS = 500

/**
 * Tự lưu và tự mở lại bài đang làm dở.
 *
 * - Mở bài: có bản lưu khớp đề thì khôi phục, báo `restored = true`.
 * - Mỗi thay đổi: hẹn ghi sau {@link SAVE_DELAY_MS}.
 * - Trang bị ẩn (khoá màn hình, chuyển ứng dụng) hay rời bài: ghi **ngay**, vì
 *   trên điện thoại trình duyệt có thể bị tắt hẳn mà không báo trước.
 * - Bài đã xong (bước `done`) thì không ghi nữa; nộp thành công thì gọi
 *   `discard()` để xoá.
 *
 * @param key `undefined` thì không làm gì (luyện tập tự do, dùng thử)
 */
export function useDraft(runner: ExperimentRunner, key: string | undefined) {
  const [restored, setRestored] = useState(false)

  useEffect(() => {
    if (!key) return
    const fingerprint = specFingerprint(runner.spec)
    // Khôi phục là đồng bộ hoá với một hệ thống ngoài (bộ nhớ trình duyệt),
    // đúng trường hợp được phép gọi setState trong effect.
    // oxlint-disable-next-line react/set-state-in-effect
    setRestored(runner.restore(loadDraft(key, fingerprint)))

    let timer: ReturnType<typeof setTimeout> | undefined
    const flush = () => {
      if (timer === undefined) return
      clearTimeout(timer)
      timer = undefined
      if (runner.step.value !== 'done') saveDraft(key, fingerprint, runner.snapshot())
    }
    const schedule = () => {
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        if (runner.step.value !== 'done') saveDraft(key, fingerprint, runner.snapshot())
      }, SAVE_DELAY_MS)
    }
    const onHidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }

    const stop = runner.onChange(schedule)
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('pagehide', flush)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [runner, key])

  const discard = useCallback(() => {
    if (key) clearDraft(key)
  }, [key])

  return { restored, discard }
}
