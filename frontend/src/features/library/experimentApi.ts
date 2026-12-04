import { ExperimentSpecSchema, type Engine, type ExperimentSpec } from '../../contracts/index.ts'
import { apiFetch } from '../auth/apiClient.ts'

export type Visibility = 'PRIVATE' | 'UNLISTED' | 'PUBLIC'
export type Scope = 'PUBLIC' | 'MINE'

export interface ExperimentSummary {
  id: string
  title: string
  description?: string
  grade: number
  engine: Engine
}

export interface VersionSummary {
  versionNumber: number
  changeNote?: string
  createdAt: string
}

export interface SavedExperiment {
  id: string
  visibility: Visibility
  /** Khoá lạc quan: gửi lại khi lưu để Backend phát hiện tab khác đã sửa. */
  version: number
  /** Số thứ tự của phiên bản nội dung đang dùng. */
  versionNumber: number
  canEdit: boolean
  spec: ExperimentSpec
}

const post = (body: unknown = {}) => ({ method: 'POST', body: JSON.stringify(body) })

/** Dữ liệu từ mạng cũng phải qua hợp đồng, y như bài mẫu đóng gói sẵn. */
const checked = async (response: Promise<SavedExperiment>): Promise<SavedExperiment> => {
  const experiment = await response
  return { ...experiment, spec: ExperimentSpecSchema.parse(experiment.spec) }
}

const at = (id: string, rest = '') => `/api/experiments/${id}${rest}`

export const experimentApi = {
  search: async (scope: Scope, q: string, grade: string): Promise<ExperimentSummary[]> => {
    const query = new URLSearchParams({ scope, size: '50' })
    if (q) query.set('q', q)
    if (grade) query.set('grade', grade)
    const found = await apiFetch<{ items: ExperimentSummary[] }>(`/api/experiments?${query}`)
    return found.items
  },
  open: (id: string) => checked(apiFetch(at(id))),
  create: (spec: ExperimentSpec) => checked(apiFetch('/api/experiments', post({ spec }))),
  /** Lưu bản sửa. `version` là khoá lạc quan: Backend từ chối nếu tab khác đã ghi trước. */
  save: ({ id, version, visibility }: SavedExperiment, spec: ExperimentSpec) =>
    checked(
      apiFetch(at(id), { method: 'PUT', body: JSON.stringify({ spec, version, visibility }) }),
    ),
  fork: (id: string) => checked(apiFetch(at(id, '/fork'), post())),
  setVisibility: ({ id, spec, version }: SavedExperiment, visibility: Visibility) =>
    checked(
      apiFetch(at(id), { method: 'PUT', body: JSON.stringify({ spec, version, visibility }) }),
    ),
  history: (id: string) => apiFetch<VersionSummary[]>(at(id, '/versions')),
  /** Chép nội dung một phiên bản cũ thành phiên bản mới nhất. */
  restore: ({ id, version }: SavedExperiment, versionNumber: number) =>
    checked(apiFetch(at(id, `/versions/${versionNumber}/restore`), post({ version }))),
  remove: (id: string) => apiFetch<void>(at(id), { method: 'DELETE' }),
  share: (id: string) => apiFetch<{ token: string }>(at(id, '/share-links'), post()),
  revokeShares: (id: string) => apiFetch<void>(at(id, '/share-links'), { method: 'DELETE' }),
}
