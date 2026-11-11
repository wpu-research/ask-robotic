import type { ExamProject } from '../types'
import { PROJECTS_A } from './a'
import { PROJECTS_B } from './b'
import { PROJECTS_C } from './c'
import { MOCK_PROJECT } from './mock'

// Assignment pool for real exams: keep practice projects out of this array.
export const EXAM_PROJECTS: ExamProject[] = [...PROJECTS_A, ...PROJECTS_B, ...PROJECTS_C]
// Lookup also serves grading, teacher detail, CSV and PDF for practice attempts.
export const examProject = (id: string) => id === MOCK_PROJECT.id ? MOCK_PROJECT : EXAM_PROJECTS.find((p) => p.id === id) ?? null
