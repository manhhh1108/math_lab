import type { ExperimentSpec } from '../../contracts/index.ts'
import { useAuth } from '../auth/authContext.ts'
import { StudentClassrooms } from './StudentClassrooms.tsx'
import { TeacherClassrooms } from './TeacherClassrooms.tsx'

/** Bài được giao; `assignmentId` trống nghĩa là làm lại để luyện tập, không nộp. */
export type OpenAssigned = (spec: ExperimentSpec, assignmentId?: string) => void

export function Classrooms({ onOpen }: { onOpen: OpenAssigned }) {
  const { user } = useAuth()
  return user?.role === 'STUDENT' ? <StudentClassrooms onOpen={onOpen} /> : <TeacherClassrooms />
}
