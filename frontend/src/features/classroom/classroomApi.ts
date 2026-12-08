import { ExperimentSpecSchema, type AnswerPayload, type InteractionTrace } from '../../contracts/index.ts'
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
  /** Tên đăng nhập nếu tài khoản do giáo viên tạo; trống nếu em tự đăng ký bằng email. */
  username?: string
}

/** Tài khoản vừa tạo hoặc vừa cấp lại: mật khẩu gốc chỉ có ở đây, đúng một lần. */
export interface LoginSlip {
  fullName: string
  username: string
  password: string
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
  /** Thời điểm nộp (ISO 8601). */
  submittedAt?: string
  /** Lý do học sinh đưa ra khi dự đoán. */
  predictionReason?: string
  experiment?: Pick<InteractionTrace, 'interactionCount' | 'durationMs' | 'trials'>
  /** `expected`: đáp án đúng, máy chủ chỉ gửi sau khi đã nộp; trống nếu câu không chấm tự động. */
  answers: { step: string; prompt: string; answer: string; correct?: boolean; expected?: string }[]
}

export interface AssignmentSummary {
  assignmentId: string
  submitted: number
  /** Số em có câu dự đoán chấm được. */
  predicted: number
  predictedRight: number
  /** Số em dự đoán sai nhưng kết luận đúng. */
  changedMind: number
}

export interface AnswerCount {
  step: string
  prompt: string
  answer: string
  correct?: boolean
  students: number
}

const post = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body) })

export const classroomApi = {
  mine: () => apiFetch<Classroom[]>('/api/classrooms'),
  create: (name: string, grade: number) =>
    apiFetch<Classroom>('/api/classrooms', post({ name, grade })),
  join: (joinCode: string) => apiFetch<Classroom>('/api/classrooms/join', post({ joinCode })),
  students: (id: string) => apiFetch<Student[]>(`/api/classrooms/${id}/students`),
  createStudents: (id: string, names: string[]) =>
    apiFetch<(LoginSlip & { id: string })[]>(`/api/classrooms/${id}/students`, post({ names })),
  resetPassword: (classroomId: string, studentId: string) =>
    apiFetch<{ password: string }>(
      `/api/classrooms/${classroomId}/students/${studentId}/password`,
      { method: 'POST' },
    ),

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

  /** Mọi bài của lớp trong một lần hỏi, thay vì mỗi bài hỏi một lần. */
  summaries: (classroomId: string) =>
    apiFetch<AssignmentSummary[]>(`/api/analytics/classrooms/${classroomId}`),
  report: (assignmentId: string) =>
    apiFetch<{ answers: AnswerCount[]; missingStudentIds: string[] }>(
      `/api/analytics/assignments/${assignmentId}`,
    ),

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
