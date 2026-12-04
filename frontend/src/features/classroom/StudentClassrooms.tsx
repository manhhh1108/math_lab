import { useCallback, useState, type FormEvent } from 'react'
import { inputClass, panelClass, primaryButtonClass, buttonClass, errorMessage } from '../ui.ts'
import { useRemote } from '../useRemote.ts'
import { classroomApi, type Assignment, type Classroom, type SubmissionResult } from './classroomApi.ts'
import type { OpenAssigned } from './Classrooms.tsx'
import { dueLabel, scoreLabel } from './labels.ts'
import { SubmissionDetails } from './SubmissionDetails.tsx'

const load = async () => {
  const [classrooms, submissions] = await Promise.all([
    classroomApi.mine(),
    classroomApi.mySubmissions(),
  ])
  return { classrooms, submissions }
}

export function StudentClassrooms({ onOpen }: { onOpen: OpenAssigned }) {
  const { data, error, run } = useRemote(load)

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const code = String(new FormData(form).get('code'))
    if (await run(() => classroomApi.join(code))) form.reset()
  }

  return (
    <>
      <form onSubmit={join} className={`${panelClass} flex flex-wrap items-end gap-3`}>
        <label className="flex flex-col gap-1 text-sm">
          Mã lớp thầy cô đưa
          <input
            name="code"
            required
            maxLength={8}
            autoComplete="off"
            className={`${inputClass} w-40 text-lg uppercase`}
          />
        </label>
        <button type="submit" className={primaryButtonClass}>
          Vào lớp
        </button>
      </form>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {!data && !error && <p role="status">Đang tải…</p>}
      {data?.classrooms.length === 0 && (
        <p>Em chưa vào lớp nào. Hãy nhập mã lớp để nhận bài thầy cô giao.</p>
      )}
      {data?.classrooms.map((classroom) => (
        <JoinedClassroom
          key={classroom.id}
          classroom={classroom}
          submissions={data.submissions}
          onOpen={onOpen}
        />
      ))}
    </>
  )
}

function JoinedClassroom({
  classroom,
  submissions,
  onOpen,
}: {
  classroom: Classroom
  submissions: SubmissionResult[]
  onOpen: OpenAssigned
}) {
  const { data, error } = useRemote(
    useCallback(() => classroomApi.assignments(classroom.id), [classroom.id]),
  )
  return (
    <section className={panelClass}>
      <h2 className="text-2xl font-bold">Lớp {classroom.name}</h2>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {data?.length === 0 && <p className="mt-2">Thầy cô chưa giao bài nào.</p>}
      <ul className="divide-y divide-rule">
        {data?.map((assignment) => (
          <AssignedItem
            key={assignment.id}
            assignment={assignment}
            result={submissions.find((each) => each.assignmentId === assignment.id)}
            onOpen={onOpen}
          />
        ))}
      </ul>
    </section>
  )
}

function AssignedItem({
  assignment: { id, title, dueAt },
  result,
  onOpen,
}: {
  assignment: Assignment
  result?: SubmissionResult
  onOpen: OpenAssigned
}) {
  const [error, setError] = useState('')
  const [late] = useState(() => dueAt !== undefined && new Date(dueAt) < new Date())
  const practice = result !== undefined || late

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <span>
        <span className="block font-medium">{title}</span>
        <span className="text-sm text-muted">
          {result ? scoreLabel(result) : late ? 'Đã hết hạn nộp' : dueLabel(dueAt)}
        </span>
      </span>
      <button
        type="button"
        className={practice ? buttonClass : primaryButtonClass}
        onClick={() =>
          classroomApi.openAssignment(id).then(
            (spec) => onOpen(spec, practice ? undefined : id),
            (reason: unknown) => setError(errorMessage(reason)),
          )
        }
      >
        {practice ? 'Luyện tập lại' : 'Làm bài'}
      </button>
      {error && (
        <p role="alert" className="w-full text-danger">
          {error}
        </p>
      )}
      {result && (
        <details className="w-full">
          <summary className="cursor-pointer text-sm">Xem bài đã nộp</summary>
          <div className="mt-3">
            <SubmissionDetails result={result} />
          </div>
        </details>
      )}
    </li>
  )
}
