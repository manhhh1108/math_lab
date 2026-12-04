import { ExperimentSpecSchema, type AnswerPayload } from '../../contracts/index.ts'
import { apiFetch } from '../auth/apiClient.ts'

export interface Classroom {
  id: string
  name: string
  grade: number
  /** Chỉ giáo viên của lớp nhận được hai trường này. */
  joinCode?: string
  studentCount?: number
}

export interface Student {
  id: string
  fullName: string
}

export interface Assignment {
  id: string
  title: string
  dueAt?: string
}

export interface SubmissionResult {
  id: string
  assignmentId: string
  studentId: string
  /** Thang 10; trống khi đề không có câu nào chấm tự động được. */
  score?: number
  predictionCorrect?: boolean
  status: 'SUBMITTED' | 'GRADED'
  answers: { step: string; prompt: string; answer: string; correct?: boolean }[]
}

const post = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body) })

export const classroomApi = {
  mine: () => apiFetch<Classroom[]>('/api/classrooms'),
  create: (name: string, grade: number) =>
    apiFetch<Classroom>('/api/classrooms', post({ name, grade })),
  join: (joinCode: string) => apiFetch<Classroom>('/api/classrooms/join', post({ joinCode })),
  students: (id: string) => apiFetch<Student[]>(`/api/classrooms/${id}/students`),

  assignments: (classroomId: string) =>
    apiFetch<Assignment[]>(`/api/assignments?classroomId=${classroomId}`),
  assign: (classroomId: string, experimentId: string, dueAt?: string) =>
    apiFetch<Assignment>('/api/assignments', post({ classroomId, experimentId, dueAt })),
  openAssignment: async (id: string) => {
    const found = await apiFetch<{ spec: unknown }>(`/api/assignments/${id}`)
    return ExperimentSpecSchema.parse(found.spec)
  },
  cancelAssignment: (id: string) =>
    apiFetch<void>(`/api/assignments/${id}`, { method: 'DELETE' }),

  submit: (assignmentId: string, payload: AnswerPayload) =>
    apiFetch<SubmissionResult>('/api/submissions', post({ assignmentId, payload })),
  mySubmissions: () => apiFetch<SubmissionResult[]>('/api/submissions/mine'),
  submissions: (assignmentId: string) =>
    apiFetch<SubmissionResult[]>(`/api/submissions?assignmentId=${assignmentId}`),
  score: (id: string, score: number) =>
    apiFetch<SubmissionResult>(`/api/submissions/${id}/score`, {
      method: 'PUT',
      body: JSON.stringify({ score }),
    }),
}
