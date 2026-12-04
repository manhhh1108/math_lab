import { useState } from 'react'
import type { ExperimentSpec } from '../../contracts/index.ts'
import { AssignForm } from '../classroom/AssignForm.tsx'
import { experimentApi, type SavedExperiment, type Visibility } from './experimentApi.ts'
import { buttonClass, errorMessage, inputClass } from '../ui.ts'

/** Lưu, sao chép, chia sẻ và xoá bài đang mở. */
export function TeacherTools({
  spec,
  initial,
  onRemoved,
}: {
  spec: ExperimentSpec
  initial?: SavedExperiment
  onRemoved: () => void
}) {
  const [saved, setSaved] = useState(initial)
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  const button = (label: string, action: () => Promise<void>) => (
    <button type="button" disabled={busy} onClick={() => void run(action)} className={buttonClass}>
      {label}
    </button>
  )

  return (
    <>
      {!saved &&
        button('Lưu vào bài của tôi', async () => setSaved(await experimentApi.create(spec)))}

      {saved &&
        !saved.canEdit &&
        button('Sao chép vào bài của tôi', async () =>
          setSaved(await experimentApi.fork(saved.id)),
        )}

      {saved?.canEdit && (
        <>
          <select
            aria-label="Ai xem được"
            value={saved.visibility}
            disabled={busy}
            onChange={(event) => {
              const visibility = event.target.value as Visibility
              void run(async () =>
                setSaved(await experimentApi.setVisibility(saved, visibility)),
              )
            }}
            className={inputClass}
          >
            <option value="PRIVATE">Chỉ mình tôi</option>
            <option value="UNLISTED">Không hiện trong thư viện</option>
            <option value="PUBLIC">Mọi người</option>
          </select>
          {button('Tạo link chia sẻ', async () => {
            const { token } = await experimentApi.share(saved.id)
            setLink(`${window.location.origin}/share/${token}`)
          })}
          {button('Thu hồi mọi link', async () => {
            await experimentApi.revokeShares(saved.id)
            setLink('')
          })}
          {button('Xoá bài', async () => {
            if (!window.confirm('Xoá bài này cùng mọi phiên bản?')) return
            await experimentApi.remove(saved.id)
            onRemoved()
          })}
        </>
      )}

      {saved && <AssignForm experimentId={saved.id} />}

      {link && (
        <input
          readOnly
          aria-label="Link chia sẻ"
          value={link}
          onFocus={(event) => event.target.select()}
          className={`${inputClass} w-full`}
        />
      )}
      {error && (
        <p role="alert" className="w-full text-sm text-danger">
          {error}
        </p>
      )}
    </>
  )
}
