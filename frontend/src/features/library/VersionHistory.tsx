import { useCallback } from 'react'
import { buttonClass } from '../ui.ts'
import { useRemote } from '../useRemote.ts'
import { experimentApi, type SavedExperiment } from './experimentApi.ts'

const when = (createdAt: string) =>
  new Date(createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

/**
 * Các phiên bản của một bài, mới nhất ở trên.
 *
 * Khôi phục không xoá gì: máy chủ chép nội dung cũ thành một phiên bản mới,
 * nên lớp đã được giao phiên bản nào vẫn giữ đúng phiên bản đó.
 */
export function VersionHistory({
  saved,
  onRestored,
}: {
  saved: SavedExperiment
  onRestored: (restored: SavedExperiment) => void
}) {
  const load = useCallback(() => experimentApi.history(saved.id), [saved.id])
  const { data, error, run } = useRemote(load)

  return (
    <section aria-label="Lịch sử phiên bản" className="w-full rounded-lg border border-rule p-3">
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {!data && !error && <p role="status">Đang tải…</p>}
      <ol className="flex flex-col divide-y divide-rule">
        {data?.map(({ versionNumber, changeNote, createdAt }) => (
          <li key={versionNumber} className="flex flex-wrap items-center gap-3 py-2 text-sm">
            <span className="font-medium">Phiên bản {versionNumber}</span>
            <span className="grow text-muted">
              {when(createdAt)}
              {changeNote && `. ${changeNote}`}
            </span>
            {versionNumber === saved.versionNumber ? (
              <span className="text-ok">Đang dùng</span>
            ) : (
              <button
                type="button"
                className={buttonClass}
                aria-label={`Khôi phục phiên bản ${versionNumber}`}
                onClick={() =>
                  void run(async () =>
                    onRestored(await experimentApi.restore(saved, versionNumber)),
                  )
                }
              >
                Khôi phục
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
