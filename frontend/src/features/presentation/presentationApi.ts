import { ExperimentSpecSchema, type ExperimentSpec } from '../../contracts/index.ts'
import { apiFetch } from '../auth/apiClient.ts'

export interface PresentationSession {
  sessionCode: string
  experimentVersionId: string
}

export interface JoinedPresentation extends PresentationSession {
  /** Đề bài đã được Backend lọc bỏ đáp án. */
  spec: ExperimentSpec
}

/** Gói tham số giáo viên đẩy xuống (khớp RealtimeDtos.ParameterUpdate). */
export interface ParameterUpdate {
  parameters: Record<string, number>
  step: string
}

/**
 * @param experimentId bài cần trình chiếu; máy chủ tự ghim phiên bản hiện hành
 */
export function openSession(experimentId: string): Promise<PresentationSession> {
  return apiFetch<PresentationSession>('/api/presentations', {
    method: 'POST',
    body: JSON.stringify({ experimentId }),
  })
}

export async function joinSession(code: string): Promise<JoinedPresentation> {
  const joined = await apiFetch<JoinedPresentation>(
    `/api/presentations/${encodeURIComponent(code.trim())}`,
  )
  // Dữ liệu từ mạng cũng phải qua hợp đồng, y như bài mẫu đóng gói sẵn.
  return { ...joined, spec: ExperimentSpecSchema.parse(joined.spec) }
}

export function closeSession(code: string): Promise<void> {
  return apiFetch<void>(`/api/presentations/${encodeURIComponent(code)}`, {
    method: 'DELETE',
  })
}
