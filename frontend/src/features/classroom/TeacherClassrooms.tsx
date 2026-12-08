import { useCallback, useState, type FormEvent } from 'react'
import { buttonClass, inputClass, panelClass, primaryButtonClass } from '../ui.ts'
import { useRemote } from '../useRemote.ts'
import { CreateStudents, ResetPassword } from './StudentAccounts.tsx'
import { AssignmentReport } from './AssignmentReport.tsx'
import {
  classroomApi,
  type Assignment,
  type AssignmentSummary,
  type Classroom,
  type Student,
} from './classroomApi.ts'
import { useSubmissionNotices } from './useSubmissionNotices.ts'
import { dueLabel, summaryLabel } from './labels.ts'

export function TeacherClassrooms() {
  const { data, error, run } = useRemote(classroomApi.mine)

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const created = await run(() =>
      classroomApi.create(String(fields.get('name')), Number(fields.get('grade'))),
    )
    if (created) form.reset()
  }

  return (
    <>
      <form onSubmit={create} className={`${panelClass} flex flex-wrap items-end gap-3`}>
        <label className="flex flex-col gap-1 text-sm">
          Tên lớp
          <input name="name" required maxLength={100} placeholder="7A1" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Khối
          <select name="grade" className={inputClass}>
            {[6, 7, 8, 9].map((grade) => (
              <option key={grade}>{grade}</option>
            ))}
          </select>
        </label>
        <button type="submit" className={primaryButtonClass}>
          Tạo lớp
        </button>
      </form>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {!data && !error && <p role="status">Đang tải…</p>}
      {data?.length === 0 && <p>Thầy cô chưa có lớp nào.</p>}
      {data?.map((classroom) => (
        <TaughtClassroom key={classroom.id} classroom={classroom} />
      ))}
    </>
  )
}

function TaughtClassroom({ classroom: { id, name, joinCode } }: { classroom: Classroom }) {
  const load = useCallback(async () => {
    const [students, assignments, summaries] = await Promise.all([
      classroomApi.students(id),
      classroomApi.assignments(id),
      classroomApi.summaries(id),
    ])
    return { students, assignments, summaries }
  }, [id])
  const { data, error, run, reload } = useRemote(load)
  const [revision, setRevision] = useState(0)
  useSubmissionNotices(data?.assignments.map((assignment) => assignment.id) ?? [], () => {
    reload()
    setRevision((current) => current + 1)
  })

  return (
    <section className={panelClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-2xl font-bold">Lớp {name}</h2>
        <p>
          Mã vào lớp{' '}
          <strong className="font-display text-2xl tracking-widest text-accent">{joinCode}</strong>
        </p>
      </div>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {data && (
        <>
          <details className="mt-2">
            <summary className="cursor-pointer">{data.students.length} học sinh</summary>
            <ol className="mt-2 flex list-decimal flex-col gap-1 pl-8">
              {data.students.map((student) => (
                <li key={student.id}>
                  {student.fullName}
                  {student.username && (
                    <span className="ml-2 font-mono text-sm text-muted">{student.username}</span>
                  )}
                  <ResetPassword classroomId={id} classroomName={name} student={student} />
                </li>
              ))}
            </ol>
          </details>
          <CreateStudents classroomId={id} classroomName={name} onCreated={reload} />
          {data.assignments.length === 0 && (
            <p className="mt-3 text-muted">
              Chưa giao bài nào. Mở một bài trong "Bài của tôi" rồi chọn "Giao cho lớp".
            </p>
          )}
          <ul className="mt-3 divide-y divide-rule">
            {data.assignments.map((assignment) => (
              <GivenAssignment
                key={assignment.id}
                assignment={assignment}
                summary={data.summaries.find(({ assignmentId }) => assignmentId === assignment.id)}
                students={data.students}
                classroomName={name}
                revision={revision}
                onCancel={() => {
                  if (window.confirm('Huỷ giao bài này và xoá mọi bài đã nộp?')) {
                    void run(() => classroomApi.cancelAssignment(assignment.id))
                  }
                }}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function GivenAssignment({
  assignment: { id, title, dueAt },
  summary,
  students,
  classroomName,
  revision,
  onCancel,
}: {
  assignment: Assignment
  summary?: AssignmentSummary
  students: Student[]
  classroomName: string
  revision: number
  onCancel: () => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>
          <span className="block font-medium">{title}</span>
          <span className="text-sm text-muted">
            {dueLabel(dueAt)}
            {summary && `. ${summaryLabel(summary, students.length)}`}
          </span>
        </span>
        <span className="flex gap-2">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className={buttonClass}
          >
            Kết quả
          </button>
          <button type="button" onClick={onCancel} className={buttonClass}>
            Huỷ giao
          </button>
        </span>
      </div>
      {open && (
        <AssignmentReport
          assignmentId={id}
          assignmentTitle={title}
          classroomName={classroomName}
          students={students}
          revision={revision}
        />
      )}
    </li>
  )
}
