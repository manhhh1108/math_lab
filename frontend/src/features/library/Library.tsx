import { useEffect, useState, type FormEvent } from 'react'
import { ExperimentSpecSchema, SAMPLE_SPECS, type ExperimentSpec } from '../../contracts/index.ts'
import { useAuth } from '../auth/authContext.ts'
import { Classrooms } from '../classroom/Classrooms.tsx'
import { ExperimentRunnerView } from '../runner/ExperimentRunnerView.tsx'
import { draftKey } from '../runner/draftStore.ts'
import {
  experimentApi,
  type ExperimentSummary,
  type SavedExperiment,
  type Scope,
} from './experimentApi.ts'
import { ExperimentCard } from './ExperimentCard.tsx'
import { ExperimentBuilder } from '../builder/ExperimentBuilder.tsx'
import { PresentationControl } from '../presentation/PresentationControl.tsx'
import { TeacherTools } from './TeacherTools.tsx'
import { buttonClass, errorMessage, inputClass } from '../ui.ts'

const SAMPLES = SAMPLE_SPECS.map((spec) => ExperimentSpecSchema.parse(spec))

type Tab = 'SAMPLES' | 'CLASSES' | Scope

const TABS: { id: Tab; label: string; teacherOnly?: boolean }[] = [
  { id: 'SAMPLES', label: 'Bài mẫu' },
  { id: 'PUBLIC', label: 'Thư viện chung' },
  { id: 'MINE', label: 'Bài của tôi', teacherOnly: true },
  { id: 'CLASSES', label: 'Lớp học' },
]

/** Bài đang mở; `saved` trống nghĩa là bài mẫu chưa lưu lên máy chủ. */
interface Opened {
  spec: ExperimentSpec
  saved?: SavedExperiment
  /** Có giá trị khi học sinh đang làm bài được giao và sẽ nộp. */
  assignmentId?: string
}

/**
 * @param guest dùng thử không tài khoản: chỉ có bài mẫu, không có gì cần máy chủ
 */
export function Library({ guest = false }: { guest?: boolean }) {
  const { user } = useAuth()
  const isTeacher = !guest && (user?.role === 'TEACHER' || user?.role === 'ADMIN')
  const [tab, setTab] = useState<Tab>('SAMPLES')
  const [opened, setOpened] = useState<Opened | null>(null)
  const [presentCode, setPresentCode] = useState<string | null>(null)
  const [building, setBuilding] = useState<{ initial?: SavedExperiment } | null>(null)

  if (building) {
    return (
      <ExperimentBuilder
        initial={building.initial}
        onCancel={() => setBuilding(null)}
        onSaved={(saved) => {
          setBuilding(null)
          setOpened({ spec: saved.spec, saved })
        }}
      />
    )
  }

  if (opened) {
    const close = () => {
      setPresentCode(null)
      setOpened(null)
    }
    return (
      <>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pt-6">
          <button type="button" onClick={close} className={buttonClass}>
            {tab === 'CLASSES' ? 'Về lớp học' : 'Về thư viện'}
          </button>
          {isTeacher && (
            <TeacherTools
              spec={opened.spec}
              initial={opened.saved}
              onRemoved={close}
              // Giữ nguyên đề đang mở trừ khi nội dung thật sự đổi, để không mất bài đang làm dở.
              onChange={(saved, restored) =>
                setOpened({ ...opened, saved, ...(restored ? { spec: saved.spec } : {}) })
              }
            />
          )}
          {isTeacher && opened.saved?.canEdit && (
            <button
              type="button"
              onClick={() => setBuilding({ initial: opened.saved })}
              className={buttonClass}
            >
              Sửa bài
            </button>
          )}
          {isTeacher && (
            <PresentationControl
              experimentId={opened.saved?.id ?? null}
              code={presentCode}
              onChange={setPresentCode}
            />
          )}
        </div>
        <ExperimentRunnerView
          spec={opened.spec}
          assignmentId={opened.assignmentId}
          draftKey={
            opened.assignmentId && user ? draftKey(user.id, opened.assignmentId) : undefined
          }
          presentation={presentCode ? { code: presentCode, role: 'host' } : undefined}
        />
      </>
    )
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-bold">Hôm nay em thí nghiệm gì?</h1>
        {isTeacher && (
          <button type="button" onClick={() => setBuilding({})} className={buttonClass}>
            Soạn bài mới
          </button>
        )}
      </div>
      <nav aria-label="Nguồn bài thí nghiệm" className="flex flex-wrap gap-2">
        {TABS.filter(({ id, teacherOnly }) =>
          guest ? id === 'SAMPLES' : isTeacher || !teacherOnly,
        ).map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'true' : undefined}
            onClick={() => setTab(id)}
            className={`${buttonClass} aria-[current]:border-accent aria-[current]:bg-accent aria-[current]:text-on-accent`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'CLASSES' ? (
        <Classrooms onOpen={(spec, assignmentId) => setOpened({ spec, assignmentId })} />
      ) : tab === 'SAMPLES' ? (
        <ExperimentList
          items={SAMPLES.map((spec) => ({ ...spec, id: spec.title, engine: spec.scene.engine }))}
          onOpen={(title) => setOpened({ spec: SAMPLES.find((spec) => spec.title === title)! })}
        />
      ) : (
        <RemoteList
          key={tab}
          scope={tab}
          onOpen={(saved) => setOpened({ spec: saved.spec, saved })}
        />
      )}
    </main>
  )
}

function RemoteList({
  scope,
  onOpen,
}: {
  scope: Scope
  onOpen: (experiment: SavedExperiment) => void
}) {
  const [filter, setFilter] = useState({ q: '', grade: '' })
  const [items, setItems] = useState<ExperimentSummary[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // Kết quả của lần tìm cũ về muộn không được đè lên lần tìm mới.
    let stale = false
    experimentApi.search(scope, filter.q, filter.grade).then(
      (found) => {
        if (stale) return
        setItems(found)
        setError('')
      },
      (reason: unknown) => {
        if (!stale) setError(errorMessage(reason))
      },
    )
    return () => {
      stale = true
    }
  }, [scope, filter])

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setFilter({ q: String(data.get('q')), grade: String(data.get('grade')) })
  }

  return (
    <>
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input name="q" type="search" aria-label="Tên bài" placeholder="Tên bài" className={inputClass} />
        <select name="grade" aria-label="Khối lớp" className={inputClass}>
          <option value="">Mọi lớp</option>
          {[6, 7, 8, 9].map((grade) => (
            <option key={grade} value={grade}>
              Lớp {grade}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonClass}>
          Tìm
        </button>
      </form>

      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {items ? (
        <ExperimentList
          items={items}
          onOpen={(id) =>
            experimentApi.open(id).then(onOpen, (reason: unknown) => setError(errorMessage(reason)))
          }
        />
      ) : (
        !error && <p role="status">Đang tải…</p>
      )}
    </>
  )
}

function ExperimentList({
  items,
  onOpen,
}: {
  items: ExperimentSummary[]
  onOpen: (id: string) => void
}) {
  if (items.length === 0) return <p>Chưa có bài nào.</p>
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.id}>
          <ExperimentCard item={item} onOpen={() => onOpen(item.id)} />
        </li>
      ))}
    </ul>
  )
}
