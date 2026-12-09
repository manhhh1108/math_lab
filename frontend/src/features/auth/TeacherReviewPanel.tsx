import { useEffect, useState } from 'react'
import { apiFetch } from './apiClient.ts'
import { buttonClass, inputClass, panelClass, primaryButtonClass } from '../ui.ts'

interface Applicant {
  id: string
  fullName: string
  email: string
  school: string
}

const path = '/api/admin/teacher-requests'

export function TeacherReviewPanel() {
  const [rows, setRows] = useState<Applicant[] | null>(null)
  const [error, setError] = useState('')
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    apiFetch<Applicant[]>(path).then(data => {
      if (active) setRows(data)
    }).catch((e: Error) => {
      if (active) setError(e.message)
    })
    return () => { active = false }
  }, [revision])

  async function decide(id: string, approve: boolean) {
    setBusy(true)
    setError('')
    try {
      await apiFetch(path + '/' + id, {
        method: 'POST', body: JSON.stringify({ approve, reason: approve ? null : reason.trim() }),
      })
      setRows(previous => previous?.filter(row => row.id !== id) ?? [])
      setRejecting(null)
      setReason('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa lưu được quyết định.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Yêu cầu giáo viên</h1>
        <button className={buttonClass} disabled={busy} onClick={() => {
          setError('')
          setRows(null)
          setRevision(n => n + 1)
        }}>Tải lại</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {rows === null && !error && <p role="status">Đang tải…</p>}
      {rows?.length === 0 && <p>Không có yêu cầu chờ duyệt.</p>}
      {rows?.map(row => (
        <section key={row.id} aria-label={row.email} className={panelClass}>
          <h2 className="font-bold">{row.fullName}</h2>
          <p>{row.school}</p>
          <p>{row.email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={primaryButtonClass} disabled={busy} onClick={() => void decide(row.id, true)}>Duyệt</button>
            <button className={buttonClass} disabled={busy} onClick={() => { setRejecting(row.id); setReason('') }}>Từ chối</button>
          </div>
          {rejecting === row.id && (
            <form className="mt-3 grid gap-2" onSubmit={e => { e.preventDefault(); void decide(row.id, false) }}>
              <label>Lý do từ chối
                <textarea className={inputClass} required maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
              </label>
              <button className={buttonClass} disabled={busy || !reason.trim()}>Xác nhận từ chối</button>
            </form>
          )}
        </section>
      ))}
    </main>
  )
}
