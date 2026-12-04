import { useState, type FormEvent } from 'react'
import { buttonClass, errorMessage, inputClass } from '../ui.ts'
import { useRemote } from '../useRemote.ts'
import { classroomApi } from './classroomApi.ts'

/** Giao bài đang mở cho một lớp của giáo viên. */
export function AssignForm({ experimentId }: { experimentId: string }) {
  const [open, setOpen] = useState(false)
  return open ? (
    <AssignFields experimentId={experimentId} />
  ) : (
    <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
      Giao cho lớp
    </button>
  )
}

function AssignFields({ experimentId }: { experimentId: string }) {
  const { data: classrooms, error } = useRemote(classroomApi.mine)
  const [message, setMessage] = useState('')

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const classroomId = String(fields.get('classroom'))
    const dueAt = String(fields.get('dueAt'))
    try {
      await classroomApi.assign(
        classroomId,
        experimentId,
        dueAt ? new Date(dueAt).toISOString() : undefined,
      )
      setMessage(`Đã giao cho lớp ${classrooms?.find(({ id }) => id === classroomId)?.name}.`)
    } catch (reason) {
      setMessage(errorMessage(reason))
    }
  }

  if (error) return <p role="alert" className="text-danger">{error}</p>
  if (!classrooms) return <p role="status">Đang tải danh sách lớp…</p>
  if (classrooms.length === 0) return <p>Hãy tạo lớp trong mục "Lớp học" trước.</p>
  return (
    <form onSubmit={assign} className="flex w-full flex-wrap items-center gap-3">
      <select name="classroom" aria-label="Lớp" className={inputClass}>
        {classrooms.map(({ id, name }) => (
          <option key={id} value={id}>
            Lớp {name}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-sm">
        Hạn nộp (không bắt buộc)
        <input name="dueAt" type="datetime-local" className={inputClass} />
      </label>
      <button type="submit" className={buttonClass}>
        Giao bài
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  )
}
