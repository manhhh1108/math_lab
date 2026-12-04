import { useCallback, type FormEvent } from 'react'
import { buttonClass, inputClass, panelClass, primaryButtonClass } from '../ui.ts'
import { useRemote } from '../useRemote.ts'
import {
  classroomApi,
  type Assignment,
  type Classroom,
  type Student,
  type SubmissionResult,
} from './classroomApi.ts'
import { dueLabel, scoreLabel } from './labels.ts'
import { SubmissionDetails } from './SubmissionDetails.tsx'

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
      {data?.map((classroom) => <TaughtClassroom key={classroom.id} classroom={classroom} />)}
    </>
  )
}

function TaughtClassroom({ classroom: { id, name, joinCode } }: { classroom: Classroom }) {
  const load = useCallback(async () => {
    const [students, assignments] = await Promise.all([
      classroomApi.students(id),
      classroomApi.assignments(id),
    ])
    return { students, assignments }
  }, [id])
  const { data, error, run } = useRemote(load)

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
            <ol className="mt-2 list-decimal pl-8">
              {data.students.map((student) => (
                <li key={student.id}>{student.fullName}</li>
              ))}
            </ol>
          </details>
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
                students={data.students}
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
  students,
  onCancel,
}: {
  assignment: Assignment
  students: Student[]
  onCancel: () => void
}) {
  const { data, error, run } = useRemote(useCallback(() => classroomApi.submissions(id), [id]))

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>
          <span className="block font-medium">{title}</span>
          <span className="text-sm text-muted">
            {dueLabel(dueAt)}
            {data && `. Đã nộp ${data.length}/${students.length}`}
          </span>
        </span>
        <button type="button" onClick={onCancel} className={buttonClass}>
          Huỷ giao
        </button>
      </div>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {data && (
        <details className="mt-2">
          <summary className="cursor-pointer text-sm">Kết quả từng em</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {students.map(({ id: studentId, fullName }) => {
              const result = data.find((each) => each.studentId === studentId)
              return (
                <li key={studentId} className="rounded-lg border border-rule p-3">
                  {result ? (
                    <details>
                      <summary className="cursor-pointer">
                        {fullName}: <strong>{scoreLabel(result)}</strong>
                      </summary>
                      <div className="mt-3 flex flex-col gap-4">
                        <SubmissionDetails result={result} />
                        <ScoreForm
                          result={result}
                          onScore={(score) => void run(() => classroomApi.score(result.id, score))}
                        />
                      </div>
                    </details>
                  ) : (
                    <span className="text-muted">{fullName}: chưa nộp</span>
                  )}
                </li>
              )
            })}
          </ul>
        </details>
      )}
    </li>
  )
}

function ScoreForm({
  result,
  onScore,
}: {
  result: SubmissionResult
  onScore: (score: number) => void
}) {
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onScore(Number(new FormData(event.currentTarget).get('score')))
      }}
    >
      <input
        name="score"
        type="number"
        required
        min={0}
        max={10}
        step={0.25}
        defaultValue={result.score}
        aria-label="Điểm"
        className={`${inputClass} w-24`}
      />
      <button type="submit" className={buttonClass}>
        Lưu điểm
      </button>
    </form>
  )
}
